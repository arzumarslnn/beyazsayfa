// Veritabanı hata kodlarını kullanıcıya gösterilecek sade mesajlara çevirir.
// Teknik ayrıntı kullanıcıya gösterilmez.
const MSG: Record<string, string> = {
  yetki_yok: "Bu işlem için yetkiniz yok.",
  davet_gecersiz: "Bu davet bağlantısı geçersiz, süresi dolmuş ya da daha önce kullanılmış. Lütfen bizden yeni bir davet isteyin.",
  hak_yok: "Bu öğrencinin geçerli seans hakkı kalmadı.",
  saat_dolu: "Bu saatte koçun ya da öğrencinin başka bir seansı var. Lütfen başka bir saat seçin.",
  gecmis_zaman: "Geçmiş bir saate seans planlanamaz.",
  sure_gecersiz: "Seans süresi 15 ile 180 dakika arasında olmalı.",
  seans_zaten_kapali: "Bu seans zaten tamamlanmış ya da iptal edilmiş.",
  zaten_paylasildi: "Bu not zaten paylaşılmış.",
  paket_bulunamadi: "Paket bulunamadı ya da artık satışta değil.",
  ogrenci_bulunamadi: "Öğrenci hesabı bulunamadı.",
  eposta_gecersiz: "Geçerli bir e-posta adresi yazın.",
  koc_degil: "Seçilen kişinin koç rolü yok.",
  giris_gerekli: "Devam etmek için giriş yapın.",
  cok_fazla_deneme: "Çok fazla deneme yapıldı. Lütfen bir saat sonra tekrar deneyin ya da bizden yeni davet isteyin.",
  talep_zaten_var: "Bu sipariş için açık bir talebiniz zaten var.",
  planli_seans_var: "Önce bu paketteki planlı seansları iptal edin.",
  talep_bulunamadi: "Talep bulunamadı ya da zaten sonuçlandırılmış.",
  seans_baslamadi: "Seans henüz başlamadı; başlangıç saatinden sonra işaretleyebilirsiniz.",
  satis_kapali: "Satışlar şu anda kapalı. Lütfen bizimle iletişime geçin.",
  paylasilmamis: "Bu not paylaşılmamış.",
  tarih_gecersiz: "Geçerli bir doğum tarihi girin.",
  kendi_yoneticiligini_kaldiramaz: "Kendi yöneticilik rolünüzü kaldıramazsınız.",
};
export function friendly(e: { message?: string } | null | undefined, fallback = "İşlem tamamlanamadı. Lütfen sayfayı yenileyip tekrar deneyin.") {
  const m = e?.message ?? "";
  const key = Object.keys(MSG).find((k) => m.includes(k));
  return key ? MSG[key] : fallback;
}
export const kurusToTl = (k: number) =>
  (k / 100).toLocaleString("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: k % 100 ? 2 : 0 });
export const trDateTime = (d: string) =>
  new Date(d).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", weekday: "short", hour: "2-digit", minute: "2-digit" });
export const SESSION_KIND = { ogrenci: "Öğrenci görüşmesi", veli: "Veli görüşmesi", ortak: "Ortak görüşme" } as const;
export const SESSION_STATUS = { planlandi: "Planlandı", tamamlandi: "Tamamlandı", iptal: "İptal", gelmedi: "Katılım olmadı" } as const;
