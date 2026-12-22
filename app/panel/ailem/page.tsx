import Link from "next/link";
import PanelTitle, { Empty, Privacy, Stat } from "@/components/PanelTitle";
import { createClient, getMe } from "@/lib/supabase/server";
import { kurusToTl, trDateTime, SESSION_KIND, SESSION_STATUS } from "@/lib/platform";
import ActionForm from "@/components/ActionForm";
import { Textarea } from "@/components/Fields";
import { recheckMyOrder, requestRefund } from "@/app/platform-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Çocuğum" };

export default async function Ailem({ searchParams }: { searchParams: Promise<{ ogrenci?: string }> }) {
  const me = await getMe();
  const supabase = await createClient();
  const { ogrenci } = await searchParams;
  const { data: links } = await supabase.from("guardian_links").select("student_id,can_purchase,can_view_calendar").eq("guardian_id", me!.id).eq("status", "active");
  const ids = (links ?? []).map((l) => l.student_id);
  if (!ids.length) return (
    <>
      <PanelTitle title="Çocuğum" />
      <Empty>
        <p>Henüz hesabınıza bağlı bir öğrenci yok. Ön görüşmeden sonra size özel bir davet bağlantısı gönderiyoruz; bağlantıyı açtığınızda çocuğunuzun bilgileri burada görünür.</p>
        <Link href="/iletisim" className="btn-primary mt-4 inline-flex">Ücretsiz ön görüşme randevusu al</Link>
      </Empty>
    </>
  );
  const { data: kids } = await supabase.from("profiles").select("id,full_name,grade").in("id", ids).order("full_name");
  const cur = (kids ?? []).find((k) => k.id === ogrenci) ?? kids![0];
  const link = links!.find((l) => l.student_id === cur.id)!;
  const now = new Date().toISOString();
  const [{ data: credits }, { data: sessions }, { data: notes }, { data: versions }, { data: orders }] = await Promise.all([
    supabase.rpc("credit_summary", { p_student: cur.id }),
    supabase.from("sessions").select("id,kind,starts_at,status").eq("student_id", cur.id).order("starts_at", { ascending: false }).limit(20),
    supabase.from("notes").select("id,body,shared_at").eq("student_id", cur.id).eq("audience", "veli").eq("status", "paylasildi").order("shared_at", { ascending: false }),
    supabase.from("package_versions").select("id,price_kurus,session_count,validity_days,summary,packages!inner(title,kind,active)").eq("active", true).eq("packages.active", true),
    supabase.from("orders").select("id,product_title,amount_kurus,status,env,created_at,refunded_at,refund_requests(status)").eq("student_id", cur.id).eq("user_id", me!.id).not("package_version_id", "is", null).order("created_at", { ascending: false }).limit(10),
  ]);
  const active = (credits ?? []).filter((e: any) => e.expires_at > now);
  const remaining = active.reduce((n: number, e: any) => n + e.remaining, 0);
  const upcoming = (sessions ?? []).filter((s) => s.status === "planlandi" && s.starts_at > now).reverse();

  return (
    <>
      <PanelTitle title={cur.full_name || "Çocuğum"} lead={cur.grade || undefined} />
      {(kids ?? []).length > 1 && (
        <nav aria-label="Öğrenci seçimi" className="mb-6 flex flex-wrap gap-2">
          {kids!.map((k) => <Link key={k.id} href={`/panel/ailem?ogrenci=${k.id}`} aria-current={k.id === cur.id ? "page" : undefined} className={`rounded-full px-4 py-2 font-bold ${k.id === cur.id ? "bg-ink text-bg" : "bg-paper"}`}>{k.full_name || "Öğrenci"}</Link>)}
        </nav>
      )}
      <Privacy>Burada yalnızca koçun size özel paylaştığı ilerleme özetleri görünür. Çocuğunuzun koçla görüşme notları ve görevleri ona aittir.</Privacy>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat n={remaining} label="Kalan seans hakkı" tint="bg-sage" />
        <Stat n={upcoming.length} label="Planlı seans" />
        <Stat n={active[0] ? new Date(active[0].expires_at).toLocaleDateString("tr-TR") : "—"} label="Hakların bitiş tarihi" />
      </div>

      {link.can_view_calendar && (
        <section className="mt-10 grid gap-3">
          <h2 className="text-2xl">Seanslar</h2>
          {(sessions ?? []).length === 0 ? <Empty>Henüz planlanmış seans yok. Koçunuz paket başladıktan sonra seansları planlar.</Empty> :
            <ul className="grid gap-2">{sessions!.map((s) => <li key={s.id} className="rounded-2xl border border-line px-4 py-3"><b>{trDateTime(s.starts_at)}</b> · {SESSION_KIND[s.kind as keyof typeof SESSION_KIND]} · {SESSION_STATUS[s.status as keyof typeof SESSION_STATUS]}</li>)}</ul>}
        </section>
      )}

      <section className="mt-10 grid gap-3">
        <h2 className="text-2xl">Koçun ilerleme özetleri</h2>
        {(notes ?? []).length === 0 ? <Empty>Koç henüz bir özet paylaşmadı.</Empty> :
          notes!.map((n) => <article key={n.id} className="rounded-3xl bg-paper p-5"><p className="text-sm font-bold text-muted">{n.shared_at && trDateTime(n.shared_at)}</p><p className="mt-2 whitespace-pre-line">{n.body}</p></article>)}
      </section>

      {link.can_purchase && (
        <section className="mt-10 grid gap-3">
          <h2 className="text-2xl">Paket satın al</h2>
          <p className="text-muted">Satın alacağınız paket <b>{cur.full_name}</b> için tanımlanır.</p>
          {(versions ?? []).length === 0 && <Empty>Şu anda satışta paket yok. Bilgi için bizimle iletişime geçin.</Empty>}
          <div className="grid gap-3 md:grid-cols-2">
            {(versions ?? []).map((v: any) => (
              <Link key={v.id} href={`/satin-al/${v.id}?ogrenci=${cur.id}`} className="rounded-3xl border-2 border-line p-5 hover:border-action">
                <p className="font-display text-xl font-bold">{v.packages.title}{v.packages.kind === "test" && <span className="ml-2 rounded-full bg-butter px-2 py-0.5 text-sm">Test</span>}</p>
                <p className="mt-1 text-muted">{v.session_count} seans · {v.validity_days} gün geçerli</p>
                <p className="mt-3 text-2xl font-extrabold tabular-nums">{kurusToTl(v.price_kurus)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {(orders ?? []).length > 0 && (
        <section className="mt-10 grid gap-2">
          <h2 className="text-2xl">Siparişlerim</h2>
          {orders!.map((o: any) => {
            const open = (o.refund_requests ?? []).some((r: any) => r.status === "acik");
            return (
              <div key={o.id} className="rounded-2xl border border-line px-4 py-3">
                <p>{trDateTime(o.created_at)} · {o.product_title} · {kurusToTl(o.amount_kurus)} · {o.refunded_at ? "İade edildi" : ({ bekliyor: "Ödeme bekleniyor", odendi: "Ödendi", basarisiz: "Ödeme başarısız", iptal: "İptal" } as Record<string, string>)[o.status]}{o.env !== "live" && " (test)"}{open && " · İade talebi inceleniyor"}</p>
                {o.status === "bekliyor" && <form action={recheckMyOrder.bind(null, o.id)} className="mt-2"><button className="btn-ghost text-sm">Ödeme durumunu kontrol et</button></form>}
                {o.status === "odendi" && !o.refunded_at && !open && (
                  <details className="mt-2"><summary className="cursor-pointer text-sm font-semibold text-muted">İade talebi oluştur</summary>
                    <div className="mt-3"><ActionForm action={requestRefund} submit="Talebi gönder" resetOnOk>
                      <input type="hidden" name="order" value={o.id} />
                      <Textarea name="reason" label="Kısaca nedeni" required rows={2} />
                    </ActionForm></div>
                  </details>
                )}
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
