import PanelTitle, { Empty, Stat } from "@/components/PanelTitle";
import { ActButton } from "@/components/platform/Buttons";
import { createClient, getMe } from "@/lib/supabase/server";
import { trDateTime, SESSION_KIND, SESSION_STATUS } from "@/lib/platform";
import { studentCompleteTask, studentConsent } from "@/app/platform-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seanslarım" };

export default async function Seanslarim() {
  const me = await getMe();
  const supabase = await createClient();
  const now = new Date().toISOString();
  const [{ data: credits }, { data: sessions }, { data: links }, { data: tasks }, { data: notes }, { data: adult }, { data: gl }] = await Promise.all([
    supabase.rpc("credit_summary", { p_student: me!.id }),
    supabase.from("sessions").select("id,kind,starts_at,status").eq("student_id", me!.id).order("starts_at", { ascending: false }).limit(30),
    supabase.from("session_links").select("session_id,meeting_url"),
    supabase.from("tasks").select("id,title,details,due_on,done_at").eq("student_id", me!.id).order("done_at", { nullsFirst: true }).order("due_on").limit(40),
    supabase.from("notes").select("id,body,shared_at").eq("student_id", me!.id).eq("audience", "ogrenci").eq("status", "paylasildi").order("shared_at", { ascending: false }),
    supabase.rpc("is_adult", { p_student: me!.id }),
    supabase.from("guardian_links").select("id,guardian_id,adult_consent_at,status").eq("student_id", me!.id).eq("status", "active"),
  ]);
  const url = new Map((links ?? []).map((l) => [l.session_id, l.meeting_url]));
  const remaining = (credits ?? []).filter((e: any) => e.expires_at > now).reduce((n: number, e: any) => n + e.remaining, 0);
  const upcoming = (sessions ?? []).filter((s) => s.status === "planlandi" && s.starts_at > now).reverse();
  const past = (sessions ?? []).filter((s) => !(s.status === "planlandi" && s.starts_at > now));
  return (
    <>
      <PanelTitle title="Seanslarım" lead="Seans takvimin, görevlerin ve koçunun sana yazdığı geri bildirimler." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat n={remaining} label="Kalan seans hakkı" tint="bg-sage" />
        <Stat n={(tasks ?? []).filter((t) => !t.done_at).length} label="Açık görev" />
      </div>

      <section className="mt-10 grid gap-3">
        <h2 className="text-2xl">Yaklaşan seanslar</h2>
        {upcoming.length === 0 ? <Empty>Planlanmış seansın yok.</Empty> : upcoming.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3">
            <span><b>{trDateTime(s.starts_at)}</b> · {SESSION_KIND[s.kind as keyof typeof SESSION_KIND]}</span>
            {url.get(s.id) && <a className="btn-primary text-sm" href={url.get(s.id)} target="_blank" rel="noopener noreferrer">Görüşmeye katıl<span className="sr-only"> (yeni sekmede açılır)</span></a>}
          </div>
        ))}
      </section>

      <section className="mt-10 grid gap-3">
        <h2 className="text-2xl">Görevlerim</h2>
        {(tasks ?? []).length === 0 ? <Empty>Koçun henüz görev eklemedi.</Empty> : tasks!.map((t) => (
          <div key={t.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-line px-4 py-3">
            <span><b className={t.done_at ? "line-through" : ""}>{t.title}</b>{t.done_at && <span className="ml-2 chip bg-sage">Tamamlandı</span>}{t.due_on && <span className="text-muted"> · son tarih {new Date(t.due_on).toLocaleDateString("tr-TR")}</span>}{t.details && <span className="mt-1 block whitespace-pre-line text-muted">{t.details}</span>}</span>
            {!t.done_at && <ActButton run={studentCompleteTask.bind(null, t.id)} className="btn-primary text-sm">Tamamladım</ActButton>}
          </div>
        ))}
      </section>

      <section className="mt-10 grid gap-3">
        <h2 className="text-2xl">Koçumun geri bildirimleri</h2>
        {(notes ?? []).length === 0 ? <Empty>Henüz geri bildirim yok.</Empty> : notes!.map((n) => (
          <article key={n.id} className="rounded-3xl bg-paper p-5"><p className="text-sm font-bold text-muted">{n.shared_at && trDateTime(n.shared_at)}</p><p className="mt-2 whitespace-pre-line">{n.body}</p></article>
        ))}
      </section>

      {past.length > 0 && (
        <section className="mt-10 grid gap-2">
          <h2 className="text-2xl">Geçmiş seanslar</h2>
          {past.map((s) => <p key={s.id} className="rounded-2xl border border-line px-4 py-3">{trDateTime(s.starts_at)} · {SESSION_KIND[s.kind as keyof typeof SESSION_KIND]} · {SESSION_STATUS[s.status as keyof typeof SESSION_STATUS]}</p>)}
        </section>
      )}

      {adult && (gl ?? []).length > 0 && (
        <section className="mt-10 grid gap-3 rounded-3xl border-2 border-line p-5">
          <h2 className="text-2xl">Velimle paylaşım</h2>
          <p className="text-muted">18 yaşını doldurduğun için velin, sen izin vermedikçe senin bilgilerini göremez.</p>
          {gl!.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-3">
              <span>{l.adult_consent_at ? "Velin seans takvimini, haklarını ve koçun veliye yazdığı özetleri görebiliyor." : "Velin şu anda hiçbir bilgini göremiyor."}</span>
              <ActButton run={studentConsent.bind(null, l.id, !l.adult_consent_at)} confirmText={l.adult_consent_at ? "Velinin erişimi kapatılsın mı?" : "Velin seans takvimini, haklarını ve koçun veliye yazdığı özetleri görebilecek. Onaylıyor musun?"}>
                {l.adult_consent_at ? "İzni geri al" : "İzin ver"}
              </ActButton>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
