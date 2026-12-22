import PanelTitle, { Empty, Privacy } from "@/components/PanelTitle";
import ActionForm from "@/components/ActionForm";
import { Input, Select, Textarea, Check } from "@/components/Fields";
import { ActButton } from "@/components/platform/Buttons";
import { requireStaff } from "@/lib/supabase/server";
import { kurusToTl, trDateTime } from "@/lib/platform";
import {
  adminInvite, adminSetBirth, adminSetSales, adminRecheckOrder, adminResolveRefund, adminCloseDataRequest, adminRevokeLink, adminAssign, adminEndAssignment, adminGrantRole, adminRevokeRole, adminPublishPackage,
} from "@/app/platform-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetici" };

const ACTION: Record<string, string> = {
  rol_verildi: "Rol verildi", rol_kaldirildi: "Rol kaldırıldı", veli_dogrulandi_davet_olusturuldu: "Veli doğrulandı, davet oluşturuldu",
  veli_baglantisi_aktif: "Veli daveti kabul etti", veli_baglantisi_kaldirildi: "Veli bağlantısı kaldırıldı",
  resit_ogrenci_onay_verdi: "Reşit öğrenci veliye izin verdi", resit_ogrenci_onayi_geri_aldi: "Reşit öğrenci izni geri aldı",
  koc_atandi: "Koç atandı", koc_atamasi_bitti: "Koç ataması bitti", paket_surumu_yayinlandi: "Paket sürümü yayınlandı",
  siparis_olusturuldu: "Sipariş oluşturuldu", odeme_dogrulandi_hak_tanimlandi: "Ödeme doğrulandı, hak tanımlandı",
  odeme_basarisiz: "Ödeme başarısız", odeme_tutar_uyusmuyor: "Ödeme tutarı uyuşmadı (hak açılmadı)",
  seans_planlandi: "Seans planlandı", seans_tamamlandi: "Seans tamamlandı", seans_gelmedi: "Seansa katılım olmadı",
  dogum_tarihi_girildi: "Doğum tarihi girildi", satis_acildi: "Satış açıldı", satis_kapatildi: "Satış durduruldu", not_geri_cekildi: "Paylaşılan not geri çekildi", eski_veli_baglari_temizlendi: "Eski veli bağları temizlendi", odeme_ortam_uyusmuyor: "Ödeme ortamı uyuşmadı (hak açılmadı)",
  iade_talebi: "İade talebi açıldı", iade_onaylandi: "İade kaydedildi", iade_reddedildi: "İade reddedildi", veri_talebi_kapandi: "Veri talebi kapandı", seans_iptal_hak_iade: "Seans iptal, hak iade", seans_gec_iptal: "Geç iptal, hak düştü", not_paylasildi: "Not paylaşıldı", gorev_eklendi: "Görev eklendi",
};
const ORDER: Record<string, string> = { bekliyor: "Bekliyor", odendi: "Ödendi", basarisiz: "Başarısız", iptal: "İptal" };
const ENV: Record<string, string> = { simulation: "Simülasyon", sandbox: "Test (sandbox)", live: "Canlı" };

export default async function Yonetici() {
  const { supabase, userId } = await requireStaff("admin", "/panel/yonetici");
  const [{ data: people }, { data: roles }, { data: links }, { data: asg }, { data: pkgs }, { data: orders }, { data: audit }, { data: cfg }] = await Promise.all([
    supabase.from("profiles").select("id,full_name,email,role").order("full_name"),
    supabase.from("user_roles").select("user_id,role"),
    supabase.from("guardian_links").select("id,student_id,guardian_id,invite_email,status,adult_consent_at,verified_at").neq("status", "revoked").order("verified_at", { ascending: false }),
    supabase.from("coach_assignments").select("id,coach_id,student_id,started_at").eq("active", true),
    supabase.from("package_versions").select("id,version,price_kurus,session_count,validity_days,active,packages(key,title,kind,active)").eq("active", true),
    supabase.from("orders").select("id,product_title,amount_kurus,status,env,created_at,student_id,user_id,buyer_relation").not("package_version_id", "is", null).order("created_at", { ascending: false }).limit(30),
    supabase.from("audit_log").select("id,actor,action,entity,at").order("at", { ascending: false }).limit(40),
    supabase.from("app_config").select("payment_env,cancel_free_hours,invite_ttl_hours,sales_open").maybeSingle(),
  ]);
  const [{ data: review }, { data: refunds }, { data: dataReqs }] = await Promise.all([
    supabase.from("orders").select("id,product_title,amount_kurus,created_at,failure_code,review_payment_id,user_id,provider,status").in("status", ["bekliyor", "basarisiz"]).not("package_version_id", "is", null)
      .gte("created_at", new Date(Date.now() - 7 * 864e5).toISOString())
      .or(`status.eq.basarisiz,failure_code.not.is.null,created_at.lt.${new Date(Date.now() - 15 * 60e3).toISOString()}`).order("created_at", { ascending: false }).limit(30),
    supabase.from("refund_requests").select("id,order_id,requested_by,reason,status,created_at,orders(product_title,amount_kurus)").eq("status", "acik").order("created_at"),
    supabase.from("data_requests").select("id,user_id,kind,note,created_at").eq("status", "acik").order("created_at"),
  ]);
  const { data: births } = await supabase.rpc("admin_birth_dates");
  const birth = new Map(((births ?? []) as { id: string; birth_date: string | null }[]).map((b) => [b.id, b.birth_date]));
  const name = new Map((people ?? []).map((p) => [p.id, p.full_name || p.email]));
  const students = (people ?? []).filter((p) => p.role === "ogrenci");
  const coaches = (roles ?? []).filter((r) => r.role === "coach").map((r) => r.user_id);
  const studentOpts: [string, string][] = students.map((s) => [s.id, `${s.full_name || "İsimsiz"} · ${s.email}`]);

  return (
    <>
      <PanelTitle title="Yönetici" lead="Veli doğrulama, koç atama, paketler, siparişler ve işlem kaydı.">
        {cfg && (
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-4 py-2 font-bold ${cfg.payment_env === "live" ? "bg-sage" : "bg-butter"}`}>Ödeme ortamı: {ENV[cfg.payment_env]}</span>
            <span className={`rounded-full px-4 py-2 font-bold ${cfg.sales_open ? "bg-sage" : "bg-blush"}`}>Satış: {cfg.sales_open ? "açık" : "kapalı"}</span>
            <ActButton run={adminSetSales.bind(null, !cfg.sales_open)} confirmText={cfg.sales_open ? "Yeni siparişler durdurulsun mu? Ödeme sayfasındakiler ve mevcut haklar etkilenmez." : "Satış açılsın mı? Aileler paket satın alabilecek."}>{cfg.sales_open ? "Satışı durdur" : "Satışı aç"}</ActButton>
          </div>
        )}
      </PanelTitle>

      <nav aria-label="Bölümler" className="mb-8 flex flex-wrap gap-2 text-sm font-semibold">
        {[["davet", "Veli daveti"], ["atama", "Koç atama"], ["roller", "Roller"], ["paketler", "Paketler"], ["siparisler", "Siparişler"], ["mutabakat", "Ödeme mutabakatı"], ["iade", "İade"], ["veri", "Veri talepleri"], ["kayit", "İşlem kaydı"]].map(([id, l]) => (
          <a key={id} href={`#${id}`} className="rounded-full bg-paper px-3 py-1.5 hover:bg-blush">{l}</a>
        ))}
      </nav>
      <section id="davet" className="grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">Veli doğrulama ve davet</h2>
        <Privacy>Veliyi yalnızca öğrenciyle ilişkisini (ve gerekiyorsa temsil yetkisini) kendiniz doğruladıktan sonra davet edin. E-posta adresi tutması tek başına yeterli değildir.</Privacy>
        <div className="rounded-3xl bg-paper p-5">
          <ActionForm action={adminInvite} submit="Davet bağlantısı oluştur" resetOnOk>
            <Select name="student" label="Öğrenci" required options={studentOpts} />
            <Input name="email" type="email" label="Velinin e-posta adresi" required />
            <Input name="note" label="Doğrulama notu" hint="Nasıl doğruladınız? Örn. “Ön görüşmede kimlik ve aile bağı görüldü.” Sağlık bilgisi yazmayın." maxLength={300} />
            <Check name="dogrulandi" required>Bu kişinin öğrencinin velisi olduğunu doğruladım.</Check>
          </ActionForm>
        </div>
        {(links ?? []).length === 0 ? <Empty>Henüz veli bağlantısı yok.</Empty> : (
          <ul className="grid gap-2">
            {(links ?? []).map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
                <span><b>{name.get(l.student_id)}</b> <span aria-hidden="true">↔</span><span className="sr-only">, velisi:</span> {l.guardian_id ? name.get(l.guardian_id) : l.invite_email} · {l.status === "active" ? "Aktif" : "Davet bekliyor"}
                  {l.adult_consent_at && " · reşit öğrenci onayladı"}</span>
                <ActButton run={adminRevokeLink.bind(null, l.id)} confirmText="Bu veli bağlantısı kaldırılsın mı? Veli bu öğrencinin bilgilerini hemen göremez olur.">Kaldır</ActButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 grid gap-4">
        <h2 className="text-2xl">Öğrencinin doğum tarihi</h2>
        <p className="text-muted">18 yaş kuralı için gerekir. Girilmezse öğrenci reşit sayılmaz: satın almayı veli yapar.</p>
        <div className="rounded-3xl bg-paper p-5">
          <ActionForm action={adminSetBirth} submit="Kaydet" resetOnOk>
            <Select name="student" label="Öğrenci" required options={students.map((s) => [s.id, `${s.full_name || "İsimsiz"}${birth.get(s.id) ? ` · ${new Date(birth.get(s.id)!).toLocaleDateString("tr-TR")}` : " · tarih yok"}`] as [string, string])} />
            <Input name="birth" type="date" label="Doğum tarihi" required />
          </ActionForm>
        </div>
      </section>

      <section id="atama" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">Koç atama</h2>
        <div className="rounded-3xl bg-paper p-5">
          <ActionForm action={adminAssign} submit="Koçu ata" resetOnOk>
            <Select name="coach" label="Koç" required options={coaches.map((c) => [c, name.get(c) || c] as [string, string])} />
            <Select name="student" label="Öğrenci" required options={studentOpts} />
          </ActionForm>
        </div>
        <ul className="grid gap-2">
          {(asg ?? []).map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
              <span><b>{name.get(a.coach_id)}</b> <span aria-hidden="true">→</span><span className="sr-only">, öğrencisi:</span> {name.get(a.student_id)}</span>
              <ActButton run={adminEndAssignment.bind(null, a.id)} confirmText="Atama sonlandırılsın mı? Koç bu öğrenciyi hemen göremez olur.">Atamayı bitir</ActButton>
            </li>
          ))}
        </ul>
      </section>

      <section id="roller" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">Roller</h2>
        <p className="text-muted">Koç ve yönetici hesapları ilk girişte iki adımlı doğrulama kurmak zorundadır.</p>
        <div className="rounded-3xl bg-paper p-5">
          <ActionForm action={adminGrantRole} submit="Rol ver" resetOnOk>
            <Input name="email" type="email" label="Kayıtlı hesabın e-postası" required />
            <Select name="role" label="Rol" required options={[["coach", "Koç"], ["admin", "Yönetici"]]} />
          </ActionForm>
        </div>
        <ul className="grid gap-2">
          {(roles ?? []).map((r) => (
            <li key={r.user_id + r.role} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
              <span><b>{name.get(r.user_id)}</b> · {r.role === "admin" ? "Yönetici" : "Koç"}</span>
              {r.user_id !== userId && <ActButton run={adminRevokeRole.bind(null, r.user_id, r.role)} confirmText="Rol kaldırılsın mı?">Kaldır</ActButton>}
            </li>
          ))}
        </ul>
      </section>

      <section id="paketler" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">Paketler</h2>
        <p className="text-muted">Fiyatı değiştirmek yeni bir sürüm yayınlar. Önceden satın alanlar kendi sürümüyle devam eder.</p>
        <ul className="grid gap-2">
          {(pkgs ?? []).map((v: any) => (
            <li key={v.id} className="rounded-2xl border border-line px-4 py-3">
              <b>{v.packages?.title}</b> <span className="text-muted">({v.packages?.key}, sürüm {v.version}{v.packages?.kind === "test" ? ", TEST" : ""})</span> · {kurusToTl(v.price_kurus)} · {v.session_count} seans · {v.validity_days} gün geçerli
            </li>
          ))}
        </ul>
        <details className="rounded-3xl bg-paper p-5">
          <summary className="cursor-pointer font-bold">Paket ekle ya da fiyatı güncelle</summary>
          <div className="mt-4">
            <ActionForm action={adminPublishPackage} submit="Yeni sürümü yayınla">
              <Input name="key" label="Paket anahtarı" required hint="Küçük harf ve tire. Örn. ogrenci-aylik. Aynı anahtar mevcut paketi günceller." />
              <Input name="title" label="Paket adı" required />
              <Select name="kind" label="Tür" required options={[["ogrenci", "Öğrenci koçluğu"], ["davranis", "Davranış eğitimi"], ["test", "Test paketi (canlıda satılmaz)"]]} />
              <Input name="price" label="Fiyat (TL, KDV dahil)" required inputMode="decimal" hint="Örn. 15.000 ya da 15000,50" />
              <Input name="sessions" label="Seans sayısı" type="number" min={1} max={200} required />
              <Input name="days" label="Geçerlilik (gün)" type="number" min={1} max={730} required />
              <Input name="summary" label="Kısa açıklama" />
              <Textarea name="terms" label="Paket koşulları" hint="İptal, erteleme ve iade koşulları. Hukuki inceleme gerektirir." />
              <Check name="kontrol" required>Fiyatı, seans sayısını ve geçerlilik süresini kontrol ettim. Yayınlanınca yeni satın almalarda bu değerler kullanılır.</Check>
            </ActionForm>
          </div>
        </details>
      </section>

      <section id="siparisler" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">Paket siparişleri</h2>
        {(orders ?? []).length === 0 ? <Empty>Henüz paket siparişi yok.</Empty> : (
          <div className="overflow-x-auto rounded-3xl border border-line">
            <table className="w-full min-w-[720px] text-left"><caption className="sr-only">Paket siparişleri</caption>
              <thead className="bg-paper"><tr><th className="p-3">Tarih</th><th className="p-3">Paket</th><th className="p-3">Öğrenci</th><th className="p-3">Alan</th><th className="p-3">Tutar</th><th className="p-3">Durum</th></tr></thead>
              <tbody>
                {(orders ?? []).map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="p-3">{trDateTime(o.created_at)}</td><td className="p-3">{o.product_title}</td><td className="p-3">{name.get(o.student_id)}</td>
                    <td className="p-3">{name.get(o.user_id)} ({o.buyer_relation === "veli" ? "veli" : "kendisi"})</td>
                    <td className="p-3 tabular-nums">{kurusToTl(o.amount_kurus)}</td>
                    <td className="p-3">{ORDER[o.status]}{o.env !== "live" && <span className="ml-2 rounded-full bg-butter px-2 py-0.5 text-sm font-bold">{ENV[o.env]}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-sm text-muted">İade şimdilik iyzico panelinden elle yapılır; sistemden para iadesi başlatılmaz.</p>
      </section>

      <section id="mutabakat" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">Ödeme mutabakatı</h2>
        <p className="text-muted">Son 7 gündeki başarısız siparişler, 15 dakikadan uzun süredir bekleyenler ve tutarı/ortamı tutmadığı için hak açılmamış siparişler. “Yeniden sorgula” ödemeyi iyzico'dan tekrar kontrol eder; doğrulanırsa hak açılır. Tutar uyuşmazlığında hak açılmaz: iyzico panelinden ödemeyi kontrol edip gerekiyorsa iade edin.</p>
        {(review ?? []).length === 0 ? <Empty>İnceleme bekleyen ödeme yok.</Empty> : (
          <ul className="grid gap-2">
            {review!.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
                <span>{trDateTime(o.created_at)} · {o.product_title} · {kurusToTl(o.amount_kurus)} · {name.get(o.user_id)} · {o.status === "basarisiz" ? "Başarısız" : "Bekliyor"}
                  {o.failure_code && <b className="ml-2 rounded-full bg-blush px-2 py-0.5 text-sm">{o.failure_code === "tutar_uyusmuyor" ? "Tutar uyuşmuyor" : "Ortam uyuşmuyor"}</b>}
                  {o.review_payment_id && <span className="ml-2 font-mono text-sm">iyzico no: {o.review_payment_id}</span>}</span>
                {o.provider === "iyzico" && <ActButton run={adminRecheckOrder.bind(null, o.id)}>Yeniden sorgula</ActButton>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="iade" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">İade talepleri</h2>
        <p className="text-muted">Para iadesini önce iyzico panelinden yapın, sonra burada “İade edildi” diye kaydedin. Sistem kullanılmamış hakları kapatır; para hareketi başlatmaz.</p>
        {(refunds ?? []).length === 0 ? <Empty>Açık iade talebi yok.</Empty> : refunds!.map((r: any) => (
          <div key={r.id} className="rounded-3xl bg-paper p-5">
            <p><b>{r.orders?.product_title}</b> · {r.orders && kurusToTl(r.orders.amount_kurus)} · {name.get(r.requested_by)} · {trDateTime(r.created_at)}</p>
            <p className="mt-1 text-muted">{r.reason}</p>
            <div className="mt-3"><ActionForm action={adminResolveRefund} submit="Kaydet">
              <input type="hidden" name="id" value={r.id} />
              <Select name="karar" label="Karar" required options={[["iade", "İade edildi (kalan hakları kapat)"], ["red", "Reddedildi"]]} />
              <Input name="note" label="Not" maxLength={300} />
            </ActionForm></div>
          </div>
        ))}
      </section>

      <section id="veri" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">Kişisel veri talepleri</h2>
        <p className="text-muted">Talebi kişinin kayıtlı e-postasına yanıtlayın, sonra kapatın.</p>
        {(dataReqs ?? []).length === 0 ? <Empty>Açık talep yok.</Empty> : (
          <ul className="grid gap-2">{dataReqs!.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
              <span><b>{({ erisim: "Erişim", duzeltme: "Düzeltme", silme: "Silme", itiraz: "İtiraz" } as Record<string, string>)[d.kind]}</b> · {name.get(d.user_id)} · {trDateTime(d.created_at)}{d.note && <span className="block text-muted">{d.note}</span>}</span>
              <ActButton run={adminCloseDataRequest.bind(null, d.id)} confirmText="Talep yanıtlandı olarak kapatılsın mı?">Kapat</ActButton>
            </li>
          ))}</ul>
        )}
      </section>

      <section id="kayit" className="mt-12 grid scroll-mt-24 gap-4">
        <h2 className="text-2xl">İşlem kaydı</h2>
        <p className="text-muted">Kimin, ne zaman, hangi işlemi yaptığı. Not ve mesaj içerikleri kayda yazılmaz.</p>
        <ul className="grid gap-1 text-sm">
          {(audit ?? []).map((a) => (
            <li key={a.id} className="flex flex-wrap gap-x-3 border-b border-line py-2"><span className="tabular-nums text-muted">{trDateTime(a.at)}</span><b>{ACTION[a.action] ?? a.action}</b><span>{a.actor ? name.get(a.actor) ?? "Sistem" : "Sistem"}</span></li>
          ))}
        </ul>
      </section>
    </>
  );
}
