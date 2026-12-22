import PanelTitle from "@/components/PanelTitle";
import Mfa from "@/components/platform/Mfa";
import { signOutEverywhere } from "@/app/actions";

export const metadata = { title: "Güvenlik" };
export default async function Guvenlik({ searchParams }: { searchParams: Promise<{ sonra?: string }> }) {
  const { sonra } = await searchParams;
  return (
    <>
      <PanelTitle title="İki adımlı doğrulama" lead="Koç ve yönetici hesapları öğrenci bilgilerine eriştiği için girişte şifreye ek olarak telefonunuzdaki 6 haneli kod istenir." />
      <Mfa next={sonra} />
      <form action={signOutEverywhere} className="mt-10 rounded-3xl border border-line p-5">
        <p className="font-semibold">Telefonunuzu kaybettiyseniz ya da ortak bir bilgisayarda giriş yaptıysanız bütün cihazlardaki oturumları kapatın.</p>
        <button className="btn-ghost mt-3">Tüm cihazlardan çıkış yap</button>
      </form>
    </>
  );
}
