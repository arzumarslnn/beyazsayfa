import Link from "next/link";
import PackageCard from "@/components/PackageCard";
import { PACKAGES, BEHAVIOR_PACKAGES, TEST_PRODUCT } from "@/lib/catalog";
import { getMe } from "@/lib/supabase/server";
import { SITE, tl } from "@/lib/site";
export const metadata = { title: "Paketler ve Fiyatlar" };

export default async function Page() {
  const me = await getMe().catch(() => null);
  return (
    <>
      <section className="bg-paper">
        <div className="wrap flex flex-col gap-4 py-14 md:py-20">
          <h1>Paketler ve fiyatlar</h1>
          <p className="lead">Her süreç, 30 dakikalık ücretsiz ön görüşmeyle başlar. İhtiyacınızı dinledikten sonra size en uygun paketi birlikte seçeriz.</p>
          <div><Link href="/iletisim" className="btn-primary">Ücretsiz ön görüşme al</Link></div>
        </div>
      </section>

      <section className="wrap py-16">
        <h2 className="flex items-center gap-3 text-2xl md:text-3xl"><i className="inline-block h-3 w-3 rounded-full bg-accent" />Öğrenci koçluğu</h2>
        <p className="mt-2 max-w-3xl text-muted">Her ay dört öğrenci görüşmesi, üç veli görüşmesi ve bir öğrenci-veli ortak görüşmesi. Hedefler öğrenci, aile ve koçun ortak görüşmeleriyle belirlenir.</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">{PACKAGES.map((p) => <PackageCard key={p.key} p={p} loggedIn={!!me} />)}</div>
        <div className="mt-6 grid items-center gap-5 rounded-[2rem] bg-blush p-6 md:grid-cols-[auto_1fr]">
          <span className="font-display text-5xl font-extrabold text-leaf">8</span>
          <div>
            <h3 className="text-xl">Diğer koçluk paketlerinden farkımız: ayda 8 birebir görüşme</h3>
            <p className="mt-1 text-muted">Birçok koçluk paketi yalnızca öğrenci görüşmelerini kapsar. {SITE.name}&apos;de her ay 4 öğrenci görüşmesine ek olarak 3 veli görüşmesi ve 1 öğrenci-veli ortak görüşmesi yapılır. Böylece aile, sürecin gerçek bir parçası olur.</p>
          </div>
        </div>

        <h2 className="mt-16 flex items-center gap-3 text-2xl md:text-3xl"><i className="inline-block h-3 w-3 rounded-full bg-accent" />Davranış eğitimi</h2>
        <p className="mt-2 max-w-3xl text-muted">Ebeveyne yönelik görüşmeler. Ön görüşmede davranışı birlikte tanımlar, size uygun yoğunluğu seçeriz. Davranış Programı veli üyelerimize ücretsizdir.</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">{BEHAVIOR_PACKAGES.map((p) => <PackageCard key={p.key} p={p} loggedIn={!!me} />)}</div>

        <div className="mt-16 flex flex-col items-start justify-between gap-5 rounded-[2rem] border border-line bg-paper p-8 md:flex-row md:items-center">
          <div>
            <h3>{TEST_PRODUCT.title}</h3>
            <p className="mt-1 text-muted">Koçluk paketlerine dahildir. Ayrıca satın almak isterseniz: <b className="text-ink">{tl(TEST_PRODUCT.price)}</b></p>
          </div>
          <Link href="/testler" className="btn-ghost">Testleri incele</Link>
        </div>
      </section>
    </>
  );
}
