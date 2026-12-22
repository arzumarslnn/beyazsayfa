import Link from "next/link";
import { Icon, Target } from "@/components/Brand";
import { EXPERTISE, ETHICS, VALUES } from "@/lib/content";
import { SITE } from "@/lib/site";
export const metadata = { title: "Hakkımızda" };

export default function Page() {
  return (
    <>
      <section className="bg-ink text-paper">
        <div className="wrap grid items-center gap-10 py-16 md:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col gap-5">
            <h1 className="text-paper">Hakkımızda</h1>
            <p className="lead text-paper/80">{SITE.name}; 32 yıllık öğretmenlik deneyimini, öğrenci koçluğu ve davranış eğitimi alanındaki uzmanlıkla birleştiren bir koçluk ve danışmanlık merkezidir. Öğrencileri akademik hedeflerine ulaşma sürecinde, ebeveynleri ise çocuklarının davranışlarını etkili biçimde yönetme konusunda destekliyoruz. Çocuk, veli ve koçun aynı hedef doğrultusunda birlikte çalıştığı bütüncül bir yaklaşımı benimsiyoruz.</p>
            <div className="flex flex-wrap gap-3"><Link href="/iletisim" className="btn-primary">Ücretsiz ön görüşme al</Link><Link href="/paketler" className="btn border-2 border-paper/40 text-paper">Paketler</Link></div>
          </div>
          <div className="order-first flex items-center font-display text-6xl font-bold tracking-tight md:order-none md:justify-center md:text-8xl" aria-hidden="true">
            <Target size={88} ring="#fff" className="mr-4 h-[0.8em] w-[0.8em]" />Değer<span className="text-accent">İz</span>
          </div>
        </div>
      </section>

      <section className="wrap py-20">
        <h2>Deneyim ve uzmanlığımız</h2>
        <p className="lead mt-3">Sınıfta geçen uzun yıllar, öğrencileri ve aileleri yakından tanımamızı sağladı. Bu birikimi, öğrenci koçluğu eğitimi ve güncel yöntemlerle birleştirerek her öğrenciye ve her aileye özel bir süreç yürütüyoruz.</p>
        <div className="mt-10 grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="flex flex-col justify-between gap-6 rounded-[2rem] bg-action p-9 text-action-ink">
            <div><b className="block font-display text-[7rem] font-extrabold leading-[.9] tracking-tighter md:text-[9rem]">32</b><span className="mt-2 block font-display text-2xl font-semibold">yıllık öğretmenlik deneyimi</span></div>
            <p>Farklı yaş ve sınıf düzeylerinden öğrencilerle ve aileleriyle geçen bu yıllar, koçluk yaklaşımımızın temelini oluşturur.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {EXPERTISE.map((x) => (
              <div key={x.t} className="flex flex-col gap-3 rounded-3xl border border-line bg-paper p-6">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-paper"><Icon name={x.icon} className="h-6 w-6" /></span>
                <h3 className="text-lg">{x.t}</h3><p className="text-[15px] text-muted">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-paper py-20">
        <div className="wrap">
          <h2>İsmimizin hikâyesi</h2>
          <p className="lead mt-3">{SITE.name}, &quot;değer&quot; ve &quot;iz&quot; kelimelerinin birleşiminden oluşur. Yaptığımız işi bu iki kelime özetler.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="grid grid-cols-[72px_1fr] gap-5 rounded-3xl bg-blush p-7">
              <span className="grid h-[72px] w-[72px] place-items-center rounded-2xl bg-action font-display text-4xl font-bold text-action-ink">D</span>
              <div><h3>Her çocuk değerlidir</h3><p className="mt-2 text-muted">Her öğrencinin kendine özgü yetenekleri, ilgileri ve güçlü yönleri vardır. Çalışmalarımıza notlardan önce çocuğun kendisini görerek ve ona değer vererek başlarız.</p></div>
            </div>
            <div className="grid grid-cols-[72px_1fr] gap-5 rounded-3xl bg-ink p-7 text-paper">
              <span className="grid h-[72px] w-[72px] place-items-center rounded-2xl bg-paper/10"><Target size={40} ring="#fff" /></span>
              <div><h3 className="text-paper">Kendi izini bırakmak</h3><p className="mt-2 text-paper/80">Amacımız öğrencinin başkasının izinden gitmesi değil; doğru hedefe odaklanarak kendi izini bırakması. Logomuzdaki hedef simgesi, öğrenci, aile ve koçun ortak kararıyla belirlenen bu hedefi temsil eder.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap py-20">
        <h2>Misyonumuz ve vizyonumuz</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-line bg-paper p-8"><small className="font-bold text-leaf">Misyonumuz</small><p className="mt-2 font-display text-xl font-medium leading-relaxed">Öğrencilerin kendilerini tanıyarak gerçekçi hedefler koymalarına ve bu hedeflere planlı adımlarla ulaşmalarına; ebeveynlerin de çocuklarının davranışlarını anlayıp evde etkili biçimde yönetmelerine destek olmak.</p></div>
          <div className="rounded-3xl border border-line bg-paper p-8"><small className="font-bold text-leaf">Vizyonumuz</small><p className="mt-2 font-display text-xl font-medium leading-relaxed">Akademik başarının, sağlıklı aile iletişimi ve çocuğun iyi olma hâliyle birlikte ele alındığı; ailelerin güvenle başvurduğu, örnek gösterilen bir koçluk ve danışmanlık merkezi olmak.</p></div>
        </div>
      </section>

      <section className="border-y border-line bg-paper py-20">
        <div className="wrap">
          <h2>Bizi farklı kılan dört ilke</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(([t, d]) => <div key={t} className="rounded-b-3xl border-t-4 border-accent bg-bg p-6"><h3 className="text-xl">{t}</h3><p className="mt-2 text-[15px] text-muted">{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="wrap py-20">
        <h2>Çalışma ilkelerimiz</h2>
        <p className="lead mt-3">Güven, bu işin temelidir. Ailelere ve öğrencilere verdiğimiz sözler:</p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ETHICS.map((x) => (
            <div key={x.t} className="flex flex-col gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-paper"><Icon name={x.icon} className="h-6 w-6" /></span>
              <h3 className="text-lg">{x.t}</h3><p className="text-[15px] text-muted">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-paper py-20">
        <div className="wrap">
          <h2>Kimlerle çalışıyoruz?</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-3xl border border-line bg-bg p-7"><span className="font-display text-3xl font-bold text-leaf">Öğrenciler ve aileleri</span><p className="text-muted">Ortaokul ve lise öğrencileri ile velileri. Hedef belirleme, planlı çalışma, motivasyon, sınav hazırlığı ve aile içi iletişim konularında birlikte çalışıyoruz.</p><Link href="/ogrenci-koclugu" className="btn-ghost mt-auto self-start">Öğrenci koçluğu</Link></div>
            <div className="flex flex-col gap-3 rounded-3xl border border-line bg-bg p-7"><span className="font-display text-3xl font-bold text-leaf">2–18 yaş ebeveynleri</span><p className="text-muted">Öfke nöbeti, söz dinlememe, ekran süresi, uyku ve ödev gibi konularda çocuğunun davranışlarını evde yönetmek isteyen anne ve babalar.</p><Link href="/davranis-egitimi" className="btn-ghost mt-auto self-start">Davranış eğitimi</Link></div>
          </div>
          <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-[2rem] bg-blush p-8 md:flex-row md:items-center">
            <div><h3 className="text-2xl">Tanışalım</h3><p className="mt-2 text-muted">İstanbul&apos;da yüz yüze ya da online. 30 dakikalık ücretsiz ön görüşmede sizi dinlemek için buradayız.</p></div>
            <Link href="/iletisim" className="btn-primary">Randevu al</Link>
          </div>
        </div>
      </section>
    </>
  );
}
