import Link from "next/link";
import SampleChart from "@/components/SampleChart";
import PackageCard from "@/components/PackageCard";
import { BEHAVIORS, FUNCTIONS } from "@/lib/behaviors";
import { BEHAVIOR_PACKAGES } from "@/lib/catalog";
import { TECHNIQUES } from "@/lib/content";
import { getMe } from "@/lib/supabase/server";
export const metadata = { title: "Davranış Eğitimi ve Programı" };

const STEPS = [
  ["#adim-konu", "Konunuzu seçin", "Sizi en çok zorlayan davranışla başlayın."],
  ["#adim-egitim", "Yöntemi öğrenin", "Eğitimde ABC ve dört temel tekniği öğrenin."],
  ["#adim-program", "Uygulayın ve izleyin", "Programla günlük kayıt tutun, gelişimi görün."],
];

function Phase({ id, n, title, children }: { id: string; n: number; title: string; children?: React.ReactNode }) {
  return (
    <div id={id} className="mt-20 scroll-mt-24">
      <div className="flex items-center gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-action font-display font-bold text-action-ink">{n}</span><h2 className="text-2xl md:text-3xl">{title}</h2></div>
      {children && <p className="lead mt-3 max-w-3xl">{children}</p>}
    </div>
  );
}

export default async function Page() {
  const me = await getMe().catch(() => null);
  const start = (b?: string) => {
    const to = `/panel/davranis/yeni${b ? `?b=${b}` : ""}`;
    return me ? to : `/kayit?rol=veli&sabit=1&sonra=${encodeURIComponent(to)}`;
  };
  return (
    <>
      <section className="bg-paper">
        <div className="wrap flex flex-col gap-5 py-14 md:py-20">
          <h1>Davranış eğitimi ve programı</h1>
          <p className="lead">Kalıcı davranış değişiminde temel rol ebeveyndedir. Eğitimde etkili davranış yönetimi yöntemlerini öğrenir, yapılandırılmış programla evde uygular ve değişimi somut verilerle izlersiniz.</p>
          <div className="mt-2 max-w-3xl rounded-[1.75rem] border border-line bg-bg p-7">
            <h3>Davranış eğitimi ve programı</h3>
            <p className="mt-2 text-muted">Kalıcı davranış değişiminde temel rol ebeveyndedir. Size etkili davranış yönetimi stratejileri kazandırıyor, evdeki uygulama sürecinizi yapılandırılmış bir programla birlikte izliyoruz.</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">{["8 davranış konusu, 2–18 yaş", "ABC yöntemi ve dört temel teknik", "Günde bir dakikalık kayıt", "Haftalık gelişim grafiği"].map((x) => <li key={x} className="flex gap-2"><span className="text-leaf">✓</span>{x}</li>)}</ul>
            <a href="#paketler" className="btn-ghost mt-5">Paketleri gör</a>
          </div>
          <nav aria-label="Sürecin adımları" className="mt-4 grid overflow-hidden rounded-[1.5rem] bg-ink text-paper md:grid-cols-3">
            {STEPS.map(([href, t, d], i) => (
              <a key={href} href={href} className="grid grid-cols-[44px_1fr] items-start gap-4 border-b border-paper/15 p-6 last:border-0 hover:bg-paper/5 md:border-b-0 md:border-r">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-action font-display font-bold text-action-ink">{i + 1}</span>
                <span><b className="block font-display text-lg">{t}</b><span className="text-sm text-paper/75">{d}</span></span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="wrap pb-20">
        <Phase id="adim-konu" n={1} title="Hangi davranışla başlamak istersiniz?">En sık karşılaşılan sekiz durum için eğitim ve program hazır. Her birinde çocuğunuza kazandırmak istediğimiz hedef davranış belli.</Phase>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BEHAVIORS.map((b) => (
            <div key={b.key} id={b.key} className="flex scroll-mt-24 flex-col gap-2 rounded-3xl border border-line bg-paper p-5">
              <span className="chip self-start bg-blush text-leaf">{b.age}</span>
              <h3 className="text-lg">{b.title}</h3>
              <p className="text-[15px] text-muted"><b className="text-ink">Hedef:</b> {b.target}</p>
              <Link href={start(b.key)} className="mt-auto pt-2 font-bold text-leaf">Bu davranışla başla →</Link>
            </div>
          ))}
        </div>

        <Phase id="adim-egitim" n={2} title="Eğitimde yöntemi öğrenin">Her davranışın bir öncesi ve sonrası vardır. Önce davranışı ABC yöntemiyle tanımayı, sonra ona uygun teknikleri seçmeyi öğrenirsiniz.</Phase>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[["A", "Öncül", "Davranıştan hemen önce ne oldu?"], ["B", "Davranış", "Çocuk tam olarak ne yaptı?"], ["C", "Sonuç", "Davranışın ardından ne oldu?"]].map(([l, t, q]) => (
            <div key={l} className="rounded-3xl bg-ink p-6 text-paper"><span className="font-display text-6xl font-extrabold text-accent">{l}</span><h3 className="mt-2 text-paper">{t}</h3><p className="mt-1 text-paper/75">{q}</p></div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded-3xl border border-line bg-paper px-6 py-5 text-[15px]">
          <span><b className="text-leaf">A:</b> &quot;Tablet zamanı bitti&quot; dendi.</span><span><b className="text-leaf">B:</b> Bağırdı, tableti bırakmadı.</span><span><b className="text-leaf">C:</b> Ekran süresi 10 dakika uzadı.</span><span className="text-muted">Örüntü: bağırınca istediğini elde ediyor.</span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TECHNIQUES.map(([t, d]) => <div key={t} className="rounded-b-3xl border-t-4 border-accent bg-paper p-5"><h3 className="text-lg">{t}</h3><p className="mt-1 text-[15px] text-muted">{d}</p></div>)}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">{["Bire bir oturum", "Online ya da yüz yüze", "Her oturum sonunda ev uygulaması"].map((x) => <span key={x} className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-sm font-semibold">{x}</span>)}</div>

        <Phase id="adim-program" n={3} title="Programla evde uygulayın, gelişimi izleyin">Her gün yaklaşık bir dakika ayırıp problem davranışları ve olumlu davranışları işaretlersiniz. Program kayıtlarınızdaki örüntüyü bulur ve davranışın olası sebebini gösterir: {Object.values(FUNCTIONS).map((f) => f.name.toLowerCase()).join(", ")}.</Phase>
        <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <ul className="grid gap-3">{["Kişisel uygulama planı", "Önleme, öğretme ve pekiştirme adımları", "Davranış olduğunda yapılacaklar listesi", "Haftalık değişim yüzdesi ve grafik"].map((x) => <li key={x} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-action text-xs font-bold text-action-ink">✓</span>{x}</li>)}</ul>
            <p className="rounded-2xl bg-blush px-5 py-4 text-[15px]"><b className="text-leaf">Veli üyeler için ücretsiz.</b> Programı tek başına da kullanabilir, eğitimle birlikte de yürütebilirsiniz.</p>
            <Link href={start()} className="btn-primary self-start">Programı başlat</Link>
          </div>
          <div className="rounded-3xl border border-line bg-paper p-6"><span className="chip bg-blush text-ink">Örnek görünüm</span><SampleChart /></div>
        </div>
      </section>

      <section id="paketler" className="scroll-mt-24 border-y border-line bg-paper py-20">
        <div className="wrap">
          <div className="mb-10 flex flex-col gap-3 md:max-w-2xl">
            <h2>Davranış eğitimi paketleri</h2>
            <p className="lead">Ön görüşme ücretsizdir. Davranışı birlikte tanımlar, size uygun yoğunluğu seçeriz.</p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">{BEHAVIOR_PACKAGES.map((p) => <PackageCard key={p.key} p={p} loggedIn={!!me} />)}</div>
        </div>
      </section>

      <section className="wrap pt-16">
        <div className="flex flex-col items-start gap-6 rounded-[2rem] bg-ink p-8 text-paper md:flex-row md:items-center md:justify-between">
          <div><h3 className="text-2xl text-paper">İlk adımı birlikte atalım</h3><p className="mt-2 text-paper/80">30 dakikalık ücretsiz görüşmede durumu dinleyip size uygun başlangıcı öneriyoruz.</p></div>
          <Link href="/iletisim" className="btn-primary">Ücretsiz ön görüşme al</Link>
        </div>
      </section>
    </>
  );
}
