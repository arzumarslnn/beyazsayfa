import Link from "next/link";
import PanelTitle, { Empty, Privacy } from "@/components/PanelTitle";
import { requireStaff } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Öğrencilerim" };

export default async function KocListe() {
  const { supabase, userId } = await requireStaff("coach", "/panel/koc");
  const { data: asg } = await supabase.from("coach_assignments").select("student_id").eq("coach_id", userId).eq("active", true);
  const ids = (asg ?? []).map((a) => a.student_id);
  const { data: students } = ids.length ? await supabase.from("profiles").select("id,full_name,grade").in("id", ids).order("full_name") : { data: [] as any[] };
  const credits = await Promise.all((students ?? []).map(async (s) => {
    const { data } = await supabase.rpc("credit_summary", { p_student: s.id });
    return (data ?? []).filter((e: any) => new Date(e.expires_at) > new Date()).reduce((n: number, e: any) => n + e.remaining, 0);
  }));
  return (
    <>
      <PanelTitle title="Öğrencilerim" lead="Yalnızca size atanmış öğrenciler görünür. Atama bittiğinde erişim hemen kapanır." />
      <Privacy>Notlarınız taslak olarak kalır; siz “Paylaş” demeden öğrenci ya da veli göremez. Sağlık, tanı veya ilaç bilgisi yazmayın.</Privacy>
      <div className="mt-6 grid gap-3">
        {(students ?? []).length === 0 ? <Empty>Size atanmış öğrenci yok.</Empty> : (students ?? []).map((s, i) => (
          <Link key={s.id} href={`/panel/koc/${s.id}`} className="flex items-center justify-between rounded-3xl bg-paper p-5 hover:bg-blush">
            <span><b className="text-lg">{s.full_name || "İsimsiz öğrenci"}</b>{s.grade && <span className="text-muted"> · {s.grade}</span>}</span>
            <span className="font-bold tabular-nums">{credits[i]} hak</span>
          </Link>
        ))}
      </div>
    </>
  );
}
