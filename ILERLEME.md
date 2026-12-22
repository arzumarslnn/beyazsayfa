# İlerleme: Değerİz platform-v2

Son güncelleme: 22 Aralık 2026 · Dal: `platform-v2` (main'e birleştirilmedi, canlıya uygulanmadı)

## Yapılanlar

- [x] Mevcut kod, canlı veritabanı (yalnızca okuma) ve ödeme akışı incelendi.
- [x] Yetki tablosu: `docs/YETKI_TABLOSU.md`.
- [x] Veri modeli ve satır düzeyi kurallar: `supabase/migrations/20261222170000_platform_v2.sql`, `20261222180000_ek_kurallar.sql`.
  - veli doğrulama ve tek kullanımlık davet
  - koç ataması
  - sürümlü paketler
  - kuruşla sipariş
  - seans hakları
  - seans, görev ve not
  - işlem kaydı
  - MFA zorunluluğu
- [x] Eski riskli davranışlar kapatıldı:
  - e-postayla otomatik veli bağlama
  - öğrencinin veli bağlaması
  - ödeme dönüşünde "büyük ya da eşit tutar" kontrolü
  - açık yönlendirme
  - elle erişim açma
- [x] Ödeme dönüşü:
  - iyzico'dan yeniden sorgu
  - kuruş ve birebir tutar
  - tekrar ve ortam kontrolü
  - simülasyon canlıda kapalı
- [x] Ekranlar:
  - Yönetici: davet, doğum tarihi, koç atama, roller, paketler, siparişler, işlem kaydı.
  - Koç: öğrenciler, seans, görev, taslak/paylaşım.
  - Veli: öğrenci seçimi, haklar, takvim, özetler, satın alma.
  - Öğrenci: seanslar, görevler, geri bildirim, reşitse veli izni.
  - Satın alma, simülasyon, ödeme sonucu, iki adımlı doğrulama.
- [x] Güvenlik başlıkları (CSP, HSTS, çerçeve engeli, referrer).
- [x] Yasal metinler taslak olarak güncellendi ve sayfada "taslak" uyarısı gösteriliyor.
- [x] Belgeler:
  - kullanım kılavuzu
  - kurulum ve yayın rehberi
  - KVKK veri tablosu
  - yayın değerlendirmesi

## Doğrulama

- `npm run test:db`: 12/12 geçti (yerel PostgreSQL 16, kurgusal veriler).
- Bozma denemesi: iki kural bilerek bozuldu ve 3 test kırıldı. Testler hataları yakalıyor.
- `npm run test:unit`: 2/2. `npm run typecheck`: temiz. `next build`: başarılı.

## Sıradakiler

1. Sahibin iş kararları (bkz. `docs/YAYIN_DEGERLENDIRMESI.md` → "Yayını engelliyor").
2. Ayrı bir Supabase test projesinde geçişleri ve ekranları uçtan uca denemek.
3. iyzico sandbox testleri (üye işyeri hesabı gerekiyor).
4. E-posta servisi ile davet ve bildirim gönderimi.
5. MFA kurtarma yöntemi, hız sınırı, mobil ve erişilebilirlik kontrolü.
6. Hukuk incelemesi, demo hesapların kaldırılması, bağımsız güvenlik incelemesi.
7. Sahibin açık onayıyla: canlı yedek → geçiş → birleştirme → yayın.
