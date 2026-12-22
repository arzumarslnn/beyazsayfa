# Test raporu: platform-v2, commit f004c5c (22 Aralık 2026)

Hazırlayan: Test ve sürüm agent'ı.

Ortam:
- Temiz kopya `/tmp/rel2`, dal `platform-v2`. `git rev-parse --short HEAD` → `f004c5c`. Çalışma ağacı temiz.
- Linux, Node 22, PostgreSQL 16, Next.js 15.5.31, Playwright 1.63 + google-chrome.

Tüm veriler kurgusaldır. Canlı sisteme, Supabase'e ya da e-posta servisine bağlanılmadı. Uygulama kodu değiştirilmedi.

Kanıtların yeri:
- Ham çıktılar: `test-artifacts/logs/`
- Ekran görüntüleri: `test-artifacts/screens/` ve `test-artifacts/focus/`
- Playwright ayrıntıları: `test-artifacts/e2e-*.json`

Önceki tur commit `8c71261` üzerindeydi. Farklar aşağıdaki "Önceki turla farklar" bölümünde.

## Özet

| No | Senaryo | Durum (f004c5c) | Önceki tur (8c71261) |
|---|---|---|---|
| 01 | Dört seanslık akış uçtan uca (veritabanı) | geçti | geçti |
| 02 | Aile, kardeş ve reşit öğrenci ayrımı (veritabanı) | geçti | geçti |
| 03 | Geçersiz davetler ve yetki yükseltme (veritabanı) | geçti | geçti |
| 04 | Atama ya da bağlantı kaldırılınca erişim kesilir (veritabanı) | geçti | geçti |
| 05 | Doğrulanmamış ya da yanlış ödeme hak açmaz (veritabanı) | geçti | geçti |
| 06 | Eşzamanlı ya da tekrarlı ödeme bildirimi (veritabanı) | geçti | geçti |
| 07 | Son hak için eşzamanlı rezervasyon ve iptal (veritabanı) | geçti | geçti |
| 08 | MFA'sız koç ya da yönetici yetki kullanamaz | veritabanı kısmı geçti; giriş gerektiren kısım çalıştırılamadı | aynı |
| 09 | Ekranlar, mobil görünüm, erişilebilirlik | giriş gerektirmeyen kısım **geçti**; giriş gerektiren kısım çalıştırılamadı | giriş gerektirmeyen kısım kaldı (radyo odağı) |
| 10 | Temiz kurulum, yedek/geri yükleme, üretimde sahte ödeme kapalı | geçti (simülasyon sayfasına GET 307 döndü; açıklaması aşağıda); "canlıda test hesabı kalmadı" kontrolü çalıştırılamadı | aynı |

## Ayrıntılı tablo

| No | Beklenen | Gözlenen | Durum | Kanıt (komut + çıktı özeti) |
|---|---|---|---|---|
| 01 | Veli davetle bağlanır. 4 seanslık paket ödenir ve 4 hak açılır. Koç seansı tamamlar, 3 hak kalır. Veliye yalnızca paylaşılan özet gider. | Test geçti | geçti | `PGPORT=54350 npm run test:db` → `ok 1 - 01 Dört seanslık akış baştan sona çalışır; veliye yalnızca paylaşılan özet gider` |
| 02 | Aileler, kardeşler ve reşit öğrenci birbirinin kaydını göremez. | Test geçti | geçti | `ok 2 - 02 Aileler birbirinin kaydını göremez; kardeşler ve reşit öğrenci ayrı tutulur`. Ek test: `ok 19 - Güvenlik düzeltmeleri: reşit olmadan verilen izin 18 yaşından sonra geçmez; doğum tarihi koç ve veliye kapalı` |
| 03 | Geçersiz davet, kayıt formu ya da profil düzenleme yetki vermez. | Test geçti | geçti | `ok 3 - 03 Geçersiz davetler erişim vermez; kayıtla ya da profil düzenlemeyle yetki alınamaz`. Ek test: `ok 13 - Davet denemesi saatte 10 ile sınırlı; geçerli davet de sınırdan sonra reddedilir` |
| 04 | Atama ya da bağlantı kaldırılınca erişim hemen kesilir. Yönetici koç taslağını göremez. | Test geçti | geçti | `ok 4 - 04 Koç ataması ya da veli bağlantısı kalkınca erişim hemen kesilir; yönetici koç taslağını göremez`. Ek test: `ok 20 - Güvenlik düzeltmeleri: eski koç notları ve görüşmeler iki adımlı doğrulama ve doğrulanmış bağ ister` |
| 05 | Doğrulanmamış, yanlış tutarlı, yanlış ortamlı ya da başarısız ödeme paket açmaz. | Test geçti | geçti | `ok 5 - 05 Doğrulanmamış, yanlış tutarlı, yanlış ortamlı ya da başarısız ödeme paket açmaz`. Ek testler: `ok 11 - Ödeme ortamı canlıdayken test paketi için sipariş açılamaz`, `ok 15 - İade talebi: …para hareketi başlatılmaz` |
| 06 | Aynı ödemenin eşzamanlı ya da tekrarlı bildirimleri en fazla bir paket açar. | Test geçti | geçti | `ok 6 - 06 Aynı ödemenin eşzamanlı ya da tekrarlı bildirimleri en fazla bir paket açar`. Ek testler: `ok 14 - 06 ek: Tutarı tutmayan ödemenin numarası incelemeye saklanır, hak açılmaz`, `ok 17 - Güvenlik düzeltmeleri: başarısızdan sonra gelen doğrulanmış ödeme kaybolmaz` |
| 07 | Son hak için eşzamanlı iki rezervasyondan yalnızca biri kabul edilir. Seans bir kez tamamlanır. İptal kuralları tutarlıdır. | Test geçti | geçti | `ok 7 - 07 Son hak için eşzamanlı iki rezervasyondan biri kabul edilir; seans bir kez tamamlanır; iptal kuralları tutarlı`. Ek test: `ok 18 - Güvenlik düzeltmeleri: seans başlamadan tamamlanamaz; koç kaynaklı geç iptal hakkı yakmaz` |
| 08 (veritabanı) | İki adımlı doğrulaması (aal2) olmayan koç ya da yönetici veritabanında yetki kullanamaz. | Test geçti | geçti | `ok 10 - 08 İki adımlı doğrulaması olmayan koç ve yönetici oturumu yetki kullanamaz` |
| 08 (arayüz) | MFA kurulumu, oturum değiştirme ve tüm cihazlardan çıkış çalışır. | Denenmedi | çalıştırılamadı | Gerekçe: yerel giriş (Supabase Auth) servisi yok. |
| 09 (giriş gerektirmeyen: sayfalar) | 8 sayfa × 2 ekran boyutunun hepsi 200 döner. CSP ihlali, JS hatası ve yatay taşma yoktur. | 16/16 geçti. Hepsi HTTP 200 döndü ve CSP başlığı var. CSP ihlali toplam 0, `pageerror` toplam 0. Konsolda yalnızca ortamdan kaynaklı hatalar var (Bulgular 4). | geçti | `BASE_URL=http://localhost:3200 npx playwright test tests/e2e/public.spec.ts --reporter=list --workers=2 --output=test-artifacts/pw-output` → `18 passed (1.0m)`. Görüntüler: `test-artifacts/screens/` (16 dosya) |
| 09 (giriş gerektirmeyen: klavye /giris) | Yalnızca klavyeyle e-posta, şifre ve gönder düğmesine ulaşılır. Odak görünür. Shift+Tab geri gider. Enter formu gönderir. | Tab sırası: e-posta (adım 11), şifre (12), "Giriş yap" (13). Shift+Tab düğmeden şifreye döndü. Enter giriş isteğini tetikledi (`POST .../auth/v1/token`, test içinde kesildi) ve "Bir sorun oluştu. Lütfen tekrar deneyin." uyarısı çıktı. | geçti | `test-artifacts/e2e-klavye-giris.json`, `test-artifacts/focus/giris-1[1-3]-*.png`, `giris-enter-sonrasi.png` |
| 09 (giriş gerektirmeyen: klavye /kayit) | Yalnızca klavyeyle tüm alanlara, KVKK onayına ve gönder düğmesine ulaşılır. Odak görünür. Enter formu gönderir. | Klavyeyle şu öğelerin hepsine ulaşıldı: hesap türü radyosu (adım 12), ad soyad, e-posta, şifre, telefon, KVKK ve "Üye ol". Ok tuşuyla "Öğrenciyim" seçildi ve "Sınıfın" alanına Tab ile ulaşıldı. Enter kayıt isteğini tetikledi (`POST .../auth/v1/signup`, kesildi) ve uyarı çıktı. **Radyo odaktayken etiket artık 3 px koyu çerçeve alıyor:** `labelChangedOnFocus: true`, `visibleIndicator: true`. Etiketin outline'ı odakta `solid 3px rgb(31, 42, 68)`, odaksızken `none`. | geçti | `test-artifacts/e2e-klavye-kayit.json`. Görüntüler: `test-artifacts/focus/kayit-12-role-radio.png` ("Veliyim" çevresinde koyu çerçeve), `kayit-rol-ok-tusu.png` ("Öğrenciyim" çevresinde koyu çerçeve) |
| 09 (giriş gerektiren) | Panel ekranları (yönetici, koç, veli, öğrenci, satın alma, MFA) çalışır. | Denenmedi | çalıştırılamadı | Gerekçe: yerel giriş servisi yok. |
| 10 (temiz kurulum) | `npm ci`, tür denetimi, birim testleri, veritabanı testleri ve üretim derlemesi hatasız tamamlanır. | Hepsinin çıkış kodu 0. | geçti | `npm ci` → `added 134 packages, and audited 135 packages in 10s`, `2 vulnerabilities (1 moderate, 1 high)`. `npm run typecheck` → çıkış 0, `error TS` sayısı 0. `npm run test:unit` → `# tests 29 # pass 29 # fail 0`. `PGPORT=54350 npm run test:db` → `# tests 20 # pass 20 # fail 0`. `NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy npx next build` → `▲ Next.js 15.5.31`, `✓ Compiled successfully in 28.6s`, `✓ Generating static pages (21/21)` |
| 10 (yedek/geri yükleme) | `pg_dump -Fc` ile alınan yedek ayrı bir veritabanına `pg_restore` edilince satır sayıları, RLS politikaları ve fonksiyonlar aynı kalır. | 27 tablonun (public + auth) satır sayıları aynı. `pg_policies=37`, RLS açık tablo 26, fonksiyon 45, tetikleyici 2. Fonksiyon ve tablo yetki özetleri (md5) de aynı. | geçti | `PGPORT=54351 bash scripts/backup-restore-test.sh` → `Yedek alındı: 154763 bayt`, `Geri yüklendi: hedef`, `SONUÇ: GEÇTİ — 27 tablo, …aynı.` Sunucu sonunda durdu. Çıktı: `test-artifacts/logs/backup-restore.txt` |
| 10 (üretimde sahte ödeme: birim) | `VERCEL_ENV=production` iken `PAYMENT_ENV` ve `ALLOW_PAYMENT_SIMULATION` hangi değeri alırsa alsın simülasyon kapalı kalır. | 24 birleşim ve 3 ek test geçti. | geçti | `npm run test:unit` → `tests/unit/payments-env.test.ts` dahil `# pass 29 # fail 0` |
| 10 (üretimde sahte ödeme: HTTP) | Uygulama `VERCEL_ENV=production PAYMENT_ENV=simulation ALLOW_PAYMENT_SIMULATION=1 npx next start -p 3100` ile çalışırken simülasyon yolları kapalıdır. | `POST /api/odeme/simulasyon` → **404** (form gövdeli ve boş istek). `GET /odeme/simulasyon/00000000-…` → **307**, `/giris?sonra=…` adresine yönlendiriyor. | geçti (not ile) | `test-artifacts/logs/simulasyon-prod-http.txt`. 307'nin nedeni önceki turla aynı: `middleware.ts:22` giriş yapmamış kullanıcıyı `/odeme` ile başlayan her yoldan, sayfadaki `simulationAllowed()` kontrolüne gelmeden yönlendiriyor. |
| 10 (canlıda test hesabı kalmadı) | Canlıda test hesabı ya da test paketi kalmamıştır. | Denenmedi | çalıştırılamadı | Gerekçe: canlı sisteme erişim bu turda yasak. |

## Önceki turla farklar (8c71261 → f004c5c)

- **Radyo odak göstergesi düzeldi.**
  - `components/AuthForms.tsx:80`: etikete `has-[:focus-visible]:outline …` eklendi.
  - Playwright sonucu `17 passed, 1 failed` iken `18 passed` oldu.
- **Next ve postcss güncellendi** (Next 15.5.28 → 15.5.31, postcss 8.4.49 → 8.5.35).
  - `npm audit` hâlâ `2 vulnerabilities (1 moderate, 1 high)` diyor, ama içerik değişti.
  - Next'in kendi güvenlik uyarıları (GHSA-7qx7…, GHSA-f3mh…, GHSA-pc58…) kalktı.
  - Kalan tek kaynak, Next'in içine gömülü `node_modules/next/node_modules/postcss@8.4.31` (yüksek). `next` paketi bu sürüme bağlı olduğu için o da "orta" olarak raporlanıyor.
  - Önerilen `npm audit fix --force`, Next'i 16.5.3'e geçirir. Bu, kırıcı bir sürüm değişikliği.
- **Veritabanı testleri 12'den 20'ye çıktı.** Yeni 8 test (`ok 13`–`ok 20`) geçti.
- **Yedek/geri yükleme kapsamı büyüdü.**
  - Tablo sayısı 21 → 27. Yeni tablolar: data_requests, invite_attempts, legal_acceptances, legal_versions, payment_attempts, refund_requests.
  - `pg_policies` 32 → 37, fonksiyon sayısı 40 → 45.
  - Yedek boyutu 126028 → 154763 bayt.
- **Test dosyasında seçiciler güncellendi.**
  - `components/Fields.tsx` içinde `Input`, `Textarea` ve `Select` artık `id="f-…"` vermiyor. Etiket alanı sardığı için erişilebilir ad korunuyor.
  - Bu yüzden `tests/e2e/public.spec.ts` içindeki `#f-email` gibi seçiciler `form input[name=email]` biçimine çevrildi.
  - Değişiklik 11 satır ve yalnızca test dosyasında; uygulama koduna dokunulmadı.
  - Bu değişiklik `/tmp/rel2` kopyasında duruyor, commit edilmedi.

## Bulgular

1. **Kapandı:** Önceki turdaki radyo odak göstergesi hatası.
2. **Bilgi (açık, biliniyor):** Next'in içine gömülü postcss 8.4.31 için yüksek önem dereceli `npm audit` uyarısı sürüyor (`test-artifacts/logs/npm-audit.txt`).
3. **Bilgi (değişmedi):**
   - Üretimde `GET /odeme/simulasyon/[id]`, giriş yapmamış kullanıcıya 404 yerine 307 döndürüyor (`middleware.ts:22`). Bu bir güvenlik açığı değil.
   - `VERCEL_ENV=production` ile `PAYMENT_ENV=sandbox` birlikteyken `paymentEnv()` "sandbox" döndürüyor (`lib/payments.ts:9-11`). Bu durum yayın kontrol listesinde doğrulanmalı.
4. **Ortamdan kaynaklı (hata sayılmadı):**
   - Ağ kısıtı nedeniyle Google Fonts isteği her sayfada konsola hata yazdırıyor.
   - Dış görseller (`/_next/image`, images.pexels.com) yüklenemiyor.
   - Ana sayfadaki blog ve deneyimler bölümleri, Supabase adresi sahte olduğu için boş; ilk yükleme yaklaşık 7 sn sürüyor.
   - Depo dışındaki `/tmp/package-lock.json` yüzünden "multiple lockfiles" uyarısı çıkıyor.

## Test dosyaları

- `scripts/backup-restore-test.sh`: yedek/geri yükleme sınaması. Port `PGPORT` ile seçilir, varsayılan 54330.
- `tests/unit/payments-env.test.ts`: ödeme ortamı birim testi (27 test).
- `tests/e2e/public.spec.ts`: herkese açık sayfalar ve klavye erişimi testi (18 test). Çalıştırmadan önce `npm install --no-save @playwright/test@1.63.0` gerekir.
