"use server";
// Platform işlemleri. Her işlem kullanıcının kendi oturumuyla veritabanı fonksiyonlarını çağırır;
// yetki kontrolü veritabanında, o anki ilişkiye göre yapılır. Fiyat ve hak sayısı istemciden alınmaz.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient, createServiceClient, getMe } from "@/lib/supabase/server";
import { friendly, kurusToTl } from "@/lib/platform";
import { iyzicoEnv, simulationAllowed } from "@/lib/payments";
import { initCheckout, iyzicoReady } from "@/lib/iyzico";
import { reconcileOrder, resultToDurum } from "@/lib/reconcile";
import { SITE } from "@/lib/site";
import type { ActionState } from "@/app/actions";

const str = (f: FormData, k: string, max = 4000) => String(f.get(k) ?? "").trim().slice(0, max);
const uuid = (v: string) => (/^[0-9a-f-]{36}$/i.test(v) ? v : "");

async function rpc(fn: string, args: Record<string, unknown>) {
  const supabase = await createClient();
  return supabase.rpc(fn, args);
}
/** Düğme işlemleri için: veritabanı fonksiyonunu çağırır, sonucu ve sade hata mesajını döndürür. */
async function act(fn: string, args: Record<string, unknown>, path: string): Promise<{ error?: string }> {
  await requireMe();
  const { error } = await rpc(fn, args);
  revalidatePath(path);
  return error ? { error: friendly(error) } : {};
}
async function requireMe() {
  const me = await getMe();
  if (!me) redirect("/giris");
  return me;
}

/* ---------- Yönetici ---------- */
export async function adminInvite(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const student = uuid(str(f, "student", 40)), email = str(f, "email", 200), note = str(f, "note", 300);
  if (!f.get("dogrulandi")) return { error: "Veli yetkisini doğruladığınızı onaylayın." };
  const { data, error } = await rpc("admin_create_guardian_invite", { p_student: student, p_email: email, p_note: note || null });
  if (error) return { error: friendly(error) };
  revalidatePath("/panel/yonetici");
  // Davet bağlantısı yalnızca bir kez gösterilir; e-posta servisi bağlanınca otomatik gönderilecek.
  return { ok: true, msg: "Davet oluşturuldu. Bağlantıyı veliye güvenli bir kanaldan iletin (72 saat geçerli, tek kullanımlık).", data: `${SITE.url}/davet/${data}` };
}
export async function adminRevokeLink(id: string) { return act("admin_revoke_guardian_link", { p_link: id }, "/panel/yonetici"); }
export async function adminAssign(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const { error } = await rpc("admin_assign_coach", { p_coach: uuid(str(f, "coach", 40)), p_student: uuid(str(f, "student", 40)) });
  if (error) return { error: friendly(error) };
  revalidatePath("/panel/yonetici");
  return { ok: true, msg: "Koç atandı." };
}
export async function adminEndAssignment(id: string) { return act("admin_end_assignment", { p_assignment: id }, "/panel/yonetici"); }
export async function adminGrantRole(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const supabase = await createClient();
  const email = str(f, "email", 200).toLowerCase(), role = str(f, "role", 10);
  if (!["admin", "coach"].includes(role)) return { error: "Rol seçin." };
  const { data: p } = await supabase.from("profiles").select("id").ilike("email", email).maybeSingle();
  if (!p) return { error: "Bu e-postayla kayıtlı bir hesap bulunamadı. Kişi önce siteye üye olmalı." };
  const { error } = await rpc("admin_grant_role", { p_user: p.id, p_role: role });
  if (error) return { error: friendly(error) };
  revalidatePath("/panel/yonetici");
  return { ok: true, msg: role === "coach" ? "Koç rolü verildi." : "Yönetici rolü verildi." };
}
export async function adminRevokeRole(user: string, role: string) { return act("admin_revoke_role", { p_user: user, p_role: role }, "/panel/yonetici"); }
export async function adminPublishPackage(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const raw = str(f, "price", 20).replace(/\s|TL/gi, "");
  // Kabul edilen biçimler: 15000 · 15.000 · 15000,50 · 15.000,50 (ondalık ayırıcı virgül)
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(raw)) return { error: "Fiyatı 15.000 ya da 15000,50 biçiminde yazın (kuruş için virgül kullanın)." };
  const [lira, kurus = "0"] = raw.replace(/\./g, "").split(",");
  const price = Number(lira) * 100 + Number(kurus.padEnd(2, "0"));
  if (!f.get("kontrol")) return { error: "Fiyatı, seans sayısını ve süreyi kontrol ettiğinizi onaylayın." };
  const sessions = Number(str(f, "sessions", 5)), days = Number(str(f, "days", 5));
  if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(sessions) || !Number.isInteger(days)) return { error: "Fiyat, seans sayısı ve geçerlilik süresini sayı olarak yazın." };
  const { error } = await rpc("admin_publish_package_version", {
    p_key: str(f, "key", 40), p_title: str(f, "title", 120), p_kind: str(f, "kind", 10), p_price_kurus: price,
    p_sessions: sessions, p_validity_days: days, p_summary: str(f, "summary", 500), p_terms: str(f, "terms", 3000),
  });
  if (error) return { error: friendly(error, "Paket kaydedilemedi. Anahtar yalnızca küçük harf, rakam ve tire içermeli.") };
  revalidatePath("/panel/yonetici");
  return { ok: true, msg: `Yayında: ${kurusToTl(price)} · ${sessions} seans · ${days} gün. Önceki satın almalar eski sürümle devam eder.` };
}

/* ---------- Veli: davet kabulü ---------- */
export async function acceptInvite(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const { data, error } = await rpc("accept_guardian_invite", { p_token: str(f, "token", 200) });
  if (error) return { error: friendly(error) };
  if (!data) return { error: friendly({ message: "davet_gecersiz" }) };
  redirect("/panel/ailem");
}

/* ---------- Satın alma ---------- */
export async function startPackageCheckout(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireMe();
  if (!f.get("sozlesme") || !f.get("onbilgi")) return { error: "Ön bilgilendirme formunu ve mesafeli satış sözleşmesini onaylayın." };
  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("create_order", { p_version: uuid(str(f, "version", 40)), p_student: uuid(str(f, "student", 40)) });
  if (error || !orderId) return { error: friendly(error) };
  const { data: order } = await supabase.from("orders").select("id,amount_kurus,product_title,env,status").eq("id", orderId).single();
  if (!order) return { error: friendly(null) };
  // Onaylanan yasal metinlerin sürümü siparişle birlikte kaydedilir.
  const { error: legalErr } = await supabase.rpc("accept_legal", { p_order: order.id, p_keys: ["on-bilgilendirme", "mesafeli-satis", "iade"] });
  if (legalErr && order.status === "bekliyor") return { error: friendly(legalErr) };
  if (order.status === "odendi") redirect("/panel/odeme?durum=tamam");
  if (order.env === "simulation") {
    if (!simulationAllowed()) return { error: "Online ödeme şu anda kullanılamıyor. Lütfen bizimle iletişime geçin." };
    redirect(`/odeme/simulasyon/${order.id}`);
  }

  // Siparişin ortamı (veritabanı ayarı) ile iyzico adresi aynı olmalı: test kartıyla canlı hak açılamaz.
  if (!iyzicoReady() || iyzicoEnv() !== order.env) return { error: "Online ödeme şu anda kullanılamıyor. Lütfen bizimle iletişime geçin." };
  const admin = createServiceClient();
  if (!admin) return { error: "Online ödeme şu anda kullanılamıyor. Lütfen bizimle iletişime geçin." };
  const buyer = {
    name: str(f, "name", 60), surname: str(f, "surname", 60), email: me.email, phone: str(f, "phone", 20),
    identityNumber: str(f, "tckn", 11), address: str(f, "address", 300), city: str(f, "city", 60),
    ip: ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || "127.0.0.1",
  };
  if (!buyer.name || !buyer.surname || !buyer.address || !buyer.city || !/^\d{11}$/.test(buyer.identityNumber)) return { error: "Fatura için ad, soyad, 11 haneli T.C. kimlik no, adres ve şehir gerekli." };
  const res = await initCheckout({
    orderId: order.id, price: order.amount_kurus / 100, title: order.product_title, category: "Koçluk paketi", userId: me.id, buyer,
    callbackUrl: `${SITE.url}/api/odeme/sonuc`,
  }).catch(() => null);
  if (!res || res.status !== "success" || !res.paymentPageUrl) return { error: "Ödeme sayfası açılamadı. Lütfen biraz sonra tekrar deneyin; kartınızdan çekim yapılmadı." };
  await admin.from("payment_attempts").insert({ token: res.token, order_id: order.id });
  await admin.from("orders").update({ iyzico_token: res.token }).eq("id", order.id).eq("status", "bekliyor");
  redirect(res.paymentPageUrl);
}

/* ---------- Koç ---------- */
export async function coachSchedule(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const student = uuid(str(f, "student", 40));
  const local = str(f, "starts", 16); // "2026-12-24T17:00" Türkiye saati
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return { error: "Tarih ve saat seçin." };
  const url = str(f, "url", 500);
  if (url && !/^https:\/\/\S+$/.test(url)) return { error: "Görüşme bağlantısı https:// ile başlamalı." };
  const { error } = await rpc("schedule_session", {
    p_student: student, p_starts: `${local}:00+03:00`, p_minutes: Number(str(f, "minutes", 3)) || 50, p_kind: str(f, "kind", 10) || "ogrenci", p_url: url || null,
  });
  if (error) return { error: friendly(error) };
  revalidatePath(`/panel/koc/${student}`);
  return { ok: true, msg: "Seans planlandı; bir hak ayrıldı." };
}
export async function coachComplete(id: string, student: string, attended: boolean) {
  return act("complete_session", { p_session: id, p_attended: attended }, `/panel/koc/${student}`);
}
export async function coachCancel(id: string, student: string, kocKaynakli = false) {
  return act("cancel_session", { p_session: id, p_koc_kaynakli: kocKaynakli }, `/panel/koc/${student}`);
}
export async function coachAddTask(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireMe();
  const supabase = await createClient();
  const student = uuid(str(f, "student", 40));
  const { error } = await supabase.from("tasks").insert({ student_id: student, coach_id: me.id, title: str(f, "title", 200), details: str(f, "details", 2000) || null, due_on: str(f, "due", 10) || null });
  if (error) return { error: friendly(error, "Görev kaydedilemedi.") };
  revalidatePath(`/panel/koc/${student}`);
  return { ok: true, msg: "Görev öğrencinin paneline eklendi." };
}
export async function coachSaveDraft(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireMe();
  const supabase = await createClient();
  const student = uuid(str(f, "student", 40)), audience = str(f, "audience", 10), body = str(f, "body", 4000);
  if (!["ogrenci", "veli"].includes(audience) || !body) return { error: "Alıcıyı seçin ve metni yazın." };
  const { error } = await supabase.from("notes").insert({ student_id: student, coach_id: me.id, audience, body });
  if (error) return { error: friendly(error, "Taslak kaydedilemedi.") };
  revalidatePath(`/panel/koc/${student}`);
  return { ok: true, msg: "Taslak kaydedildi. Paylaşmadan önce önizleyip onaylayın; taslak kimseye görünmez." };
}
export async function coachShare(id: string, student: string) { return act("share_note", { p_note: id }, `/panel/koc/${student}`); }
export async function coachDeleteDraft(id: string, student: string) {
  await requireMe(); const supabase = await createClient();
  const { error, count } = await supabase.from("notes").delete({ count: "exact" }).eq("id", id).eq("status", "taslak");
  revalidatePath(`/panel/koc/${student}`);
  return error || !count ? { error: "Taslak silinemedi. Paylaşılmış notlar silinemez." } : {};
}

/* ---------- Öğrenci ---------- */
export async function studentCompleteTask(id: string) { return act("complete_task", { p_task: id }, "/panel/seanslarim"); }
export async function studentConsent(link: string, allow: boolean) { return act("student_set_guardian_consent", { p_link: link, p_allow: allow }, "/panel/seanslarim"); }

export async function adminSetBirth(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const birth = str(f, "birth", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) return { error: "Doğum tarihini seçin." };
  const { error } = await rpc("admin_set_birth_date", { p_student: uuid(str(f, "student", 40)), p_birth: birth });
  if (error) return { error: friendly(error, "Tarih kaydedilemedi.") };
  revalidatePath("/panel/yonetici");
  return { ok: true, msg: "Doğum tarihi kaydedildi." };
}

/* ---------- Ödeme mutabakatı, iade ve veri talepleri ---------- */
/** Alıcı kendi bekleyen siparişini yeniden sorgulatır (çift ödeme yapmadan önce). */
export async function recheckMyOrder(orderId: string) {
  await requireMe();
  const supabase = await createClient();
  const { data: o } = await supabase.from("orders").select("id").eq("id", uuid(orderId)).maybeSingle(); // RLS: yalnızca kendi siparişi
  if (!o) redirect("/panel/odeme?durum=hata");
  redirect(`/panel/odeme?durum=${resultToDurum(await reconcileOrder(o.id))}&siparis=${o.id}`);
}
export async function adminRecheckOrder(orderId: string) {
  await requireMe();
  const supabase = await createClient();
  const { data: ok } = await supabase.rpc("has_role", { p_role: "admin" });
  if (!ok) return { error: "Bu işlem için yetkiniz yok." };
  const r = await reconcileOrder(uuid(orderId));
  revalidatePath("/panel/yonetici");
  if (r === "inceleme") return { error: "Ödeme iyzico'da görünüyor ama tutar ya da ortam uyuşmuyor. Hak açılmadı; iyzico panelinden kontrol edin." };
  if (r === "beklemede") return { error: "Ödeme henüz doğrulanamadı (iyzico'da tamamlanmış bir ödeme yok ya da bağlantı kurulamadı)." };
  return {};
}
export async function requestRefund(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const { error } = await rpc("request_refund", { p_order: uuid(str(f, "order", 40)), p_reason: str(f, "reason", 500) });
  if (error) return { error: friendly(error, "Talep alınamadı.") };
  revalidatePath("/panel/ailem");
  return { ok: true, msg: "İade talebiniz alındı. En kısa sürede size dönüş yapacağız." };
}
export async function adminResolveRefund(_: ActionState, f: FormData): Promise<ActionState> {
  await requireMe();
  const refunded = str(f, "karar", 10) === "iade";
  const { data, error } = await rpc("admin_resolve_refund", { p_request: uuid(str(f, "id", 40)), p_refunded: refunded, p_note: str(f, "note", 300) || null });
  if (error) return { error: friendly(error, "İşlenemedi.") };
  revalidatePath("/panel/yonetici");
  return { ok: true, msg: refunded ? `Kaydedildi. Kullanılmamış ${data} hak kapatıldı. Para iadesini iyzico panelinden yaptığınızdan emin olun.` : "Talep reddedildi olarak kaydedildi." };
}
export async function submitDataRequest(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireMe();
  const kind = str(f, "kind", 10);
  if (!["erisim", "duzeltme", "silme", "itiraz"].includes(kind)) return { error: "Talep türünü seçin." };
  const supabase = await createClient();
  const { error } = await supabase.from("data_requests").insert({ user_id: me.id, kind, note: str(f, "note", 1000) || null });
  if (error) return { error: "Talep alınamadı. Lütfen tekrar deneyin." };
  return { ok: true, msg: "Talebiniz alındı. Yasal süre içinde e-posta ile yanıtlanacaktır." };
}
export async function adminCloseDataRequest(id: string) { return act("admin_close_data_request", { p_id: id }, "/panel/yonetici"); }

export async function adminSetSales(open: boolean) { return act("admin_set_sales", { p_open: open }, "/panel/yonetici"); }
export async function coachRetract(id: string, student: string) { return act("retract_note", { p_note: id }, `/panel/koc/${student}`); }
