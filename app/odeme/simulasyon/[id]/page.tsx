import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { simulationAllowed } from "@/lib/payments";
import { kurusToTl } from "@/lib/platform";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ödeme simülasyonu", robots: { index: false } };

// Yalnızca yerel/test ortamı. Canlı yayında bu sayfa 404 döner.
export default async function Simulasyon({ params }: { params: Promise<{ id: string }> }) {
  if (!simulationAllowed()) notFound();
  const { id } = await params;
  const supabase = await createClient();
  const { data: o } = await supabase.from("orders").select("id,product_title,amount_kurus,status").eq("id", id).maybeSingle();
  if (!o) notFound();
  return (
    <section className="wrap max-w-xl py-16">
      <p className="rounded-2xl bg-butter px-4 py-3 font-bold">SİMÜLASYON · Gerçek ödeme değildir</p>
      <h1 className="mt-6 text-3xl">{o.product_title}</h1>
      <p className="mt-2 text-2xl font-extrabold tabular-nums">{kurusToTl(o.amount_kurus)}</p>
      {o.status !== "bekliyor" ? <p className="mt-6 font-semibold">Bu sipariş kapandı.</p> : (
        <form action="/api/odeme/simulasyon" method="post" className="mt-8 flex flex-wrap gap-3">
          <input type="hidden" name="order" value={o.id} />
          <button name="sonuc" value="basarili" className="btn-primary">Başarılı ödeme</button>
          <button name="sonuc" value="basarisiz" className="btn-ghost">Başarısız ödeme</button>
        </form>
      )}
    </section>
  );
}
