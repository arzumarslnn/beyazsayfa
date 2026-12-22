# Yayın değerlendirmesi: platform-v2 (22 Aralık 2026)

**Sonuç: Yayına hazır değil.** Kod, ayrı dalda (`platform-v2`) ve yerel test veritabanında çalışıyor. Canlıya alınmadan önce aşağıdaki "Yayını engelliyor" bölümündeki maddeler tamamlanmalı.

## Çalıştığı doğrulandı

Yerel PostgreSQL 16 test veritabanında, kurgusal kullanıcılarla, `npm run test:db` komutuyla 12/12 test geçti.

Ayrıca bir "bozma denemesi" yapıldı: iki kural bilerek bozuldu ve 3 test kırıldı. Bu, testlerin hataları yakaladığını gösterir.

| No | Senaryo | Sonuç |
|---|---|---|
| 01 | Veli davetle bağlanır → 4 seanslık test paketi → ödeme doğrulanır → 4 hak → koç seans planlar ve tamamlar → 3 hak → görev öğrenciye, özet veliye gider | Geçti |
| 02 | Başka aile, kardeş ve reşit öğrencinin verileri birbirinden ayrı | Geçti |
| 03 | Geçersiz, süresi dolmuş, kullanılmış ya da başka hesaba ait davetler erişim vermez; kayıt formu veya profil düzenlemeyle yetki alınamaz | Geçti |
| 04 | Koç ataması ya da veli bağlantısı kaldırılınca erişim hemen kesilir; yönetici koç taslağını göremez | Geçti |
| 05 | Başarısız, yanlış tutarlı, yanlış ortamlı ya da yanlış sağlayıcılı ödeme hak açmaz; kullanıcı sipariş veya hak yazamaz | Geçti |
| 06 | Aynı ödemenin 8 eşzamanlı bildirimi tek hak paketi açar; aynı ödeme numarası ikinci siparişte reddedilir | Geçti |
| 07 | Son hak için eşzamanlı iki rezervasyondan biri kabul edilir; çakışan saat reddedilir; iptal kuralları doğru | Geçti |
| 08 (kısmi) | İki adımlı doğrulaması yapılmamış koç ve yönetici veritabanında yetki kullanamaz | Geçti |

Ek testler (hepsi geçti):
- Ziyaretçi yalnızca yayındaki paketleri görür.
- İşlem kaydı tutulur ve not metni yazmaz.
- Ödeme ortamı canlıdayken test paketi satılamaz.
- Doğum tarihini yalnızca yönetici girer.

Bunlara ek olarak:
- Tür denetimi (`tsc`) temiz.
- Üretim derlemesi (`next build`) başarılı.
- 2 birim testi (kuruş çevirme, yönlendirme güvenliği) geçti.

## Yalnızca örnek verilerle denendi

- Tüm veritabanı testleri, canlı veritabanının elle yeniden kurulmuş bir kopyası (`01_baseline.sql`) üzerinde çalıştı. Gerçek Supabase projesinde henüz çalışmadı.
- Ödeme doğrulaması yalnızca **simülasyonla** (doğrudan veritabanı fonksiyonuyla) denendi. iyzico sandbox ile denenmedi.
- Yeni ekranlar (yönetici, koç, veli, öğrenci, satın alma, iki adımlı doğrulama) derleniyor. Ancak gerçek giriş yapılarak tıklanıp denenmedi, çünkü bunun için Supabase'in kimlik servisi gerekiyor.

## Kontrol edilemedi

- **09:** Ekran görüntüleri ve mobil görünüm.
- **08:** Oturum değiştirme ve tüm cihazlardan çıkış (kod var, denenmedi).
- **10:** Sıfırdan kurulum, yedekten geri dönüş, canlıda test hesabı kalmadığının kontrolü.
- Erişilebilirlik denetimi.
- Gerçek e-posta gönderimi. Davet bağlantısı şimdilik elle iletiliyor.
- Kendi eklediğimiz hız sınırı yok. Yalnızca Supabase Auth'un varsayılan sınırları var. Davet anahtarları tahmin edilemeyecek uzunlukta.
- OWASP ASVS Seviye 2'nin tamamı. Tamamlanan başlıklar:
  - erişim kontrolü
  - oturum (MFA)
  - ödeme bütünlüğü
  - açık yönlendirme
  - güvenlik başlıkları
  - kayıt tutma

  Bağımsız bir güvenlik incelemesi yapılmadı.

## Yayını engelliyor

1. **İş kararları bekleniyor:**
   - Tam paketin süresi ve seans sayısı.
   - Aylık paketlerde seans türleri: öğrenci, veli ve ortak seansların ayrı sayılıp sayılmayacağı. Sistem şu an tek hak havuzu kullanıyor.
   - İptal/iade kuralları.
   - Havale kabul edilip edilmeyeceği.
   - Taksit.
2. **Hukuk:**
   - KVKK aydınlatma metni, ön bilgilendirme formu, mesafeli satış sözleşmesi ve iade metni **taslak**; hukukçu incelemesi gerekiyor.
   - İşletme bilgileri (unvan, adres, vergi no) eksik.
3. **iyzico:** Üye işyeri hesabı yok. Sandbox testleri yapılmadı.
4. **Canlı veritabanı:** Geçişler canlıya uygulanmadı. Önce yedek ve test projesinde deneme gerekiyor.
5. **Canlıda demo hesaplar:** `/demo` sayfası ortak demo hesaplarla giriş sağlıyor. Gerçek öğrenci verisi girilmeden önce kaldırılmalı.
6. **Eski yönetim hesabı:** İki adımlı doğrulama kurulmadan yönetim verileri görünmez. Yayın günü önce MFA kurulmalı.
7. **Supabase ayarları:**
   - "Leaked password protection" kapalı.
   - Vercel'deki `EMAIL_FROM` hâlâ "Beyazsayfa".
   - Önizleme dağıtımları canlı veritabanını kullanıyor.
8. **Bağımsız inceleme:** Gerçek öğrenci verisi ve para kabulünden önce bağımsız güvenlik incelemesi yapılmalı. İnceleme paketi `docs/` klasöründe hazır.
9. **Kurtarma eksik:** MFA telefonu kaybolan koç ya da yönetici için kurtarma yöntemi yok. Şimdilik Supabase panelinden elle sıfırlanıyor.
