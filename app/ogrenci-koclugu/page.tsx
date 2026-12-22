import Link from "next/link";
import { PROCESS, formByNo, WHO_LABEL } from "@/lib/forms";
import { PACKAGES } from "@/lib/catalog";
import PackageCard from "@/components/PackageCard";
import { Icon, Target } from "@/components/Brand";
import { COACHING_AREAS } from "@/lib/content";
import { getMe } from "@/lib/supabase/server";
export const metadata = { title: "Öğrenci Koçluğu ve Danışmanlığı" };

const WHO_BG = { ogrenci: "bg-blush", veli: "bg-sky", yonetim: "bg-paper" } as const;
const TREND = [56, 58.5, 61, 60, 64.75, 68.5];
const SUBJ: [string, number, number][] = [["Türkçe", 28, 40], ["Matematik", 18.5, 40], ["Fen", 9, 20], ["Sosyal", 13, 20]];
const n = (x: number) => String(x).replace(".", ",");
const MONTH = ["s", "v", "s", "v", "s", "v", "s", "o"] as const;

export default async function Page() {
  const me = await getMe().catch(() => null);
  return (
    <>
      <section className="overflow-hidden bg-ink text-paper">
        <div className="wrap grid items-center gap-12 py-16 md:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col gap-5">
            <h1 className="text-paper">Öğrenci koçluğu ve danışmanlığı</h1>
            <p className="lead text-paper/80">Hedefler; öğrenci, aile ve koçun birlikte yürüttüğü görüşmeler sonucunda, öğrencinin istekleri ve güçlü yönleri gözetilerek ortak kararla belirlenir. Ardından akademik başarıyı, motivasyonu ve aile içi iletişimi birlikte ele alan, öğrenciye özel bir yol haritası oluşturulur.</p>
            <div className="flex flex-wrap gap-2">{["Ortaokul ve lise", "LGS ve YKS hazırlığı", "Online ya da yüz yüze"].map((x) => <span key={x} className="rounded-full border border-paper/25 px-3.5 py-1.5 text-sm font-semibold">{x}</span>)}</div>
            <div className="flex flex-wrap gap-3"><a href="#paketler" className="btn-primary">Paketleri gör</a><Link href="/iletisim" className="btn border-2 border-paper/40 text-paper">Ücretsiz ön görüşme</Link></div>
          </div>
          <svg viewBox="0 0 520 420" className="order-first h-auto w-full max-w-md md:order-none md:max-w-none" aria-hidden="true">
            <rect x="40" y="300" width="440" height="14" rx="7" fill="#ffffff26" />
            <rect x="300" y="160" width="150" height="104" rx="12" fill="#F7F5F0" />
            <rect x="314" y="174" width="122" height="64" rx="6" fill="#1F2A44" />
            <path d="M326 226 L350 210 L372 216 L396 196 L424 186" fill="none" stroke="#E8772E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="330" y="274" width="90" height="26" rx="6" fill="#F7F5F0" />
            <g transform="translate(120 228) rotate(-6)"><rect width="120" height="72" rx="6" fill="#E8772E" /><rect x="8" y="8" width="104" height="56" rx="3" fill="#FCEBDD" /><path d="M20 24h60M20 36h76M20 48h48" stroke="#1F2A44" strokeWidth="4" strokeLinecap="round" opacity=".7" /></g>
            <g transform="translate(200 120)"><circle r="34" fill="#F7F5F0" /><rect x="-40" y="40" width="80" height="120" rx="34" fill="#F7F5F0" /></g>
            <path d="M228 190 L300 214" stroke="#F7F5F0" strokeWidth="18" strokeLinecap="round" />
            <circle cx="420" cy="70" r="44" fill="none" stroke="#fff" strokeWidth="14" /><circle cx="420" cy="70" r="16" fill="#E8772E" />
            <g fill="#E8772E"><circle cx="250" cy="70" r="5" opacity=".4" /><circle cx="290" cy="60" r="6" opacity=".6" /><circle cx="332" cy="58" r="7" opacity=".8" /><circle cx="372" cy="64" r="7" /></g>
          </svg>
        </div>
      </section>

      <section className="wrap py-20">
        <div className="mb-10 flex flex-col gap-3 md:max-w-2xl">
          <h2>Birlikte çalıştığımız alanlar</h2>
          <p className="lead">Başarıyı yalnızca ders saatleriyle değil; öğrencinin kendini tanıması, düşünme biçimi ve ailesiyle kurduğu iletişimle birlikte ele alıyoruz.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COACHING_AREAS.map((a, i) => {
            const dark = i === 3 || i === 4;
            return (
              <article key={a.t} className={`flex flex-col gap-3 rounded-3xl p-6 ${dark ? "bg-ink text-paper" : "border border-line bg-paper"}`}>
                <span className={`grid h-14 w-14 place-items-center rounded-2xl ${dark ? "bg-paper/10 text-accent" : "bg-blush text-leaf"}`}><Icon name={a.icon} /></span>
                <h3 className={`text-lg ${dark ? "text-paper" : ""}`}>{a.t}</h3>
                <p className={`text-[15px] ${dark ? "text-paper/80" : "text-muted"}`}>{a.d}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-line bg-paper py-20">
        <div className="wrap grid items-center gap-12 md:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col gap-4">
            <h2>Deneme analizi: netlerin arkasındaki hikâye</h2>
            <p className="lead">Her deneme sonucunu yalnızca bir puan olarak değil, öğrencinin gelişimini gösteren bir veri olarak ele alıyoruz. Öğrenci denemelerini panelinden girer; koç ve veli gelişimi grafikte izler.</p>
            <ul className="mt-2 grid gap-3">{["Ders ve konu bazında doğru, yanlış ve boş dağılımı", "Tekrarlayan hata türlerinin ve eksik konuların tespiti", "Süre kullanımı ve soru çözme stratejisinin değerlendirilmesi", "Sonuçlara göre güncellenen haftalık çalışma planı"].map((x) => <li key={x} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-action text-xs font-bold text-action-ink">✓</span>{x}</li>)}</ul>
          </div>
          <div className="grid gap-5 rounded-3xl border border-line bg-bg p-6">
            <b className="font-display text-lg">Öğrenci gelişim paneli</b>
            <div className="grid grid-cols-3 gap-3">
              {[["68,5", "Son deneme neti", ""], ["+12,5", "İlk denemeye göre", "text-leaf"], ["75", "Dönem hedefi", ""]].map(([v, l, c]) => <div key={l} className="rounded-2xl border border-line bg-paper p-3"><b className={`block font-display text-2xl font-extrabold ${c}`}>{v}</b><small className="text-xs text-muted">{l}</small></div>)}
            </div>
            <div>
              <div className="flex h-28 items-end gap-2 border-b-2 border-line">{TREND.map((v, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-xs text-muted">{n(v)}</span><i className={`block w-full max-w-[44px] rounded-t-lg ${i === TREND.length - 1 ? "bg-action" : "bg-ink"}`} style={{ height: `${((v - 40) / 40) * 100}%` }} /></div>)}</div>
              <div className="mt-1 flex gap-2">{TREND.map((_, i) => <span key={i} className="flex-1 text-center text-[11px] text-muted">{i + 1}. deneme</span>)}</div>
            </div>
            <div className="grid gap-2">{SUBJ.map(([d, v, t]) => <div key={d} className="grid grid-cols-[84px_1fr_64px] items-center gap-3 text-sm"><span>{d}</span><span className="h-3.5 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-ink" style={{ width: `${(v / t) * 100}%` }} /></span><span className="text-right tabular-nums text-muted">{n(v)} / {t}</span></div>)}</div>
            <p className="text-xs text-muted">Örnek görünüm: panelin nasıl göründüğünü göstermek içindir, gerçek bir öğrenciye ait değildir.</p>
          </div>
        </div>
      </section>

      <section className="wrap py-20">
        <div className="mb-12 flex flex-col gap-3 md:max-w-2xl">
          <h2>Koçluk süreci nasıl ilerler?</h2>
          <p className="lead">Yapılan her çalışma bir forma ve bir amaca bağlıdır. Böylece öğrenci, veli ve koç nerede olduğumuzu her an bilir.</p>
        </div>
        <ol className="grid gap-5">
          {PROCESS.map((s, i) => (
            <li key={s.t} className="grid gap-4 rounded-3xl border border-line p-6 md:grid-cols-[80px_1fr_1.1fr] md:items-start md:p-8">
              <span className="font-display text-5xl font-extrabold text-accent tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <div><h3>{s.t}</h3><p className="mt-2 text-muted">{s.d}</p></div>
              <div className="flex flex-wrap gap-2 md:justify-end">
                {s.forms.map((n) => { const f = formByNo(n)!; return (
                  <span key={n} className={`chip ${WHO_BG[f.who]} text-ink`}>{f.no}. {f.title}</span>
                ); })}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 flex flex-wrap gap-4 text-sm text-muted">
          <span><i className="mr-1.5 inline-block h-3 w-3 rounded-full bg-blush align-middle" />{WHO_LABEL.ogrenci}</span>
          <span><i className="mr-1.5 inline-block h-3 w-3 rounded-full bg-sky align-middle" />{WHO_LABEL.veli}</span>
          <span><i className="mr-1.5 inline-block h-3 w-3 rounded-full border border-line bg-paper align-middle" />{WHO_LABEL.yonetim} (yalnızca koç görür)</span>
        </p>
      </section>

      <section className="wrap pb-20">
        <div className="grid items-center gap-8 rounded-[2rem] bg-ink p-8 text-paper md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h3 className="text-2xl text-paper">Her ay 8 görüşme</h3>
            <p className="mt-2 text-paper/80">Öğrenciyle düzenli takip, veliyle bilgilendirme ve ayda bir kez üçümüzün bir araya geldiği ortak değerlendirme. Görüşme sayıları veli panelinde her ay takip edilir.</p>
          </div>
          <div className="grid grid-cols-4 gap-2.5 md:grid-cols-8" role="img" aria-label="Bir aylık görüşme düzeni: 4 öğrenci, 3 veli, 1 ortak görüşme">
            {MONTH.map((k, i) => <div key={i} className={`grid aspect-square place-items-center rounded-2xl text-xs font-semibold ${k === "s" ? "bg-action text-action-ink" : k === "v" ? "bg-paper/15 text-paper" : "bg-paper text-ink"}`}>{k === "s" ? "Öğrenci" : k === "v" ? "Veli" : "Ortak"}</div>)}
          </div>
        </div>
      </section>

      <section id="paketler" className="scroll-mt-24 bg-paper py-20">
        <div className="wrap">
          <div className="mb-10 flex flex-col gap-3 md:max-w-2xl">
            <span className="eyebrow">Paketler</span>
            <h2>Paketler ve fiyatlar</h2>
            <p className="lead">Her süreç, 30 dakikalık ücretsiz ön görüşmeyle başlar. İhtiyacınızı dinledikten sonra size en uygun paketi birlikte seçeriz.</p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {PACKAGES.map((p) => <PackageCard key={p.key} p={p} loggedIn={!!me} />)}
          </div>
          <div className="mt-6 grid items-center gap-5 rounded-[2rem] bg-blush p-6 md:grid-cols-[auto_1fr]">
            <span className="font-display text-5xl font-extrabold text-leaf">8</span>
            <div>
              <h3 className="text-xl">Diğer koçluk paketlerinden farkımız: ayda 8 birebir görüşme</h3>
              <p className="mt-1 text-muted">Birçok koçluk paketi yalnızca öğrenci görüşmelerini kapsar. Değerİz&apos;de her ay 4 öğrenci görüşmesine ek olarak 3 veli görüşmesi ve 1 öğrenci-veli ortak görüşmesi yapılır. Böylece aile, sürecin gerçek bir parçası olur.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap pt-4">
        <div className="relative flex flex-col items-start gap-6 overflow-hidden rounded-[2rem] bg-blush p-8 md:flex-row md:items-center md:justify-between">
          <div><h3 className="text-2xl">Yol haritanızı birlikte çizelim</h3><p className="mt-2 text-muted">30 dakikalık ücretsiz ön görüşmede öğrencinin ihtiyacını dinliyor, size uygun programı öneriyoruz.</p></div>
          <Link href="/iletisim" className="btn-primary">Ücretsiz ön görüşme al</Link>
        </div>
      </section>
    </>
  );
}
