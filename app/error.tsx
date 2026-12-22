"use client";
// Beklenmeyen hata ekranı: teknik ayrıntı göstermez, kullanıcıya ne yapacağını söyler.
export default function Hata({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="wrap max-w-xl py-20">
      <h1 className="text-3xl">Bir sorun oluştu</h1>
      <p className="mt-3 text-lg text-muted">Sayfa şu anda açılamadı. Bir ödeme ya da kayıt işlemi yapıyorduysanız tekrar göndermeden önce panelinizden durumu kontrol edin.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-primary" onClick={() => reset()}>Tekrar dene</button>
        <a className="btn-ghost" href="/panel">Panele dön</a>
      </div>
    </section>
  );
}
