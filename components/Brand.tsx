// Değerİz marka öğeleri: hedef simgesi ve başlık yıldızı.
export function Target({ size = 32, ring = "rgb(var(--ink))", dot = "rgb(var(--accent))", className = "" }: { size?: number; ring?: string; dot?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="26.5" fill="none" stroke={ring} strokeWidth="10" />
      <circle cx="32" cy="32" r="9.5" fill={dot} />
    </svg>
  );
}

export function Star({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`inline-block h-[0.72em] w-[0.72em] align-[-0.02em] ${className}`}>
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="rgb(var(--accent))" />
    </svg>
  );
}

// Küçük çizgi simgeler (24x24, stroke). Değerler sabit, kullanıcı verisi değildir.
const ICONS: Record<string, string> = {
  aile: '<path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/><path d="M2.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M13.5 16.5c.9-1.2 2.1-1.8 3.5-1.8 2.6 0 4.5 2 4.5 5.3"/>',
  plan: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M7.5 14l2.5 2.5 5-5"/>',
  pozitif: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  hedef: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  mizac: '<path d="M12 3a7 7 0 0 0-4 12.7V18h8v-2.3A7 7 0 0 0 12 3z"/><path d="M9.5 21h5M10 10.5c0-1.2.9-2 2-2s2 .8 2 2c0 1.5-2 1.6-2 3"/>',
  stil: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  sinav: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5M12 2.5V6"/>',
  deneme: '<path d="M3.5 20.5h17M6 17V11M10.5 17V6.5M15 17v-5M19.5 17V8.5"/>',
  kilit: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  bilim: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 15h9"/>',
  pusula: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  koc: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/><path d="M17 4.5l1.5 1.5 3-3"/>',
  egitim: '<path d="M2.5 9L12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v5c1.6 1.6 3.4 2.4 5.5 2.4s3.9-.8 5.5-2.4v-5M21.5 9v5"/>',
  sohbet: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8.5 10h7"/>',
};
export function Icon({ name, className = "h-7 w-7" }: { name: keyof typeof ICONS | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: ICONS[name] ?? "" }} />
  );
}
