import { notFound } from "next/navigation";
import Prose from "@/components/Prose";
import { SITE } from "@/lib/site";

// UYARI: Bu metinler TASLAKTIR. Yayına almadan önce hukukçu incelemesi gerekir; [köşeli parantez] alanları işletme bilgileriyle doldurulmalıdır.
const DOCS: Record<string, { title: string; body: string }> = {
  kvkk: { title: "KVKK Aydınlatma Metni", body: `Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu sıfatıyla [Veri sorumlusunun adı/unvanı, adresi] (“${SITE.name}”) tarafından hazırlanmıştır.

## İşlenen kişisel veriler
- Kimlik ve iletişim: ad, soyad, e-posta, telefon
- Üyelik: hesap türü (öğrenci, veli), sınıf, doğum tarihi (18 yaş kontrolü için)
- Veli–öğrenci ilişkisi: bağlantı durumu ve doğrulama notu
- Hizmet: seans tarih ve saatleri, katılım, koçun verdiği görevler, koçun paylaştığı geri bildirim ve ilerleme özetleri, test ve deneme sonuçları, davranış programı kayıtları (yalnızca seçim ve sayım)
- İşlem: sipariş, ödeme sonucu, seans hakları; fatura için ödeme kuruluşuna iletilen ad, soyad, T.C. kimlik no ve adres
- Güvenlik: işlem kayıtları (kim, ne zaman, hangi işlem); not içerikleri bu kayda yazılmaz

Kart numarası ve güvenlik kodu ${SITE.name} sunucularına ulaşmaz; ödeme kuruluşunun sayfasında girilir. Sağlık, tanı, ilaç, terapi veya psikolojik değerlendirme bilgisi toplanmaz.

## İşleme amaçları ve hukuki sebepler
[Her amaç için KVKK m.5/6 kapsamındaki hukuki sebep hukukçu tarafından belirlenecek: sözleşmenin kurulması ve ifası, hukuki yükümlülük, meşru menfaat, açık rıza.]

## Çocukların verileri
18 yaşından küçük öğrencilerin hizmet sözleşmesi veli tarafından yapılır. Veli, ancak ${SITE.name} tarafından doğrulandıktan sonra çocuğunun hesabına bağlanır. 18 yaşını doldurmuş öğrencinin bilgileri, öğrencinin açık izni olmadan veliyle paylaşılmaz.

## Kimler görebilir
Öğrenci: kendi seansları, görevleri ve kendisine yazılan geri bildirimler. Veli: seans takvimi, kalan haklar ve koçun veliye yazdığı özetler. Koç: yalnızca kendisine atanmış öğrenciler. Yönetici: hesap, atama ve ödeme kayıtları; koçun paylaşılmamış taslak notlarını göremez.

## Aktarım
Veriler; barındırma ve veritabanı (Supabase, [bölge]), site yayını (Vercel), e-posta gönderimi ([sağlayıcı]) ve ödeme (iyzico) hizmet sağlayıcılarına, yalnızca hizmetin gerektirdiği ölçüde aktarılır. [Yurt dışına aktarım için KVKK m.9 kapsamındaki mekanizma hukukçu tarafından belirlenecek.] Öğrenci bilgileri yapay zekâ hizmetlerine gönderilmez.

## Saklama süresi
[Hesap kapandıktan sonra hangi verinin ne kadar saklanacağı belirlenecek; fatura ve ödeme kayıtları ilgili mevzuattaki süre boyunca saklanır.]

## Haklarınız
KVKK'nın 11. maddesi kapsamındaki taleplerinizi ${SITE.email} adresine iletebilirsiniz.` },
  gizlilik: { title: "Gizlilik ve Çerez Politikası", body: `${SITE.name}, yalnızca oturumunuzun açık kalması için zorunlu çerezleri kullanır. Reklam ya da izleme amaçlı çerez ve analiz aracı kullanılmaz.

## Sitedeki içerikler
Sitedeki yazı, eğitim ve görseller ${SITE.name}'e aittir; izinsiz kopyalanamaz ve çoğaltılamaz.

## İletişim
Gizlilikle ilgili sorularınız için: ${SITE.email}` },
  "on-bilgilendirme": { title: "Ön Bilgilendirme Formu", body: `## Satıcı
[Unvan / ad soyad], [adres], [vergi dairesi ve no], [MERSİS no varsa], ${SITE.email}, [telefon]

## Hizmetin temel nitelikleri
Satın alınan paket, ödeme sayfasında adı yazılı öğrenci için, belirtilen sayıda çevrim içi koçluk seansı hakkı tanımlar. Haklar satın alma tarihinden itibaren paket sayfasında yazılı gün sayısı boyunca geçerlidir. Seans tarihleri koç ile birlikte belirlenir.

## Toplam fiyat
Paket sayfasında ve ödeme sayfasında gösterilen tutardır; [KDV dahil/hariç bilgisi]. Ek ücret alınmaz.

## Ödeme
Ödeme, iyzico ödeme sayfasında kredi veya banka kartıyla tek çekim olarak yapılır.

## İptal, erteleme ve iade
Seansa [24] saatten fazla kala yapılan iptalde seans hakkı geri döner; daha geç iptalde veya seansa katılınmadığında hak kullanılmış sayılır. [Kullanılmayan haklar için para iadesi koşulları belirlenecek.]

## Cayma hakkı
[Hizmet sözleşmelerinde cayma hakkı ve istisnaları hukukçu tarafından yazılacak.]

## Şikâyet ve itiraz
Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri.` },
  "mesafeli-satis": { title: "Mesafeli Satış Sözleşmesi", body: `## 1. Taraflar
**Satıcı:** [Unvan / ad soyad], [adres], [vergi dairesi ve no], ${SITE.email}
**Alıcı:** Siparişi veren üye. Öğrenci 18 yaşından küçükse alıcı, doğrulanmış velidir.

## 2. Konu
Alıcının ${SITE.name} sitesi üzerinden, adı belirtilen öğrenci için satın aldığı çevrim içi koçluk seansı paketinin satışı ve ifası.

## 3. Hizmetin ifası
Ödeme, ödeme kuruluşu tarafından doğrulandıktan sonra öğrencinin hesabına seans hakları tanımlanır. Seanslar çevrim içi görüntülü görüşmeyle yapılır; tarihler koç ile birlikte belirlenir.

## 4. Süre
Haklar, satın alma tarihinden itibaren paket bilgisinde yazılı gün sayısı boyunca kullanılabilir. [Süresi dolan kullanılmamış hakların durumu belirlenecek.]

## 5. İptal ve erteleme
Seansa [24] saatten fazla kala yapılan iptalde hak geri döner; daha geç iptal veya katılmama durumunda hak kullanılmış sayılır.

## 6. Cayma hakkı
[Hukukçu tarafından yazılacak.]

## 7. Uyuşmazlık
Uyuşmazlıklarda Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri yetkilidir.` },
  iade: { title: "İptal ve İade Koşulları", body: `## Seans iptali
Seansa [24] saatten fazla kala iptal ederseniz seans hakkınız geri döner ve yeni bir tarih planlanır. Daha geç yapılan iptallerde veya seansa katılınmadığında hak kullanılmış sayılır.

## Para iadesi
[Kullanılmamış seans hakları için iade koşulları işletme tarafından belirlenecek.] İadeler ${SITE.email} adresine yazılarak talep edilir ve ödeme kuruluşu üzerinden yapılır.

## İade süresi
Onaylanan iadelerin karta yansıma süresi bankaya göre değişir.` },
};
export function generateStaticParams() { return Object.keys(DOCS).map((doc) => ({ doc })); }
export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) { return { title: DOCS[(await params).doc]?.title }; }

export default async function Page({ params }: { params: Promise<{ doc: string }> }) {
  const d = DOCS[(await params).doc];
  if (!d) notFound();
  return (
    <article className="wrap max-w-3xl py-14">
      <p className="mb-6 rounded-2xl bg-butter px-4 py-3 font-semibold">Taslak metin: hukuki inceleme tamamlanmadan yayına alınmamalıdır.</p>
      <h1 className="text-4xl md:text-5xl">{d.title}</h1>
      <Prose text={d.body} className="mt-8 text-lg" />
    </article>
  );
}
