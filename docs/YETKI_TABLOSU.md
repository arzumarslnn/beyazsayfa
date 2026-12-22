# Yetki tablosu

Bu tablo, `supabase/migrations/20261222170000_platform_v2.sql` ve `20261222180000_mfa_denetim.sql` dosyalarındaki satır düzeyi kuralların (RLS) ve veritabanı fonksiyonlarının sade özetidir. Bir kural değişirse bu tablo da güncellenmeli ve `npm run test:db` yeniden çalıştırılmalıdır.

**Kısaltmalar**

| Kısaltma | Anlamı |
|---|---|
| Ö | öğrencinin kendisi |
| V | velinin kendisi: aktif ve doğrulanmış bağlantı; öğrenci reşitse öğrencinin izni de gerekir |
| K | atanmış koç: koç rolü, aktif atama ve iki adımlı doğrulama |
| Y | yönetici: yönetici rolü ve iki adımlı doğrulama |
| Z | ziyaretçi |
| S | yalnızca sunucu anahtarı |
| — | hiç kimse |

| Veri | Oluştur | Gör | Düzenle | Paylaş | Sil |
|---|---|---|---|---|---|
| Profil (ad, telefon, sınıf) | kayıt formu (rol yalnızca öğrenci/veli) | kendisi, V, K, Y (doğum tarihi hariç) | kendisi (ad, telefon, sınıf, bildirim); rol ve veli alanı düzenlenemez | — | — |
| Ek roller (koç, yönetici) | Y (ilk yönetici: S) | kendisi, Y | — | — | Y (kendi yöneticiliğini kaldıramaz) |
| Veli bağlantısı | Y (veliyi doğruladıktan sonra davet) | Ö, V, Y | Ö: reşitse izin ver/geri al | — | Y: kaldır (erişim hemen kapanır) |
| Veli daveti | Y | Y (yalnızca özet; bağlantının kendisi saklanmaz) | — | — | Y: kaldır |
| Koç ataması | Y | K (kendi), Y | — | — | Y: bitir (erişim hemen kapanır) |
| Paket ve fiyat | Y (yeni sürüm) | Z ve herkes (yalnızca yayındakiler), Y (tümü) | Y yalnızca yeni sürüm açabilir; eski sürüm değişmez | — | — |
| Sipariş | V (öğrencisi için), reşit Ö (kendisi için); fiyat veritabanından | alan kişi, Y | yalnızca S (ödeme doğrulama) | — | — |
| Seans hakkı ve hareketleri | yalnızca doğrulanmış ödeme (S) | Ö, V, K, Y | yalnızca seans planlama/iptal fonksiyonları | — | — |
| Seans | K | Ö, V (takvim izni varsa), K, Y | K: tamamla, katılmadı, iptal | — | — |
| Görüşme bağlantısı | K | Ö, K | — | — | — |
| Görev | K | Ö, K | K: başlık, ayrıntı, tarih; Ö: tamamlandı işareti | — | — |
| Öğrenciye geri bildirim | K (taslak) | taslak: K; paylaşılmış: Ö, K | K: yalnızca taslakken | K | K: yalnızca taslakken |
| Veliye ilerleme özeti | K (taslak) | taslak: K; paylaşılmış: V, K | K: yalnızca taslakken | K | K: yalnızca taslakken |
| İşlem kaydı | sistem | Y | — | — | — |
| Doğum tarihi | Y | yalnızca Y (fonksiyonla) | Y | — | — |
| Ödeme ortamı ve satış anahtarı | — | giriş yapan herkes | ortam: S; satış aç/kapat: Y | — | — |
| Yasal metin sürümü ve onay kaydı | alan kişi (sipariş sırasında) | kendisi, Y | — | — | — |
| İade talebi | alan kişi (ödenmiş siparişi için) | alan kişi (yönetici notu hariç), Y | Y: sonuçlandır (kalan hakları kapatır) | — | — |
| Kişisel veri talebi | kendisi | kendisi, Y | Y: kapat | — | — |
| Ödeme sayfası denemeleri, davet denemeleri | sistem | yalnızca S | — | — | — |
| Paylaşılmış notu geri çekme | — | — | yazan K ya da Y | — | — |
| Eski tablolar: görüşme sayacı, eski koç notları | Y (eski panel) | Y, K, Ö (kendi), V (doğrulanmış bağ) | Y | — | Y |

**Bilinçli kapalı tutulanlar**

- Yönetici, koçun paylaşılmamış taslaklarını (yeni `notes` tablosu) göremez. İstisna: eski panelin `koc_notlari` tablosu. Bu tabloya notları eski panelden yönetici yazdığı için yönetici görür; bu tablo yeni sisteme geçişte emekliye ayrılacak.
- Giriş yapmamış ziyaretçinin kişisel tablolarda hiçbir yetkisi yoktur. TRUNCATE yetkisi uygulama rollerinden kaldırıldı.
- Veli, öğrenciye yazılan geri bildirimi ve görevleri göremez. Öğrenci de veliye yazılan özeti göremez.
- İndirme ya da dışa aktarma özelliği yoktur.
- Reşit öğrencinin bilgileri, öğrenci izin vermedikçe veliye kapalıdır.
- Doğum tarihi bilinmeyen öğrenci reşit sayılmaz ve kendi adına satın alamaz.
- E-posta adresi eşleşmesi veli bağlantısı için yeterli değildir. Eski "otomatik bağlama" kapatıldı.
