import Link from "next/link";
import Photo from "@/components/Photo";
import VideoPlayer from "@/components/VideoPlayer";
import { getStories, StoryGrid, ShareCta } from "@/components/Testimonials";
import { Star, Target, Icon } from "@/components/Brand";
import { BEHAVIORS } from "@/lib/behaviors";
import { PACKAGES, BEHAVIOR_PACKAGES } from "@/lib/catalog";
import { COACHING_AREAS, STEPS3, VALUES, FAQ } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";
import { getSetting } from "@/lib/settings";
import { SITE, tl } from "@/lib/site";

export const revalidate = 300;

async function getPosts() {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("blog_posts").select("slug,title,category,excerpt,read_min,cover").eq("published", true).order("created_at", { ascending: false }).limit(3);
    return data ?? [];
  } catch { return []; }
}

function HeroArt() {
  return (
    <svg viewBox="0 0 560 480" className="h-auto w-full max-h-[340px]" aria-hidden="true">
      <circle cx="430" cy="150" r="118" fill="none" stroke="#fff" strokeWidth="40" />
      <circle cx="430" cy="150" r="58" fill="none" stroke="#ffffff55" strokeWidth="16" />
      <circle cx="430" cy="150" r="26" fill="#E8772E" />
      <path d="M40 440 C140 430 170 350 240 330 S350 260 395 190" fill="none" stroke="#ffffff30" strokeWidth="3" strokeDasharray="2 14" strokeLinecap="round" />
      <g fill="#E8772E">
        {[[62, 432, 70, .35], [112, 420, 60, .45], [160, 394, 48, .55], [204, 356, 40, .65], [256, 326, 52, .75], [306, 298, 38, .85], [348, 258, 30, 1]].map(([x, y, r, o]) => (
          <ellipse key={x} cx={x} cy={y} rx="11" ry="17" transform={`rotate(${r} ${x} ${y})`} opacity={o} />
        ))}
      </g>
      <g fill="#fff"><circle cx="150" cy="120" r="3" /><circle cx="230" cy="70" r="2" /><circle cx="300" cy="150" r="2.5" /><circle cx="90" cy="230" r="2" /><circle cx="520" cy="330" r="3" /></g>
      <path d="M0 480 Q140 400 280 450 T560 420 V480Z" fill="#ffffff12" />
      <g transform="translate(100 300)"><circle r="20" fill="#F7F5F0" /><rect x="-18" y="24" width="36" height="60" rx="16" fill="#F7F5F0" /></g>
      <g transform="translate(150 330)"><circle r="14" fill="#E8772E" /><rect x="-13" y="18" width="26" height="42" rx="12" fill="#E8772E" /></g>
    </svg>
  );
}

export default async function Home() {
  const [posts, stories, introVideo] = await Promise.all([getPosts(), getStories(6), getSetting("intro_video")]);
  const summary = [
    ["Öğrenci koçluğu", PACKAGES[0]], ["Öğrenci koçluğu", PACKAGES[1]],
    ["Davranış eğitimi", BEHAVIOR_PACKAGES[0]], ["Davranış eğitimi", BEHAVIOR_PACKAGES[1]],
  ] as const;
  return (
    <>
      {/* GİRİŞ */}
      <section className="overflow-hidden bg-ink text-paper">
        <div className="wrap grid items-center gap-x-12 gap-y-8 py-14 md:grid-cols-[1.15fr_0.85fr] md:py-16">
          <div className="flex flex-col gap-4">
            <h1 className="text-paper"><Star className="mr-2" />Öğrenci koçluğu ve danışmanlığı</h1>
            <p className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-paper md:text-6xl"><Star className="mr-2" />Ebeveynler için çocuklarında davranış kontrolü ve değiştirme teknikleri eğitimi</p>
            <p className="lead mt-2 text-paper/80">{SITE.name}&apos;de öğrencilere ve ebeveynlere iki ayrı programla destek oluyoruz.</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href="/iletisim" className="btn-primary">Ücretsiz ön görüşme al</Link>
              <a href="#tanitim" className="btn border-2 border-paper/40 text-paper">Tanıtım videosu</a>
            </div>
          </div>
          <div className="order-first max-w-md md:order-none md:max-w-none"><HeroArt /></div>
          <div className="grid gap-5 md:col-span-2 md:grid-cols-2">
            <article className="flex flex-col gap-4 rounded-[1.75rem] border border-paper/15 bg-paper/5 p-7">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-paper/10"><Target size={30} ring="#fff" /></span>
              <h2 className="text-paper md:text-3xl">Öğrenci koçluğu</h2>
              <p className="text-paper/85">Hedefler; öğrenci, aile ve koçun birlikte yürüttüğü görüşmeler sonucunda, öğrencinin istekleri ve güçlü yönleri gözetilerek ortak kararla belirlenir. Öğrenci bu hedefe haftalık plan, çalışma teknikleri ve motivasyon desteğiyle adım adım ilerler.</p>
              <p className="text-paper/85">Veli görüşmeleri ve öğrenci-veli ortak görüşmeleriyle aile de sürecin içinde kalır. Amacımız yalnızca iyi bir sınav sonucu değil; öğrencinin kendini tanıması ve sevdiği alana yönelmesi.</p>
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-2"><Link href="/paketler" className="btn-primary">Paketleri gör</Link><Link href="/ogrenci-koclugu" className="font-bold text-paper underline underline-offset-4">Nasıl çalışır?</Link></div>
            </article>
            <article className="flex flex-col gap-4 rounded-[1.75rem] border border-paper/15 bg-paper/5 p-7">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-action text-ink"><Icon name="aile" /></span>
              <h2 className="text-paper md:text-3xl">Davranış eğitimi</h2>
              <p className="text-paper/85">Kalıcı davranış değişiminde temel rol ebeveyndedir; bu nedenle ebeveyne, çocukların olumsuz davranışlarını belirleme, kontrol etme ve değiştirmeyi öğretiyoruz.</p>
              <p className="text-paper/85">Önleme, öğretme ve pekiştirme teknikleriyle değişimi evde başlatırsınız. Günde bir dakikalık kayıtlarla gelişimi haftadan haftaya kendiniz görürsünüz.</p>
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-2"><Link href="/paketler" className="btn-primary">Paketleri gör</Link><Link href="/davranis-egitimi" className="font-bold text-paper underline underline-offset-4">Nasıl çalışır?</Link></div>
            </article>
          </div>
        </div>
      </section>

      {/* TANITIM VİDEOSU */}
      <section id="tanitim" className="scroll-mt-24 bg-ink pb-10 text-paper">
        <div className="wrap">
          {introVideo ? (
            <VideoPlayer url={introVideo} title={`${SITE.name} tanıtım videosu`} className="aspect-video rounded-[2rem]" />
          ) : (
            <div className="flex flex-wrap items-center gap-5 border-t border-paper/15 pt-6">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-paper/10 text-xl text-accent" aria-hidden="true">▶</span>
              <p className="text-paper/80"><b className="font-display text-paper">Tanıtım videosu çok yakında.</b> {SITE.name}&apos;in nasıl çalıştığını 2 dakikada anlatan videomuz hazırlanıyor.</p>
            </div>
          )}
        </div>
      </section>

      {/* GÜVEN ŞERİDİ */}
      <section className="border-b border-line bg-paper">
        <div className="wrap grid grid-cols-2 md:grid-cols-4">
          {[["32 yıl", "öğretmenlik deneyimi"], ["Aktif", "öğrenci koçluğu pratiği"], ["0 TL", "30 dakikalık ön görüşme"], ["Online", "ya da İstanbul'da yüz yüze"]].map(([b, s], i) => (
            <div key={b} className={`flex flex-col gap-1 border-line px-5 py-7 ${i % 2 === 0 ? "border-r" : "md:border-r"} ${i < 2 ? "border-b md:border-b-0" : ""} last:border-r-0`}>
              <b className="font-display text-3xl font-extrabold">{b}</b><span className="text-[15px] text-muted">{s}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SÜREÇ */}
      <section className="wrap py-20">
        <div className="mb-10 flex flex-col gap-3 md:max-w-2xl">
          <h2>{SITE.name}&apos;de süreç nasıl işler?</h2>
          <p className="lead">İster öğrenci koçluğu ister davranış eğitimi olsun, her süreç aynı özenle, üç adımda ilerler.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {STEPS3.map(([t, d], i) => (
            <div key={t} className="card bg-paper p-7">
              <span className="font-display text-6xl font-extrabold text-accent">{i + 1}</span>
              <h3 className="mt-3">{t}</h3><p className="mt-2 text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* DESTEK ALANLARI */}
      <section className="border-y border-line bg-paper py-20">
        <div className="wrap">
          <h2 className="mb-10">Hangi konularda destek veriyoruz?</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-4 rounded-[1.75rem] bg-ink p-8 text-paper">
              <h3 className="text-paper">Öğrenci koçluğu</h3>
              <p className="text-paper/80">Akademik başarıyı; öğrencinin kendini tanıması, düşünme biçimi ve aile iletişimiyle birlikte ele alıyoruz.</p>
              <div className="flex flex-wrap gap-2">{COACHING_AREAS.map((a) => <span key={a.t} className="rounded-full border border-paper/20 bg-paper/10 px-3.5 py-2 text-sm font-semibold">{a.t}</span>)}</div>
              <Link href="/ogrenci-koclugu" className="btn-primary mt-auto self-start">Öğrenci koçluğunu incele</Link>
            </div>
            <div className="flex flex-col gap-4 rounded-[1.75rem] border border-line bg-bg p-8">
              <h3>Ebeveyn davranış eğitimi</h3>
              <p className="text-muted">Ebeveynlerin en sık başvurduğu konularda, evde uygulanabilir davranış yönetimi yöntemleri kazandırıyoruz.</p>
              <div className="flex flex-wrap gap-2">{BEHAVIORS.map((b) => <Link key={b.key} href={`/davranis-egitimi#${b.key}`} className="rounded-full border border-line bg-paper px-3.5 py-2 text-sm font-semibold hover:border-action">{b.title}<span className="ml-1.5 font-medium text-leaf">{b.age}</span></Link>)}</div>
              <Link href="/davranis-egitimi" className="btn-ghost mt-auto self-start">Davranış eğitimini incele</Link>
            </div>
          </div>
        </div>
      </section>

      {/* İLKELER */}
      <section className="wrap py-20">
        <div className="mb-10 flex flex-col gap-3 md:max-w-2xl">
          <h2>Bizi farklı kılan dört ilke</h2>
          <p className="lead">{SITE.name}, koçluğu ailenin dışında yürüyen bir ders takibi olarak görmez. Çocuk, veli ve koç aynı hedefe birlikte bakar.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(([t, d]) => (
            <div key={t} className="rounded-b-3xl border-t-4 border-accent bg-paper p-6"><h3 className="text-xl">{t}</h3><p className="mt-2 text-[15px] text-muted">{d}</p></div>
          ))}
        </div>
      </section>

      {/* PAKET ÖZETİ */}
      <section className="bg-ink py-20 text-paper">
        <div className="wrap">
          <h2 className="text-paper">Şeffaf paketler, net fiyatlar</h2>
          <p className="lead mt-3 text-paper/80">Tüm süreçler ücretsiz ön görüşmeyle başlar. Paket içerikleri ve ücretler baştan bellidir.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summary.map(([g, p]) => (
              <div key={p.key} className="flex flex-col gap-1.5 rounded-3xl border border-paper/15 bg-paper/5 p-6">
                <small className="font-semibold text-accent">{g}</small>
                <h3 className="text-lg text-paper">{p.title}</h3>
                <b className="mt-1 font-display text-3xl font-extrabold tabular-nums">{tl(p.price)}</b>
                <span className="text-sm text-paper/70">{p.items.slice(0, 3).join(", ")}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/paketler" className="btn-primary">Paketlerin ayrıntıları</Link><Link href="/iletisim" className="btn border-2 border-paper/40 text-paper">Ücretsiz ön görüşme al</Link></div>
        </div>
      </section>

      {/* BLOG */}
      {posts.length > 0 && (
        <section className="border-b border-line bg-paper py-20">
          <div className="wrap">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4"><h2>Blogdan son yazılar</h2><Link href="/blog" className="btn-ghost">Tüm yazılar</Link></div>
            <div className="grid gap-6 md:grid-cols-3">
              {posts.map((p: any) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="group flex flex-col gap-3">
                  <Photo id={p.cover || "aile"} className="aspect-[3/2] rounded-[1.75rem]" sizes="(max-width: 768px) 100vw, 33vw" />
                  <span className="text-sm font-bold text-accent">{p.category} · {p.read_min} dk</span>
                  <h3 className="group-hover:underline">{p.title}</h3>
                  <p className="text-muted">{p.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SSS */}
      <section className="wrap py-20">
        <h2 className="mb-8">Sık sorulan sorular</h2>
        <div className="grid max-w-3xl gap-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-2xl border border-line bg-paper px-6">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-semibold">
                {q}<span className="text-2xl text-accent group-open:rotate-45 transition" aria-hidden="true">+</span>
              </summary>
              <p className="pb-5 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* DENEYİMLER */}
      <section className="wrap pb-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2>Bizimle çalışan aileler ve öğrenciler anlatıyor</h2>
          {stories.length > 0 && <Link href="/deneyimler" className="btn-ghost">Tümünü gör</Link>}
        </div>
        {stories.length > 0 && <div className="mb-8"><StoryGrid stories={stories} /></div>}
        <ShareCta />
      </section>

      {/* KAPANIŞ */}
      <section className="wrap">
        <div className="relative flex flex-col items-start gap-6 overflow-hidden rounded-[2rem] bg-ink p-8 text-paper md:flex-row md:items-center md:justify-between md:p-12">
          <Target size={320} ring="#ffffff14" dot="#ffffff14" className="pointer-events-none absolute -bottom-28 -right-20" />
          <div className="relative flex flex-col gap-3">
            <h2 className="text-paper">İlk adımı birlikte atalım</h2>
            <p className="max-w-xl text-lg text-paper/80">Takvimden size uygun bir gün ve saat seçin; 30 dakikalık ücretsiz ön görüşmede ihtiyacınızı dinleyelim.</p>
          </div>
          <div className="relative flex flex-wrap gap-3">
            <Link href="/iletisim" className="btn-primary">Randevu takvimini aç</Link>
            <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener" className="btn border-2 border-paper/40 text-paper">WhatsApp</a>
          </div>
        </div>
      </section>
    </>
  );
}
