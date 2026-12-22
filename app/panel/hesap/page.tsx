import PanelTitle from "@/components/PanelTitle";
import ActionForm from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/Fields";
import { updateProfile, signOutEverywhere } from "@/app/actions";
import { submitDataRequest } from "@/app/platform-actions";
import { getMe } from "@/lib/supabase/server";

export default async function Page() {
  const me = (await getMe())!;
  return (
    <>
      <PanelTitle title="Hesabım" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card md:p-8">
          <h2 className="mb-4 text-2xl">Bilgilerim</h2>
          <ActionForm action={updateProfile} submit="Kaydet">
            <Input name="full_name" label="Ad soyad" defaultValue={me.full_name} required />
            <Input name="email_ro" label="E-posta" defaultValue={me.email} disabled />
            <Input name="phone" label="Telefon (WhatsApp)" type="tel" defaultValue={me.phone} />
            {me.role === "ogrenci" && <Input name="grade" label="Sınıf" defaultValue={me.grade} />}
            {me.role === "veli" && <Select name="notify" label="Çocuğumun paylaştığı sonuçlar bana nasıl ulaşsın?" defaultValue={me.notify}
              options={[["ikisi", "E-posta ve WhatsApp"], ["eposta", "Yalnızca e-posta"], ["whatsapp", "Yalnızca WhatsApp"]]} />}
          </ActionForm>
        </div>
        <div className="card md:p-8">
          <h2 className="text-2xl">{me.role === "ogrenci" ? "Veli bağlantısı" : "Çocuğumla bağlantı"}</h2>
          <p className="mt-3 text-muted">
            {me.role === "ogrenci"
              ? "Velin, ön görüşmede kimliği doğrulandıktan sonra sana özel tek kullanımlık bir davetle bağlanır. E-posta yazarak bağlantı kurulamaz."
              : "Ön görüşmede bilgileriniz doğrulandıktan sonra size tek kullanımlık bir davet bağlantısı gönderiyoruz. Bağlı öğrencilerinizi “Çocuğum ve paketler” sayfasında görürsünüz."}
          </p>
        </div>
        <div className="card md:p-8">
          <h2 className="text-2xl">Kişisel verilerimle ilgili talep</h2>
          <p className="my-3 text-muted">KVKK kapsamındaki haklarınız için talep oluşturabilirsiniz. Talebinize e-posta ile yanıt verilir.</p>
          <ActionForm action={submitDataRequest} submit="Talep gönder" resetOnOk>
            <Select name="kind" label="Talep türü" required options={[["erisim", "Verilerimi görmek istiyorum"], ["duzeltme", "Verilerimi düzeltmek istiyorum"], ["silme", "Verilerimin silinmesini istiyorum"], ["itiraz", "Bir işlemeye itiraz ediyorum"]]} />
            <Textarea name="note" label="Açıklama (isteğe bağlı)" rows={3} hint="Sağlık bilgisi yazmayın." />
          </ActionForm>
        </div>
        <div className="card md:p-8">
          <h2 className="text-2xl">Oturumlar</h2>
          <p className="my-3 text-muted">Ortak bir bilgisayarda giriş yaptıysanız ya da telefonunuzu kaybettiyseniz bütün cihazlardaki oturumları kapatın.</p>
          <form action={signOutEverywhere}><button className="btn-ghost">Tüm cihazlardan çıkış yap</button></form>
        </div>
      </div>
    </>
  );
}
