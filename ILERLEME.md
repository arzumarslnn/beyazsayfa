# Durum dosyası: Değerİz platform-v2

Son güncelleme: 22 Aralık 2026 · Dal: `platform-v2` · main'e birleştirilmedi · canlı veritabanına geçiş uygulanmadı.

**Ekip:**
- Ekip lideri (ana model) mimariyi kurdu. Veritabanı geçişlerini, seans hakkı ve ödeme kodunu yalnızca o yazdı.
- 5 alt agent paralel çalıştı:
  - Ürün/UX
  - Güvenlik ve mahremiyet (kodu yazandan bağımsız)
  - Satın alma ve maliyet
  - Altyapı ve operasyon
  - Test ve sürüm (geliştirici beyanını kanıt saymadan, temiz kopyada)
- Sunucu/veri ve ödeme/paket sorumlulukları ayrı agent'a verilmedi; ana model üstlendi. Böylece aynı dosyaya ya da geçişe iki kişi aynı anda dokunmadı.

| Görev | Sorumlu | Durum | Kanıt | Engel | Sonraki adım |
|---|---|---|---|---|---|
| Veri modeli, yetki kuralları, davet, koç ataması | Lider | Tamam (yerel) | `npm run test:db` 23/23 | Canlıya uygulanmadı | Test Supabase projesinde uygula (izin bekleniyor) |
| Seans hakları (tek kaynak: `credit_ledger`, tek modül: veritabanı fonksiyonları) | Lider | Tamam (yerel) | Senaryo 01, 07 ve ek testler | — | — |
| Ödeme: sipariş, doğrulama, mutabakat, iade talebi | Lider | Simülasyonla doğrulandı | Senaryo 05, 06; mutabakat ve iade testleri | iyzico hesabı yok | Sandbox testleri |
| Satış anahtarı (varsayılan kapalı), not geri çekme | Lider | Tamam (yerel) | 2 test | — | — |
| MFA (koç/yönetici) | Lider | Veritabanı tarafı doğrulandı | Senaryo 08 (DB) | Arayüz girişle denenmedi | Test projesinde dene |
| Ekranlar (yönetici, koç, veli, öğrenci, satın alma) | Lider + UX agent'ı | Derleniyor; giriş yapılarak denenmedi | `next build`; UX incelemesi 37 bulgu, önemlileri düzeltildi | Yerel giriş servisi yok | Test projesinde uçtan uca |
| Site envanteri, erişilebilirlik | UX agent'ı (inceleme) + lider (düzeltme) | 37 bulgunun büyük kısmı düzeltildi; Playwright 18/18 | `docs/SITE_ENVANTERI.md` | Fiyatlar iki kaynakta (catalog.ts ve veritabanı) | Paket kararlarından sonra tekleştir |
| Bağımsız güvenlik incelemesi (2 tur) | Güvenlik agent'ı | Tamam | `docs/GUVENLIK_INCELEMESI.md` | — | Canlı demo hesaplar sahibin onayıyla silindi (22.12.2026, kalan 0) |
| Hukuki sorular | Güvenlik agent'ı | Taslak sorular hazır | Aynı belge, kaynaklı | Hukukçu | Teklif al |
| Satın alma rehberi ve bütçe | Satın alma agent'ı | Tamam | `docs/SATIN_ALMA_REHBERI.md`, `docs/BUTCE.csv` | Sahibin elindeki hizmetler bilinmiyor | Sahip hizmet listesini yazsın |
| Ortamlar, yedek, izleme, olay müdahalesi | Altyapı agent'ı | Tamam (plan) | `docs/OPERASYON.md` | Hesaplara erişim yok | Sahibin hesap işleri |
| Temiz kurulum, yedekten dönme, ekran görüntüleri | Test agent'ı | Geçti (f004c5c); 918e303 yeniden test ediliyor | `docs/TEST_RAPORU.md` | — | Son tur sonucu |
| Kullanım kılavuzu, prova, kurulum rehberi, yayın değerlendirmesi | Lider | Tamam | `docs/` | — | Karar sonrası güncelle |

## Oturum kesilirse

1. Bu dosyayı okuyun.
2. `git log --oneline -15` ile son commit'leri görün.
3. Testleri `npm run test:db` ve `npm run test:unit` ile çalıştırın.
4. Bekleyen sahip kararları için `docs/YAYIN_DEGERLENDIRMESI.md` → "Yayını engelliyor" bölümüne bakın.
