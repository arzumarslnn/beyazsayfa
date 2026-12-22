import { MONTHLY_QUOTA, KIND_LABEL, type Kind } from "@/lib/gorusme";
import { trDate } from "@/lib/site";

export function MeetingBars({ counts }: { counts: Record<Kind, number> }) {
  return (
    <div className="grid gap-3">
      {(Object.keys(MONTHLY_QUOTA) as Kind[]).map((k) => {
        const q = MONTHLY_QUOTA[k], c = counts[k];
        return (
          <div key={k} className="grid grid-cols-[1fr_56px] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[190px_1fr_56px]">
            <span className="text-[15px]">{KIND_LABEL[k]}</span>
            <span className="order-3 col-span-2 h-2.5 overflow-hidden rounded-full bg-line sm:order-none sm:col-span-1"><i className="block h-full rounded-full bg-action" style={{ width: `${Math.min(100, (c / q) * 100)}%` }} /></span>
            <b className="text-right tabular-nums">{c}/{q}</b>
          </div>
        );
      })}
    </div>
  );
}

export function NoteList({ notes, empty }: { notes: { id: string; body: string; created_at: string }[]; empty: string }) {
  if (!notes.length) return <p className="text-muted">{empty}</p>;
  return (
    <div className="grid gap-3">
      {notes.map((n) => (
        <div key={n.id} className="rounded-2xl bg-blush px-5 py-4">
          <small className="mb-1 block text-xs font-semibold text-muted">{trDate(n.created_at)}</small>
          <p className="whitespace-pre-line">{n.body}</p>
        </div>
      ))}
    </div>
  );
}
