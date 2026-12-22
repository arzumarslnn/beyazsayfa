export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2" aria-label="Değerİz">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="26.5" fill="none" stroke={light ? "rgb(var(--paper))" : "rgb(var(--ink))"} strokeWidth="10" />
        <circle cx="32" cy="32" r="9.5" fill="rgb(var(--accent))" />
      </svg>
      <span className={`font-display text-2xl font-bold tracking-tight ${light ? "text-paper" : "text-ink"}`}>
        Değer<span className="text-accent">İz</span>
      </span>
    </span>
  );
}
