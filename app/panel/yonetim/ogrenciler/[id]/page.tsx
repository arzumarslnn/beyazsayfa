import Link from "next/link";
import { notFound } from "next/navigation";
import PanelTitle, { Empty } from "@/components/PanelTitle";
import ActionForm from "@/components/ActionForm";
import { Select, Textarea, Input } from "@/components/Fields";
import { MeetingBars } from "@/components/Gorusme";
import { createClient } from "@/lib/supabase/server";
import { addGorusme, deleteGorusme, addKocNotu, deleteKocNotu } from "@/app/actions";
import { countByKind, monthName, KIND_LABEL, type Kind } from "@/lib/gorusme";
import { trDate } from "@/lib/site";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: s } = await supabase.from("profiles").select("id,full_name,grade,parent_id,role").eq("id", id).maybeSingle();
  if (!s || s.role !== "ogrenci") notFound();
  const [{ data: parent }, { data: meets }, { data: notes }] = await Promise.all([
    s.parent_id ? supabase.from("profiles").select("full_name,phone").eq("id", s.parent_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("gorusmeler").select("id,kind,held_on,note").eq("student_id", id).order("held_on", { ascending: false }).limit(60),
    supabase.from("koc_notlari").select("id,audience,body,created_at").eq("student_id", id).order("created_at", { ascending: false }).limit(60),
  ]);
  const today = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  return (
    <>
      <Link href="/panel/yonetim/ogrenciler" className="mb-4 inline-block font-semibold text-muted hover:text-ink">← Öğrenciler</Link>
      <PanelTitle title={s.full_name} lead={`${s.grade ?? ""}${parent ? ` · Veli: ${parent.full_name}` : " · Veli bağlı değil"}`} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card flex flex-col gap-5">
          <h2 className="text-2xl">Bu ayki görüşmeler <span className="text-base font-medium text-muted">· {monthName()}</span></h2>
          <MeetingBars counts={countByKind(meets ?? [])} />
          <ActionForm action={addGorusme} submit="Görüşmeyi kaydet" resetOnOk className="grid gap-4 border-t border-line pt-5">
            <input type="hidden" name="student_id" value={s.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select name="kind" label="Görüşme türü" options={(Object.keys(KIND_LABEL) as Kind[]).map((k) => [k, KIND_LABEL[k]] as [string, string])} required />
              <Input name="held_on" label="Tarih" type="date" defaultValue={today} required />
            </div>
            <Input name="note" label="Kısa not" hint="İsteğe bağlı; yalnızca koç görür." />
          </ActionForm>
          {meets?.length ? (
            <ul className="divide-y divide-line">
              {meets.slice(0, 12).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>{KIND_LABEL[m.kind as Kind]} <span className="text-muted">· {trDate(m.held_on)}{m.note ? ` · ${m.note}` : ""}</span></span>
                  <form action={deleteGorusme.bind(null, m.id, s.id)}><button className="text-sm font-semibold text-muted hover:text-ink">Sil</button></form>
                </li>
              ))}
            </ul>
          ) : <Empty>Henüz görüşme kaydı yok.</Empty>}
        </section>

        <section className="card flex flex-col gap-5">
          <h2 className="text-2xl">Koç notları</h2>
          <ActionForm action={addKocNotu} submit="Notu kaydet" resetOnOk>
            <input type="hidden" name="student_id" value={s.id} />
            <Textarea name="body" label="Not" required rows={4} />
            <Select name="audience" label="Kim görsün?" options={[["ogrenci", "Öğrenci (veli göremez)"], ["veli", "Veli (aylık değerlendirme olarak)"]]} required />
          </ActionForm>
          {notes?.length ? (
            <ul className="grid gap-3">
              {notes.map((n) => (
                <li key={n.id} className="rounded-2xl border border-line p-4">
                  <div className="mb-1 flex items-center justify-between gap-3 text-xs font-semibold text-muted">
                    <span>{n.audience === "veli" ? "Veliye açık" : "Öğrenciye"} · {trDate(n.created_at)}</span>
                    <form action={deleteKocNotu.bind(null, n.id, s.id)}><button className="hover:text-ink">Sil</button></form>
                  </div>
                  <p className="whitespace-pre-line">{n.body}</p>
                </li>
              ))}
            </ul>
          ) : <Empty>Henüz not yok.</Empty>}
        </section>
      </div>
    </>
  );
}
