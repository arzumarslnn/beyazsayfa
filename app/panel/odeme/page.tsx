import Link from "next/link";
import { getMe } from "@/lib/supabase/server";
import { recheckMyOrder } from "@/app/platform-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ödeme sonucu" };

const MSG = {
  tamam: ["Ödemeniz alındı", "Seans haklarınız tanımlandı. Koçunuz seansları planladığında takvimde görünecek.", "bg-sage"],
  basarisiz: ["Ödeme tamamlanamadı", "Kartınızdan çekim yapılmadı ya da işlem bankanız tarafından reddedildi. Dilerseniz tekrar deneyebilirsiniz.", "bg-blush"],
  beklemede: ["Ödeme henüz doğrulanamadı", "Ödemeniz ödeme kuruluşundan teyit edilene kadar hak tanımlanmaz. Kartınızdan çekim yapıldıysa lütfen bizimle iletişime geçin; çift ödeme yapmayın.", "bg-butter"],
  hata: ["Ödeme bilgisi okunamadı", "Bir sorun oluştu. Kartınızdan çekim yapıldıysa lütfen bizimle iletişime geçin.", "bg-blush"],
} as const;

export default async function OdemeSonuc({ searchParams }: { searchParams: Promise<{ durum?: string; siparis?: string }> }) {
  const { durum, siparis } = await searchParams;
  const me = await getMe();
  const [t, d, c] = MSG[(durum as keyof typeof MSG) in MSG ? (durum as keyof typeof MSG) : "hata"];
  return (
    <div role="status" className={`${c} rounded-3xl p-8`}>
      <h1 className="text-3xl">{t}</h1>
      <p className="mt-3 text-lg">{d}</p>
      {durum === "beklemede" && siparis && /^[0-9a-f-]{36}$/i.test(siparis) && (
        <form action={recheckMyOrder.bind(null, siparis)} className="mt-6"><button className="btn-ghost">Ödeme durumunu yeniden kontrol et</button></form>
      )}
      {durum !== "tamam" && <p className="mt-3"><Link className="font-bold underline" href="/iletisim">Bize ulaşın</Link></p>}
      <Link className="btn-primary mt-6 inline-block" href={me?.role === "veli" ? "/panel/ailem" : "/panel/seanslarim"}>Devam et</Link>
    </div>
  );
}
