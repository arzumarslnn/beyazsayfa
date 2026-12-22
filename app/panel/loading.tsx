// Panel sayfaları yüklenirken gösterilen iskelet (yavaş bağlantıda boş ekran yerine).
export default function Yukleniyor() {
  return (
    <div aria-busy="true" aria-live="polite" className="grid gap-4">
      <span className="sr-only">Yükleniyor…</span>
      <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-paper" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-paper" />)}
      </div>
      <div className="h-48 animate-pulse rounded-3xl bg-paper" />
    </div>
  );
}
