// Aylık görüşme hedefleri (Aylık paket ve Tam paket için aynı).
export const MONTHLY_QUOTA = { ogrenci: 4, veli: 3, ortak: 1 } as const;
export const KIND_LABEL = { ogrenci: "Öğrenci görüşmesi", veli: "Veli görüşmesi", ortak: "Öğrenci-veli ortak görüşme" } as const;
export type Kind = keyof typeof MONTHLY_QUOTA;

/** İstanbul saatine göre bu ayın ilk günü (YYYY-MM-01). */
export function monthStart(d = new Date()) {
  const t = new Date(d.getTime() + 3 * 36e5);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-01`;
}
export function countByKind(rows: { kind: string; held_on: string }[], from = monthStart()) {
  const c: Record<Kind, number> = { ogrenci: 0, veli: 0, ortak: 0 };
  for (const r of rows) if (r.held_on >= from && r.kind in c) c[r.kind as Kind]++;
  return c;
}
export const monthName = (d = new Date()) => new Date(d.getTime() + 3 * 36e5).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });
