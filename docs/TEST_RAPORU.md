# Test raporu: platform-v2, commit 918e303 (22 Aralık 2026) — birleşik sürüm testi

Hazırlayan: Test ve sürüm agent'ı.

Ortam:
- Temiz kopya `/tmp/rel3`, dal `platform-v2`. `git rev-parse --short HEAD` → `918e303`; klonlandığında çalışma ağacı temizdi.
- Linux, Node 22, PostgreSQL 16, Next.js 15.5.31, Playwright 1.63 + google-chrome.

Tüm veriler kurgusaldır. Canlı sisteme, Supabase'e ya da e-posta servisine bağlanılmadı. Uygulama kodu değiştirilmedi.

Kanıtların yeri:
- Ham çıktılar: `test-artifacts/logs/`
- Ekran görüntüleri: `test-artifacts/screens/` (16) ve `test-artifacts/focus/` (13)
- Playwright ayrıntıları: `test-artifacts/e2e-*.json`

Önceki turlar: `8c71261` ve `f004c5c`. Farklar aşağıdaki "Önceki turla farklar" bölümünde.

## Özet

| No | Senaryo | Durum (918e303) | f004c5c |
|---|---|---|---|
| 01 | Dört seanslık akış uçtan uca (veritabanı) | geçti | geçti |
| 02 | Aile, kardeş ve reşit öğrenci ayrımı (veritabanı) | geçti | geçti |
| 03 | Geçersiz davetler ve yetki yükseltme (veritabanı) | geçti | geçti |
| 04 | Atama ya da bağlantı kaldırılınca erişim kesilir (veritabanı) | geçti | geçti |
| 05 | Doğrulanmamış ya da yanlış ödeme hak açmaz (veritabanı) | geçti | geçti |
| 06 | Eşzamanlı ya da tekrarlı ödeme bildirimi (veritabanı) | geçti | geçti |
| 07 | Son hak için eşzamanlı rezervasyon ve iptal (veritabanı) | geçti | geçti |
| 08 | MFA'sız koç ya da yönetici yetki kullanamaz | veritabanı kısmı geçti; giriş gerektiren kısım çalıştırılamadı | aynı |
| 09 | Ekranlar, mobil görünüm, erişilebilirlik | giriş gerektirmeyen kısım geçti (bkz. Bulgu 2: üretimde kırık demo bağlantısı); giriş gerektiren kısım çalıştırılamadı | geçti |
| 10 | Temiz kurulum, yedek/geri yükleme, üretimde sahte ödeme ve demo kapalı, zamanlanmış mutabakat | geçti, iki notla: yedek betiğinin örnek verisi satış anahtarına göre güncellendi; mutabakat uç noktası veritabanı hatasında 200 dönüyor (Bulgu 1). "Canlıda test hesabı kalmadı" kontrolü çalıştırılamadı. | geçti |

## Ayrıntılı tablo

| No | Beklenen | Gözlenen | Durum | Kanıt (komut + çıktı özeti) |
|---|---|---|---|---|
| 01 | Veli davetle bağlanır. 4 seanslık paket ödenir ve 4 hak açılır. Koç seansı tamamlar, 3 hak kalır. Veliye yalnızca paylaşılan özet gider. | Test geçti | geçti | `PGPORT=54360 npm run test:db` → `ok 1 - 01 Dört seanslık akış baştan sona çalışır; veliye yalnızca paylaşılan özet gider` |
| 02 | Aileler, kardeşler ve reşit öğrenci birbirinin kaydını göremez. | Test geçti | geçti | `ok 2 - 02 …`. Ek test: `ok 19 - Güvenlik düzeltmeleri: reşit olmadan verilen izin 18 yaşından sonra geçmez; …` |
| 03 | Geçersiz davet, kayıt formu ya da profil düzenleme yetki vermez. | Test geçti (stub artık Supabase'in varsayılan geniş yetkilerini taklit ediyor) | geçti | `ok 3 - 03 …`, `ok 13 - Davet denemesi saatte 10 ile sınırlı; …`, `ok 23 - Yeni tablolarda varsayılan yetkiler kapalı; iade talebinde yönetici notu talep sahibine görünmez` |
| 04 | Atama ya da bağlantı kaldırılınca erişim hemen kesilir. Yönetici koç taslağını göremez. | Test geçti | geçti | `ok 4 - 04 …`, `ok 20 - …eski koç notları ve görüşmeler iki adımlı doğrulama ve doğrulanmış bağ ister`, `ok 22 - Paylaşılmış not geri çekilince alıcı göremez; başka koç geri çekemez` |
| 05 | Doğrulanmamış, yanlış tutarlı, yanlış ortamlı ya da başarısız ödeme paket açmaz. Satış kapalıyken sipariş açılmaz. | Test geçti | geçti | `ok 5 - 05 …`, `ok 11 - Ödeme ortamı canlıdayken test paketi için sipariş açılamaz`, `ok 15 - İade talebi: …`, `ok 21 - Satış anahtarı kapalıyken sipariş açılmaz; yalnızca MFA'lı yönetici açıp kapatır` |
| 06 | Aynı ödemenin eşzamanlı ya da tekrarlı bildirimleri en fazla bir paket açar. | Test geçti | geçti | `ok 6 - 06 …`, `ok 14 - 06 ek: …`, `ok 17 - …başarısızdan sonra gelen doğrulanmış ödeme kaybolmaz` |
| 07 | Son hak için eşzamanlı iki rezervasyondan yalnızca biri kabul edilir. Seans bir kez tamamlanır. İptal kuralları tutarlıdır. | Test geçti | geçti | `ok 7 - 07 …`, `ok 18 - …seans başlamadan tamamlanamaz; koç kaynaklı geç iptal hakkı yakmaz` |
| 08 (veritabanı) | İki adımlı doğrulaması (aal2) olmayan koç ya da yönetici veritabanında yetki kullanamaz. | Test geçti | geçti | `ok 10 - 08 İki adımlı doğrulaması olmayan koç ve yönetici oturumu yetki kullanamaz`. Ek test: `ok 21` (satış anahtarı `asAal1` ile reddediliyor) |
| 08 (arayüz) | MFA kurulumu, oturum değiştirme ve tüm cihazlardan çıkış çalışır. | Denenmedi | çalıştırılamadı | Gerekçe: yerel giriş (Supabase Auth) servisi yok. |
| 09 (giriş gerektirmeyen: sayfalar) | 8 sayfa × 2 ekran boyutunun hepsi 200 döner. CSP ihlali, JS hatası ve yatay taşma yoktur. | 16/16 geçti. CSP ihlali toplam 0, `pageerror` toplam 0. | geçti | `BASE_URL=http://localhost:3200 npx playwright test tests/e2e/public.spec.ts --reporter=list --workers=2 --output=test-artifacts/pw-output` → `18 passed (1.1m)` |
| 09 (giriş gerektirmeyen: klavye) | /giris ve /kayit yalnızca klavyeyle doldurulup gönderilebilir. Odak görünür. | /giris: Shift+Tab gönder düğmesinden şifreye döndü, Enter sonrası uyarı çıktı. /kayit: tüm alanlara ulaşıldı, radyo odağı görünür (`visibleIndicator: true`), Enter sonrası uyarı çıktı. | geçti | `test-artifacts/e2e-klavye-giris.json`, `test-artifacts/e2e-klavye-kayit.json`, `test-artifacts/focus/kayit-12-role-radio.png` |
| 09 (üretimde demo bağlantısı) | Üretimde kapalı olan /demo sayfasına bağlantı verilmez. | Üretim ayarlarıyla /giris ve /kayit sayfalarında `href="/demo"` bağlantısı duruyor (`curl … | grep -c 'href="/demo"'` → 1 ve 1). Bağlantı 404'e gidiyor. | **kaldı** (küçük; Bulgu 2) | `app/giris/page.tsx:12`, `app/kayit/page.tsx:14` |
| 09 (giriş gerektiren) | Panel ekranları çalışır. | Denenmedi | çalıştırılamadı | Gerekçe: yerel giriş servisi yok. |
| 10 (temiz kurulum) | `npm ci`, tür denetimi, birim testleri, veritabanı testleri ve üretim derlemesi hatasız tamamlanır. | Hepsinin çıkış kodu 0. | geçti | `npm ci` → `added 134 packages, and audited 135 packages in 11s`, `2 vulnerabilities (1 moderate, 1 high)`. `npm run typecheck` → çıkış 0, `error TS` 0. `npm run test:unit` → `# tests 29 # pass 29 # fail 0`. `PGPORT=54360 npm run test:db` → `# tests 23 # pass 23 # fail 0`. `next build` → `▲ Next.js 15.5.31`, `✓ Compiled successfully in 26.4s`, `✓ Generating static pages (21/21)`; `/api/cron/mutabakat` derlendi. |
| 10 (yedek/geri yükleme) | `pg_dump -Fc` yedeği ayrı veritabanına `pg_restore` edilince satır sayıları, RLS politikaları ve fonksiyonlar aynı kalır. | İlk çalıştırma örnek veri aşamasında durdu: `ERROR: satis_kapali` (`create_order`, satış anahtarı varsayılan olarak kapalı; beklenen davranış). Betiğe `admin_set_sales(true)` çağrısı eklendi (MFA'lı yönetici oturumunda; 1 satır, yalnızca test betiği). İkinci çalıştırmada 27 tablonun satır sayıları aynı. `pg_policies=37`, RLS açık tablo 26, fonksiyon 48, tetikleyici 2. Fonksiyon ve tablo yetki özetleri aynı. | geçti | `PGPORT=54361 bash scripts/backup-restore-test.sh` → `Yedek alındı: 165730 bayt`, `SONUÇ: GEÇTİ — 27 tablo, …aynı.` |
| 10 (üretimde sahte ödeme) | Üretimde simülasyon kapalı kalır. | Birim testi 29/29 geçti. Sunucu `VERCEL_ENV=production PAYMENT_ENV=simulation ALLOW_PAYMENT_SIMULATION=1` ile çalışırken `POST /api/odeme/simulasyon` → **404**. `GET /odeme/simulasyon/0000…` → **307**, `/giris`'e yönlendiriyor (`middleware.ts:22`; önceki turlarla aynı). | geçti (not ile) | `test-artifacts/logs/http-kontrolleri.txt` |
| 10 (üretimde demo) | Üretimde /demo, `DEMO_MODE=on` olsa bile 404 döner. | Sunucu C (`VERCEL_ENV=production`, `DEMO_MODE=on` ve 3 kurgusal şifre): `GET /demo` → **404**, `GET /demo?hata=1` → **404**. Kontrol olarak sunucu B (aynı demo ayarları, `VERCEL_ENV` yok): `GET /demo` → **200**. Bu, 404'ün demo ayarlarının eksikliğinden değil, üretim korumasından geldiğini gösteriyor. | geçti | `test-artifacts/logs/http-kontrolleri.txt`; kod: `lib/demo.ts` (`VERCEL_ENV !== "production"`) |
| 10 (zamanlanmış mutabakat: yetki) | `GET /api/cron/mutabakat` başlıksız ve yanlış Bearer ile 401 döner. | `CRON_SECRET=test-degeri` ile: başlıksız → **401**, `Bearer yanlis` → **401**, `Authorization: test-degeri` (Bearer'sız) → **401**. Üretim sunucusunda da başlıksız ve yanlış Bearer → 401. `POST` → 405. | geçti | `test-artifacts/logs/http-kontrolleri.txt` |
| 10 (zamanlanmış mutabakat: doğru başlık) | Doğru başlıkla, Supabase sahte olduğu için 503 ya da 200 döner. | `SUPABASE_SERVICE_ROLE_KEY` yokken (sunucu A): **503** `{"ok":false}`. Sahte bir service key varken (sunucu B): **200** `{"ok":true,"sorgulanan":0,"sonuc":{}}`, oysa veritabanı sorgusu başarısız oldu. Aynı sorgu supabase-js ile ayrıca denendi: `{"data":null,"error":{"message":"TypeError: fetch failed"},"status":0}`. | **kaldı** (Bulgu 1) | `test-artifacts/logs/http-kontrolleri.txt`, `test-artifacts/logs/cron-supabase-probe.txt`; kod: `app/api/cron/mutabakat/route.ts:17` |
| 10 (canlıda test hesabı kalmadı) | Canlıda test hesabı ya da test paketi kalmamıştır. | Denenmedi | çalıştırılamadı | Gerekçe: canlı sisteme erişim yasak. |

## Bulgular

1. **Mutabakat uç noktası veritabanı hatasını gizliyor.**
   - Yer: `app/api/cron/mutabakat/route.ts:17`. Kod `const { data: orders } = await admin.from("orders")…` biçiminde; `error` okunmuyor.
   - Sonuç: Veritabanına ulaşılamadığında ya da anahtar yanlış olduğunda `orders` null kalıyor ve uç nokta `200 {"ok":true,"sorgulanan":0}` döndürüyor.
   - Etkisi: Vercel Cron kaydı başarılı görünür, oysa mutabakat hiç yapılmamıştır. Kayıp ödeme dönüşleri fark edilmez.
   - Kanıt: sunucu B yanıtı ve supabase-js denemesi (yukarıda).
2. **Üretimde kırık demo bağlantısı (küçük, kullanıcı deneyimi).**
   - Yer: `app/giris/page.tsx:12` ve `app/kayit/page.tsx:14`. Bu sayfalar `/demo`'ya her koşulda bağlantı veriyor; üretimde bu bağlantı 404'e gidiyor.
   - Kanıt: üretim sunucusunda `curl -s http://localhost:3100/giris | grep -c 'href="/demo"'` → 1; `/kayit` → 1; `GET /demo` → 404.
3. **Test betiği güncellemesi.** `scripts/backup-restore-test.sh` satış anahtarı geldikten sonra kırıldı (`ERROR: satis_kapali`). Kopyada 1 satırla düzeltildi; depoya da alınması gerekiyor.
4. **Bilgi (değişmedi):**
   - Next'in içine gömülü postcss 8.4.31 için `npm audit` uyarısı sürüyor (1 orta, 1 yüksek).
   - `GET /odeme/simulasyon/[id]` üretimde 307 döndürüyor (`middleware.ts:22`).
   - Üretimde `PAYMENT_ENV=sandbox` iken `paymentEnv()` "sandbox" döndürüyor (`lib/payments.ts:9-11`).
5. **Bilgi:** Eski `.env.example` dosyası canlı Supabase proje adresini ve publishable anahtarı içeriyordu; 918e303'te temizlendi, ama değerler git geçmişinde duruyor. Publishable anahtar istemciye açık bir anahtardır, ciddi bir risk değil.
6. **Ortamdan kaynaklı (hata sayılmadı):**
   - Google Fonts ve dış görseller ağ kısıtı nedeniyle yüklenemiyor.
   - Supabase adresi sahte olduğu için ana sayfadaki veri bölümleri boş.
   - Depo dışındaki `/tmp/package-lock.json` yüzünden "multiple lockfiles" uyarısı çıkıyor.

## Önceki turla farklar (f004c5c → 918e303)

- Veritabanı testleri 20 → 23 (yeni: `ok 21` satış anahtarı, `ok 22` not geri çekme, `ok 23` varsayılan yetkiler); hepsi geçti.
- Yeni stub, Supabase'in varsayılan geniş yetkilerini taklit ediyor. Önceki 20 testin hepsi bu daha sert ortamda da geçti.
- Yedek/geri yükleme: fonksiyon sayısı 45 → 48, yedek boyutu 154763 → 165730 bayt. Tablo (27) ve politika (37) sayıları aynı.
- Yeni HTTP kontrolleri: zamanlanmış mutabakat yetkisi (geçti) ve davranışı (kaldı); üretimde /demo 404 (geçti).
- Playwright 18/18 geçti. E2E seçici düzeltmesi depoya alınmış; ek değişiklik gerekmedi.

## Test dosyaları

- `scripts/backup-restore-test.sh`: yedek/geri yükleme sınaması. Port `PGPORT` ile seçilir. Kopyada `admin_set_sales(true)` satırı eklendi.
- `tests/unit/payments-env.test.ts`: ödeme ortamı birim testi (27 test).
- `tests/e2e/public.spec.ts`: herkese açık sayfalar ve klavye erişimi testi (18 test). Çalıştırmadan önce `npm install --no-save @playwright/test@1.63.0` gerekir.
- `test-artifacts/logs/http-kontrolleri.txt`: üç sunucu yapılandırmasıyla yapılan HTTP kontrollerinin çıktısı.
