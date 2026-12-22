import { notFound } from "next/navigation";
import PanelTitle, { Empty, Stat } from "@/components/PanelTitle";
import ActionForm from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/Fields";
import { ActButton } from "@/components/platform/Buttons";
import { requireStaff } from "@/lib/supabase/server";
import { trDateTime, SESSION_KIND, SESSION_STATUS } from "@/lib/platform";
import { coachSchedule, coachComplete, coachCancel, coachAddTask, coachSaveDraft, coachShare, coachDeleteDraft, coachRetract } from "@/app/platform-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Öğrenci" };

export default async function KocOgrenci({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireStaff("coach", `/panel/koc/${id}`);
  const { data: st } = await supabase.from("profiles").select("id,full_name,grade").eq("id", id).maybeSingle();
  const { data: ok } = await supabase.rpc("is_assigned_coach", { p_student: id });
  if (!st || !ok) notFound();
  const [{ data: credits }, { data: sessions }, { data: links }, { data: tasks }, { data: notes }, { data: cfg }] = await Promise.all([
    supabase.rpc("credit_summary", { p_student: id }),
    supabase.from("sessions").select("id,kind,starts_at,ends_at,status").eq("student_id", id).order("starts_at", { ascending: false }).limit(40),
    supabase.from("session_links").select("session_id,meeting_url"),
    supabase.from("tasks").select("id,title,due_on,done_at").eq("student_id", id).order("created_at", { ascending: false }).limit(30),
    supabase.from("notes").select("id,audience,body,status,shared_at,created_at").eq("student_id", id).order("created_at", { ascending: false }).limit(30),
    supabase.from("app_config").select("cancel_free_hours").maybeSingle(),
  ]);
  const now = new Date();
  const active = (credits ?? []).filter((e: any) => new Date(e.expires_at) > now);
  const remaining = active.reduce((n: number, e: any) => n + e.remaining, 0);
  const url = new Map((links ?? []).map((l) => [l.session_id, l.meeting_url]));
  const free = cfg?.cancel_free_hours ?? 24;

  return (
    <>
      <PanelTitle title={st.full_name || "Öğrenci"} lead={st.grade || undefined} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat n={remaining} label="Kalan seans hakkı" tint="bg-sage" />
        <Stat n={(sessions ?? []).filter((s) => s.status === "planlandi").length} label="Planlı seans" />
        <Stat n={active[0] ? new Date(active[0].expires_at).toLocaleDateString("tr-TR") : "—"} label="En yakın hak bitişi" />
      </div>

      <section className="mt-10 grid gap-4">
        <h2 className="text-2xl">Seans planla</h2>
        <div className="rounded-3xl bg-paper p-5">
          <ActionForm action={coachSchedule} submit="Seansı planla (1 hak ayrılır)" resetOnOk>
            <input type="hidden" name="student" value={id} />
            <Input name="starts" type="datetime-local" label="Tarih ve saat (Türkiye saati)" required min={new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 16)} />
            <Select name="minutes" label="Süre" options={[["50", "50 dakika"], ["40", "40 dakika"], ["60", "60 dakika"], ["30", "30 dakika"]]} />
            <Select name="kind" label="Görüşme türü" options={Object.entries(SESSION_KIND) as [string, string][]} />
            <Input name="url" type="url" label="Görüşme bağlantısı (Meet/Zoom)" placeholder="https://" hint="Yalnızca öğrenci ve size görünür." />
          </ActionForm>
        </div>
        <p className="text-sm text-muted">Seansa {free} saatten fazla kala yapılan iptalde hak geri döner; daha geç iptalde hak düşer.</p>
        {(sessions ?? []).length === 0 ? <Empty>Henüz seans yok.</Empty> : (
          <ul className="grid gap-2">
            {(sessions ?? []).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
                <span><b>{trDateTime(s.starts_at)}</b> · {SESSION_KIND[s.kind as keyof typeof SESSION_KIND]} · {SESSION_STATUS[s.status as keyof typeof SESSION_STATUS]}
                  {url.get(s.id) && s.status === "planlandi" && <> · <a className="text-action-text underline" href={url.get(s.id)} target="_blank" rel="noopener noreferrer">Görüşme bağlantısı<span className="sr-only"> (yeni sekmede açılır)</span></a></>}</span>
                {s.status === "planlandi" && (
                  <span className="flex flex-wrap gap-2">
                    {new Date(s.starts_at) <= now && <>
                      <ActButton run={coachComplete.bind(null, s.id, id, true)} className="btn-primary text-sm" confirmText="Seans yapıldı olarak işaretlensin mi? Bu işlem geri alınamaz.">Yapıldı</ActButton>
                      <ActButton run={coachComplete.bind(null, s.id, id, false)} confirmText="Öğrenci katılmadı olarak işaretlensin mi? Hak düşer.">Katılmadı</ActButton>
                    </>}
                    <ActButton run={coachCancel.bind(null, s.id, id, false)} confirmText={(new Date(s.starts_at).getTime() - now.getTime()) / 36e5 >= free ? "Öğrencinin isteğiyle iptal: hak geri döner. Onaylıyor musunuz?" : `Öğrencinin isteğiyle iptal: seansa ${free} saatten az kaldığı için hak düşer. Onaylıyor musunuz?`}>İptal (öğrenci isteği)</ActButton>
                    <ActButton run={coachCancel.bind(null, s.id, id, true)} confirmText="Benden kaynaklı iptal: öğrencinin hakkı geri döner. Onaylıyor musunuz?">İptal (benden kaynaklı)</ActButton>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 grid gap-4">
        <h2 className="text-2xl">Görevler</h2>
        <p className="text-muted">Görevler yalnızca öğrenciye görünür.</p>
        <div className="rounded-3xl bg-paper p-5">
          <ActionForm action={coachAddTask} submit="Görevi ekle" resetOnOk>
            <input type="hidden" name="student" value={id} />
            <Input name="title" label="Görev" required maxLength={200} />
            <Textarea name="details" label="Ayrıntı" rows={3} maxLength={2000} />
            <Input name="due" type="date" label="Son tarih" />
          </ActionForm>
        </div>
        {(tasks ?? []).length === 0 && <Empty>Henüz görev yok.</Empty>}
        <ul className="grid gap-2">
          {(tasks ?? []).map((t) => (
            <li key={t.id} className="rounded-2xl border border-line px-4 py-3">{t.done_at ? "✓ " : ""}<b>{t.title}</b>{t.due_on && <span className="text-muted"> · son tarih {new Date(t.due_on).toLocaleDateString("tr-TR")}</span>}</li>
          ))}
        </ul>
      </section>

      <section className="mt-12 grid gap-4">
        <h2 className="text-2xl">Geri bildirim ve veli özeti</h2>
        <p className="text-muted">Öğrenciye yazdığınız geri bildirim veliye, veliye yazdığınız özet öğrenciye görünmez. Taslağı paylaşmadan önce önizleyin.</p>
        <div className="rounded-3xl bg-paper p-5">
          <ActionForm action={coachSaveDraft} submit="Taslak olarak kaydet" resetOnOk>
            <input type="hidden" name="student" value={id} />
            <Select name="audience" label="Kime" required options={[["ogrenci", "Öğrenciye geri bildirim"], ["veli", "Veliye ilerleme özeti"]]} />
            <Textarea name="body" label="Metin" required rows={5} maxLength={4000} hint="En fazla 4000 karakter. Sağlık, tanı, ilaç ya da psikolojik değerlendirme yazmayın." />
          </ActionForm>
        </div>
        {(notes ?? []).length === 0 && <Empty>Henüz taslak ya da paylaşılmış not yok.</Empty>}
        <ul className="grid gap-3">
          {(notes ?? []).map((n) => (
            <li key={n.id} className={`rounded-3xl p-5 ${n.status === "taslak" ? "border-2 border-dashed border-line" : "bg-paper"}`}>
              <p className="text-sm font-bold">{n.audience === "veli" ? "Veliye özet" : "Öğrenciye geri bildirim"} · {n.status === "taslak" ? "Taslak (kimse görmüyor)" : n.status === "geri_cekildi" ? "Geri çekildi (alıcı görmüyor)" : `Paylaşıldı ${n.shared_at ? trDateTime(n.shared_at) : ""}`}</p>
              <p className="mt-2 whitespace-pre-line">{n.body}</p>
              {n.status === "paylasildi" && (
                <div className="mt-3"><ActButton run={coachRetract.bind(null, n.id, id)} confirmText="Not alıcıdan geri çekilsin mi? Alıcı bir kez okumuş olabilir; bu işlem yalnızca bundan sonrasını engeller.">Geri çek</ActButton></div>
              )}
              {n.status === "taslak" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActButton run={coachShare.bind(null, n.id, id)} className="btn-primary text-sm" confirmText={n.audience === "veli" ? "Bu metin veliye görünecek. Paylaşılsın mı?" : "Bu metin öğrenciye görünecek. Paylaşılsın mı?"}>{n.audience === "veli" ? "Veliyle paylaş" : "Öğrenciyle paylaş"}</ActButton>
                  <ActButton run={coachDeleteDraft.bind(null, n.id, id)} confirmText="Taslak silinsin mi?">Sil</ActButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
