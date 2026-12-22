# Yayın değerlendirmesi: platform-v2 (22 Aralık 2026, commit 918e303)

**Sonuç: Yayına hazır değil.**
- Kod ve kurallar yerel test veritabanında doğrulandı.
- Ekranlar ve gerçek ödeme sağlayıcısı henüz denenmedi.
- Kritik bir yetki veya ödeme testi doğrulanmadıkça ilgili özellik yayına hazır sayılmaz.

**Aşamalar:**

| Aşama | Durum |
|---|---|
| Yerel demo | Veritabanı ve derleme hazır; giriş yapılan ekranlar denenmedi |
| Sağlayıcının test ortamı (iyzico sandbox) | Bekliyor: iyzico hesabı yok |
| Erişimi kısıtlı önizleme | Bekliyor: ayrı test Supabase projesi için izin gerekiyor |
| Halka açık tanıtım sayfaları | Şu an canlıda (eski sürüm). Yasal metinler taslak; demo açığı kapatılmalı |
| Gerçek üyelik | Hazır değil: e-posta servisi, hukuk ve güvenlik kontrolleri eksik |
| Canlı ödeme | Hazır değil: iyzico başvurusu, sandbox testleri ve satış anahtarının açılması gerekiyor |

## Çalıştığı doğrulandı

Kurgusal kayıtlarla, yerel PostgreSQL 16'da çalıştırıldı. Test ortamı Supabase'in varsayılan yetkilerini ve canlıdaki profil yetkilerini taklit ediyor.

**Ana sonuçlar (ana model):**
- `npm run test:db`: **23/23 geçti**. 01–07 senaryoları, 08'in veritabanı kısmı ve 15 ek kural testi bu pakette.
- Bozma denemesi: kurallar bilerek bozuldu, testler kırıldı. Testler gerçekten hata yakalıyor.

**Bağımsız test agent'ının temiz kopyada çalıştırdıkları (f004c5c):**

| Kontrol | Sonuç |
|---|---|
| Birim testleri | 29/29 geçti; 24 ortam birleşiminde "üretimde simülasyon açılamaz" kontrolü dahil |
| Tür denetimi | Hatasız |
| Derleme | Başarılı |
| Yedek alıp ayrı veritabanına geri yükleme | Geçti: tablo, kural ve fonksiyon sayıları birebir aynı |
| Giriş gerektirmeyen sayfalar (Playwright, mobil + masaüstü) | 18/18 geçti; klavye erişimi, CSP ihlali 0 |
| Üretim ayarıyla simülasyon ödeme adresi | 404 (kapalı) |

Son birleşik sürümün (918e303) yeniden testi sürüyor.

**Bağımsız güvenlik incelemesi (2 tur):**
- Kod tarafında açık **kritik ya da yüksek bulgu kalmadı**.
- Tek kritik madde canlıdaki demo hesaplardı; sahibin onayıyla silindi.

## Yalnızca örnek verilerle denendi

- Ödeme doğrulaması yalnızca **simülasyonla** denendi (veritabanı fonksiyonu doğrudan çağrıldı). iyzico sandbox ile denenmedi.
- Veritabanı, canlı tabloların yeniden kurulmuş bir kopyası üzerinde test edildi. Canlıda ya da gerçek bir Supabase projesinde çalıştırılmadı.
- Zamanlanmış mutabakat işi yalnızca yetki kontrolü açısından denendi; iyzico'ya bağlanarak denenmedi.

## Kontrol edilemedi

- Giriş yapılan ekranlar, iki adımlı doğrulama ekranı, şifre kurtarma, ortak cihazda hesap değiştirme (08, 09'un giriş gerektiren kısmı). Yerelde giriş servisi kurulamadı.
- Canlıda test hesabı kalmadığının kontrolü (10): demo hesaplar silindi (0 kaldı). Yeni sürüm yayına alınınca yeniden kontrol edilecek.
- Canlıdaki `share_item` fonksiyonu ve depoda olmayan eski tabloların kuralları.
- E-posta teslimi, alan adı, HTTPS, izleme, iyzico başvuru şartlarının güncelliği.
- OWASP ASVS 5.0 Seviye 2'nin tamamı. Durum tablosu `docs/GUVENLIK_INCELEMESI.md` içinde; kontrol edilmeyen maddeler için uygunluk iddiası yok.
- Next.js'in içine gömülü postcss sürümündeki uyarı. Yalnızca Next 16'ya geçişle kapanıyor. Derleme sırasında kendi dosyalarımızı işlediği için risk düşük.

## Yayını engelliyor

| Engel | Kim | Ne yapacak | Nasıl anlaşılacak |
|---|---|---|---|
| ~~Canlıda demo hesaplar (kritik)~~ **Giderildi, 22.12.2026 17:33** | Sahip izin verdi, lider uyguladı | 3 demo hesap ve onlara ait deneme kayıtları silindi | Sorguda demo hesap sayısı 0, kalan kullanıcı 1 |
| Paket kuralları belirsiz | Sahip | Tam paketin süre ve seans sayısını, seans türlerinin sayılma şeklini, iptal ve iade kuralını onaylar | Yönetici ekranında paket sürümleri yayınlanır; herkese açık fiyat sayfası tek kaynağa bağlanır |
| Test ortamı yok | Sahip izin verir, lider kurar | Ücretsiz ayrı Supabase projesi açılır, geçişler uygulanır, 10 dakikalık prova yapılır | `docs/PROVA.md`'deki her satırın beklenen sonucu görülür |
| iyzico hesabı ve sandbox testleri | Sahip başvurur, lider test eder | Başvuru yapılır; sandbox'ta başarılı, başarısız ve 3D iptal ödemeleri ile tekrar bildirim denenir | Her senaryonun sonucu test raporunda "geçti" olur |
| Sistem e-postası | Sahip hesap açar, lider bağlar | Özel SMTP (Resend) ve alan adı kayıtları (SPF/DKIM/DMARC) kurulur | Test adresine şifre sıfırlama e-postası ulaşır |
| Hukuki metinler taslak, işletme bilgileri eksik | Sahip ve hukukçu | KVKK, ön bilgilendirme, mesafeli satış ve iade metinleri incelenir; unvan, adres ve vergi no girilir | Sayfalardaki "taslak" uyarısı kaldırılabilir; metin sürümü güncellenir |
| Planlar | Sahip | Vercel Pro ve Supabase Pro kararı (ticari kullanım, yedek); bkz. `docs/SATIN_ALMA_REHBERI.md` | Panelde plan adı görünür; yedek listesi dolmaya başlar |
| Canlı geçiş | Sahip izin verir, lider uygular | Yedek alınır, geçişler uygulanır, ana dala birleştirilir | Yayın sonrası kontrol listesi (`docs/OPERASYON.md`) tamamlanır |
| Bağımsız insan güvenlik incelemesi | Sahip teklif alır | İnceleme paketi `docs/` içinde hazır | İnceleme raporunda kritik bulgu yok |
| Eski yönetim hesabı ve MFA | Sahip | Yayın günü önce telefonda iki adımlı doğrulama kurulur; İlknur ikinci yönetici yapılır | İki yönetici de kodla birlikte panele girebiliyor |
