import Link from "next/link";
import type { Package } from "@/lib/catalog";
import { tl } from "@/lib/site";

// Paket kartı: fiyat herkese açıktır; satın alma için üye girişi gerekir.
export default function PackageCard({ p, loggedIn }: { p: Package; loggedIn: boolean }) {
  return (
    <div className={`flex flex-col gap-5 rounded-[2rem] bg-bg p-8 ${p.featured ? "ring-2 ring-action" : "border border-line"}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-3xl">{p.title}</h3>
        {p.badge && <span className="chip bg-action text-action-ink">{p.badge}</span>}
      </div>
      <p className="text-muted">{p.summary}</p>
      <ul className="grid gap-2">{p.items.map((x) => <li key={x} className="flex gap-2"><span className="text-leaf">✓</span>{x}</li>)}</ul>
      <div className="mt-auto flex flex-col gap-3 pt-2">
        <div>
          <span className="font-display text-4xl font-extrabold tabular-nums">{tl(p.price)}</span>
          {p.duration && <span className="text-muted"> / {p.duration}</span>}
        </div>
        <Link href={loggedIn ? `/odeme/${p.key}` : `/kayit?sonra=/odeme/${p.key}`} className={p.featured ? "btn-primary" : "btn-ghost"}>
          {loggedIn ? "Satın al" : "Üye ol ve satın al"}
        </Link>
        <Link href="/iletisim" className="text-center text-sm font-semibold text-muted hover:text-ink">Önce ücretsiz ön görüşme yapmak istiyorum</Link>
      </div>
    </div>
  );
}
