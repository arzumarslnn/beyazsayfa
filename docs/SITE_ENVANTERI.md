# Site envanteri: Değerİz (dal `platform-v2`)

Hazırlanma: 22 Aralık 2026. Kaynak: yalnızca depodaki kod ve geçiş dosyaları okundu. Canlı sisteme ve canlı veritabanına bakılmadı, kodda değişiklik yapılmadı.

Durum etiketleri:

- **Çalışıyor**: kodu var ve verisi bağlı.
- **Yalnızca görsel**: statik içerik, veri yok.
- **Eksik/yarım**: kodu var ama akışın bir parçası eksik ya da işlem sonuçsuz kalıyor.
- **Eski sistem, çakışıyor**: platform-v2 öncesinden kalmış ve yeni modelle (veli daveti, sürümlü paket, seans hakkı) çelişiyor.

---

## 1. Sayfalar

### 1.1 Herkese açık sayfalar

| Yol | Ne yapar | Veri | Durum |
|---|---|---|---|
| `/` (app/page.tsx) | Tanıtım, slayt, paket özeti, blog, deneyimler, tanıtım videosu | `blog_posts`, `testimonials`, `site_settings` (intro_video), fiyatlar **lib/catalog.ts**'ten | Çalışıyor. Fiyatlar statik kaynaktan geliyor (bkz. §5). |
| `/ogrenci-koclugu` | Hizmet tanıtımı ve paket kartları | `PACKAGES` (statik) | Yalnızca görsel. Fiyatlar statik. |
| `/davranis-egitimi` | Hizmet tanıtımı ve paket kartları | `BEHAVIOR_PACKAGES` (statik) | Yalnızca görsel. Satın alma yolu kırık (bkz. §7.3). |
| `/paketler` | Paketler ve fiyatlar | `PACKAGES`, `BEHAVIOR_PACKAGES`, `TEST_PRODUCT` (statik) | Yalnızca görsel. Veritabanındaki `package_versions` ile bağı yok (bkz. §5 ve §9). |
| `/hakkimizda` | Tanıtım | yok | Yalnızca görsel. |
| `/blog`, `/blog/[slug]` | Yazılar | `blog_posts` | Çalışıyor. |
| `/deneyimler` | Onaylı deneyimler ve paylaşım formu | `testimonials`, depolama `deneyimler` | Çalışıyor. |
| `/iletisim` | Ücretsiz ön görüşme randevusu | `appointments`, `slot_blocks`, `busy_slots()` | Çalışıyor (bkz. §4.1). |
| `/testler` | Test tanıtımı ve satın alma | `has_access('testler')`, `TEST_PRODUCT` (statik) | Eski sistem, çakışıyor (bkz. §6.2). |
| `/testler/[test]` | Testi çözme | `has_access`, `test_results` | Eski sistem, çakışıyor. Veli satın alınca çocuk erişemiyor (bkz. §6.2). |
| `/testler/sonuc/[id]` | Test sonucu ve paylaşım | `test_results`, `share_item()`, `profiles.parent_id` | Eski sistem, çakışıyor. Veli bağı `parent_id`'ye dayanıyor. |
| `/yasal/[doc]` | KVKK, mesafeli satış, ön bilgilendirme, iade | statik | Yalnızca görsel. **Taslak**, köşeli parantezli boşluklar var (iade koşulları belirlenmemiş). |
| `/demo` | Demo hesaplarla tek tıkla giriş | `lib/demo.ts` (şifreler kaynak kodda) | Eski sistem, çakışıyor (bkz. §6.1). |
| `/giris`, `/kayit`, `/sifremi-unuttum`, `/sifre-yenile`, `/auth/callback` | Supabase Auth | `auth.users`, `profiles` (`handle_new_user` tetikleyicisi) | Çalışıyor. `/giris` ve `/kayit` demo kapalıyken bile `/demo`'ya bağlantı veriyor ve bu bağlantı 404'e düşüyor. |
| `/davet/[token]` | Veli davetini kabul | `accept_guardian_invite()` | Çalışıyor. Davet e-postayla gönderilmiyor, elle iletiliyor. |
| `/satin-al/[version]` | Paket satın alma (yeni) | `package_versions`, `create_order()`, iyzico | Çalışıyor, ancak `package_versions` boşsa hiç paket yok (bkz. §5). |
| `/odeme/[key]` | Eski tek ürün ödeme formu | `startCheckout` → `orders` (TL, `student_id` yok) | Eski sistem, çakışıyor (bkz. §6.2). |
| `/odeme/simulasyon/[id]` | Ödeme simülasyonu | `orders`, `confirm_payment()` | Çalışıyor, yalnızca test ortamında (canlıda 404). |
| `not-found` | 404 | yok | Yalnızca görsel. |

### 1.2 Panel (giriş gerekli; `middleware.ts` `/panel` ve `/odeme` yollarını korur)

| Yol | Rol | Veri | Durum |
|---|---|---|---|
| `/panel` (özet) | öğrenci / veli / yönetim | `test_results`, `form_entries`, `denemeler`, `gorusmeler`, `koc_notlari`, `behavior_programs`, `daily_logs`, `messages`, `orders`, `profiles.parent_id` | Eski sistem, çakışıyor. Yeni seans, hak ve not verilerini göstermiyor. Veliye kapatılmış "e-postayla bağlanma" yolunu anlatıyor (`app/panel/page.tsx:37,119-120`). |
| `/panel/seanslarim` | öğrenci | `credit_summary()`, `sessions`, `session_links`, `tasks`, `notes`, `is_adult()`, `guardian_links` | Çalışıyor. Reşit öğrenci için satın alma ekranı yok. |
| `/panel/testlerim` | öğrenci | `test_results` | Çalışıyor (eski test modeli). |
| `/panel/formlar`, `/panel/formlar/[no]`, `/panel/formlar/kayit/[id]` | öğrenci / veli / yönetim | `form_entries` | Çalışıyor. |
| `/panel/denemeler` | öğrenci | `denemeler`, depolama `denemeler`, `share_item()` | Çalışıyor. Veliyle paylaşım eski `parent_id` bağına dayanıyor. |
| `/panel/hesap` | herkes | `profiles`, `link_parent()` | Kısmen eski. "Velimi bağla" formu her zaman "Bağlantı kurulamadı." döndürüyor, çünkü `link_parent` veritabanında `'kapali'` döndürüyor (`app/panel/hesap/page.tsx:34`). |
| `/panel/ailem` | veli | `guardian_links`, `credit_summary()`, `sessions`, `notes`, `package_versions`, `orders` | Çalışıyor (yeni model). Paket listesi boşken boş durum mesajı yok. |
| `/panel/cocugum` | veli | `profiles.parent_id`, `test_results`, `denemeler` | Eski sistem, çakışıyor (bkz. §6.4). |
| `/panel/davranis`, `/panel/davranis/yeni`, `/panel/davranis/[id]` | veli | `behavior_programs`, `abc_logs`, `daily_logs` | Çalışıyor. Ücretsiz araç, paketlere bağlı değil. |
| `/panel/bildirimler` | veli | `messages` | Çalışıyor (eski paylaşım bildirimleri). |
| `/panel/egitimlerim` | — | `orders` (status=odendi), `productByKey` | Eski sistem, çakışıyor (bkz. §6.3). Menüde yok, sahipsiz sayfa. |
| `/panel/odeme` | herkes | sorgu parametresi `durum` | Çalışıyor. Sipariş ayrıntısı ve iletişim bağlantısı yok. |
| `/panel/guvenlik` | koç / yönetici / yönetim | Supabase MFA (TOTP) | Çalışıyor. Kurtarma yöntemi yok. |
| `/panel/koc`, `/panel/koc/[id]` | koç (`user_roles.coach` ve aal2) | `coach_assignments`, `credit_summary()`, `sessions`, `session_links`, `tasks`, `notes`, `app_config` | Çalışıyor. `app_config` koça kapalı olduğu için iptal süresi her zaman 24 saat görünüyor (bkz. bulgu E-14). |
| `/panel/yonetici` | yönetici (`user_roles.admin` ve aal2) | `profiles`, `user_roles`, `guardian_links`, `coach_assignments`, `package_versions`, `orders`, `audit_log`, `app_config` | Çalışıyor (yeni model). |
| `/panel/yonetim/*` (ogrenciler, formlar, randevular, siparisler, programlar, blog, deneyimler, ayarlar) | `profiles.role = 'yonetim'` ve aal2 | `profiles`, `gorusmeler`, `koc_notlari`, `form_entries`, `test_results`, `appointments`, `slot_blocks`, `orders`, `behavior_programs`, `blog_posts`, `testimonials`, `site_settings` | Çoğu çalışıyor. **siparisler**'deki "Erişimi aç" formu her zaman hata veriyor (`grantAccess` kapatılmış). **ogrenciler/[id]** ile koç notları ve görüşmeler eski `koc_notlari`/`gorusmeler` tablolarında, yeni `notes`/`sessions` ile paralel duruyor. |

---

## 2. Formlar

| Form | Dosya | İşlem | Tablo | Durum |
|---|---|---|---|---|
| Randevu | components/AppointmentForm.tsx | `submitAppointment` | `appointments` | Çalışıyor |
| Kayıt, giriş, şifre | components/AuthForms.tsx | Supabase Auth (istemci) | `auth.users`, `profiles` | Çalışıyor |
| Deneyim paylaş | components/TestimonialForm.tsx | `submitTestimonial` | `testimonials`, depolama | Çalışıyor |
| Test çöz | components/TestRunner.tsx | `saveTestResult` | `test_results` | Çalışıyor (eski erişim modeli) |
| Paylaş aç/kapa | components/ShareToggle.tsx | `shareItem` → `share_item()` | `test_results`/`denemeler`, `messages` | Eski sistem (`parent_id`) |
| Koçluk formları (13 form) | app/panel/formlar/[no] | `saveForm` | `form_entries` | Çalışıyor |
| Deneme ekle | app/panel/denemeler | `addDeneme` | `denemeler`, depolama | Çalışıyor |
| Profil | app/panel/hesap | `updateProfile` | `profiles` | Çalışıyor |
| Velimi bağla | app/panel/hesap | `linkParent` | — | **Ölü**: her zaman hata veriyor |
| Davranış programı, ABC kaydı, günlük kayıt | app/panel/davranis/* | `createProgram`, `addAbc`, `upsertDaily` | `behavior_programs`, `abc_logs`, `daily_logs` | Çalışıyor |
| Eski ödeme | app/odeme/[key] | `startCheckout` | `orders` | Eski sistem, çakışıyor |
| Yeni satın alma | app/satin-al/[version] | `startPackageCheckout` | `orders` (`create_order`) | Çalışıyor |
| Davet kabul | app/davet/[token] | `acceptInvite` | `guardian_links`, `guardian_invites` | Çalışıyor |
| Yönetici: davet, doğum tarihi, koç atama, rol, paket | app/panel/yonetici | `adminInvite`, `adminSetBirth`, `adminAssign`, `adminGrantRole`, `adminPublishPackage` | ilgili RPC'ler | Çalışıyor (erişilebilirlik bulguları §10'da) |
| Koç: seans, görev, taslak not | app/panel/koc/[id] | `coachSchedule`, `coachAddTask`, `coachSaveDraft` | `sessions`, `tasks`, `notes` | Çalışıyor |
| MFA | components/platform/Mfa.tsx | Supabase MFA (istemci) | `auth.mfa_factors` | Çalışıyor |
| Eski yönetim: görüşme, koç notu, takvim kapatma, blog, ayar, deneyim, erişim aç | app/panel/yonetim/* | `addGorusme`, `addKocNotu`, `addSlotBlock`, `saveBlogPost`, `saveSetting`, `addTestimonialAdmin`, `grantAccess` | `gorusmeler`, `koc_notlari`, `slot_blocks`, `blog_posts`, `site_settings`, `testimonials` | Çoğu çalışıyor. `grantAccess` ölü. `addGorusme` ve `addKocNotu` teknik hata metni sızdırıyor. |

---

## 3. Veri saklama yerleri (Supabase)

**Yeni model** (platform_v2 ve ek_kurallar geçişleri):

- `app_config`, `audit_log`, `user_roles`
- `guardian_links`, `guardian_invites`, `coach_assignments`
- `packages`, `package_versions`
- `orders` (yeni sütunlar: `amount_kurus`, `student_id`, `package_version_id`, `env`, `buyer_relation`, `credits`, `validity_days`)
- `entitlements`, `credit_ledger`
- `sessions`, `session_links`, `tasks`, `notes`
- `profiles.birth_date`

**Eski model** (geçişlerde değil, canlı şemada olduğu varsayılıyor):

- `profiles` (`role`: ogrenci/veli/yonetim, `parent_id`, `notify`)
- `appointments`, `slot_blocks`, `site_settings`, `blog_posts`, `testimonials`
- `test_results`, `denemeler`, `form_entries`, `messages`
- `behavior_programs`, `abc_logs`, `daily_logs`
- `orders` (eski sütunlar: `amount` TL, `product_key`)

Ara geçişle gelenler: `gorusmeler`, `koc_notlari`.

**Depolama kovaları:** `denemeler` (deneme dosyaları), `deneyimler` (video).

**Çift tutulan kavramlar:**

| Kavram | Eski yer | Yeni yer | Not |
|---|---|---|---|
| Veli bağı | `profiles.parent_id` | `guardian_links` | `parent_id` doğrulamasız kurulmuştu |
| Koç görüşmeleri | `gorusmeler` | `sessions` | |
| Koç notları | `koc_notlari` | `notes` | |
| Yönetici | `profiles.role='yonetim'` | `user_roles.admin` | |
| Sipariş tutarı | `orders.amount` (TL) | `orders.amount_kurus` | |
| Paket fiyatı | `lib/catalog.ts` | `package_versions.price_kurus` | bkz. §5 |

---

## 4. Sunucu işlemleri ve API

### 4.1 app/actions.ts (eski ve genel işlemler)

**Randevu ve site ayarları**

- `submitAppointment`: Çalışıyor. Ad, telefon, isteğe bağlı e-posta, "kimin için" (Veli/Öğrenci), konu, serbest not ve KVKK onayı alıyor. **Öğrencinin adı, yaşı, sınıfı ya da okulu istenmiyor; gereksiz öğrenci bilgisi toplanmıyor.**
  - Risk: serbest "Notunuz" alanında sağlık ve tanı bilgisi yazılabilir, uyarı yok.
  - KVKK kutusu aydınlatmayı ve onayı tek cümlede birleştiriyor (hukukçuya sorulmalı).
- `addSlotBlock`, `deleteSlotBlock`, `saveSetting`: Çalışıyor (profilde `yonetim` rolü gerekiyor).

**Deneyim, test ve formlar**

- `submitTestimonial`, `moderateTestimonial`, `addTestimonialAdmin`: Çalışıyor.
- `saveTestResult`: Çalışıyor.
- `shareItem`: Eski sistem (`parent_id`, `messages`, WhatsApp bağlantısı).
- `saveForm`, `addDeneme`, `deleteDeneme`, `updateProfile`: Çalışıyor.
- `linkParent`: Ölü (veritabanı `kapali` döndürüyor, kullanıcı "Bağlantı kurulamadı." görüyor).

**Davranış programı**

- `createProgram`, `addAbc`, `upsertDaily`, `setProgramStatus`, `deleteAbc`: Çalışıyor.

**Ödeme ve erişim**

- `startCheckout`: Eski. Yalnızca `test` ürününü satıyor.
  - Ödeme ortamını (`env`) kontrol etmiyor; yeni model canlıda test paketi satmazken bu yol canlıda iyzico ile satıyor.
  - Siparişe `student_id` yazmadığı için çocuk teste erişemiyor.
  - Hata metni yapılandırma adı sızdırıyor (`actions.ts:284`).
- `grantAccess`: Ölü. Her zaman hata döndürüyor, ama formu `/panel/yonetim/siparisler`'de hâlâ görünüyor.

**Eski yönetim**

- `setAppointmentStatus`, `saveBlogPost`, `deleteBlogPost`: Çalışıyor.
- `addGorusme`, `deleteGorusme`, `addKocNotu`, `deleteKocNotu`: Eski paralel sistem. `error.message` kullanıcıya gösteriliyor (`actions.ts:392,409`).

**Oturum ve demo**

- `signOut`, `signOutEverywhere`: Çalışıyor.
- `demoLogin`: Eski sistem, çakışıyor (bkz. §6.1).

### 4.2 app/platform-actions.ts (yeni)

Yetki kontrolü veritabanı fonksiyonlarında yapılıyor.

**Form döndüren işlemler** (hata `friendly()` ile sade mesaja çevriliyor):

- `adminInvite`, `adminAssign`, `adminGrantRole`, `adminPublishPackage`, `adminSetBirth`
- `acceptInvite`, `startPackageCheckout`
- `coachSchedule`, `coachAddTask`, `coachSaveDraft`

**Düğme işlemleri:** `adminRevokeLink`, `adminEndAssignment`, `adminRevokeRole`, `coachComplete`, `coachCancel`, `coachShare`, `coachDeleteDraft`, `studentCompleteTask`, `studentConsent`.

- Bunlar `void` döndürüyor ve **RPC hatasını yutuyor**. Kullanıcı işlemin olmadığını fark etmiyor (bkz. bulgu E-03).
- Örnek: kendi yöneticilik rolünü kaldırma denemesi sessizce hiçbir şey yapmıyor.

`adminPublishPackage` fiyatı ayrıştırırken bütün noktaları siliyor (`platform-actions.ts:62`). "15000.50" yazılırsa 1.500.050 TL olarak kaydedilir.

### 4.3 app/api

| Rota | Ne yapar | Durum |
|---|---|---|
| `POST /api/odeme/sonuc` | iyzico dönüşü | Çalışıyor. Yeni siparişte iyzico'dan yeniden sorgu ve `confirm_payment()`. Eski siparişte tam tutar eşitliği. |
| `POST /api/odeme/simulasyon` | Simülasyon | Çalışıyor. Yalnızca `ALLOW_PAYMENT_SIMULATION=1` ve canlı olmayan ortamda. |
| `GET /auth/callback` | Supabase kod değişimi ve `safePath` yönlendirmesi | Çalışıyor |

---

## 5. Paket fiyatlarında çift kaynak (`lib/catalog.ts` ve `package_versions`)

**Ziyaretçinin gördüğü kaynak:** `lib/catalog.ts`. Şu sayfalar buradan besleniyor: `/`, `/paketler`, `/ogrenci-koclugu`, `/davranis-egitimi`, `/testler`, `/odeme/[key]`, `/panel/egitimlerim`.

| Paket | Fiyat |
|---|---|
| ogrenci-aylik | 15.000 TL / ay |
| ogrenci-tam | 150.000 TL, süre belirtilmemiş |
| davranis-4 | 15.000 TL / ay |
| davranis-8 | 25.000 TL / ay |
| testler | 750 TL |

**Satın alınan kaynak:** `package_versions`. Şu sayfalar buradan besleniyor: `/panel/ailem`, `/satin-al/[version]`, `/panel/yonetici`.

- Geçişlerde **hiç başlangıç verisi yok**. Yönetici paneldeki "Paket ekle" formuyla elle girilmesi gerekiyor.
- İki kaynak arasında otomatik eşitleme ya da tutarlılık kontrolü yok.

**Sonuçlar:**

1. Ziyaretçi /paketler'de bir fiyat görüp panelde farklı bir fiyatla karşılaşabilir. Bu tüketici mevzuatı ve güven sorunu doğurur.
2. Kapsam iki kaynakta farklı ifade ediliyor:
   - catalog.ts: "4 öğrenci + 3 veli + 1 ortak görüşme / ay".
   - package_versions: tek bir `session_count` ve `validity_days`.
   - Görüşme türlerinin dağılımı sistemde zorlanmıyor; koç 8 hakkın hepsini "öğrenci görüşmesi" olarak planlayabilir.
3. `has_access()` test erişimini sabit anahtarlara (`ogrenci-aylik`, `ogrenci-tam`) bağlıyor. Yönetici paket anahtarını farklı yazarsa koçluk paketi alan aileye testler açılmaz.
4. `/panel/egitimlerim` ödenmiş siparişin türünü `productByKey(product_key)` ile catalog.ts'ten çıkarıyor; anahtar catalog.ts'te yoksa yanlış etiket gösteriyor.

**Öneri** (iş kararı gerekiyor):

- Tek kaynak `package_versions` olsun.
- Herkese açık sayfalar aktif sürümleri sunucuda okusun (RLS'te `package_versions` ve `packages` için anonim okuma politikası gerekir).
- Fiyat ve kapsam bilgisi catalog.ts'ten kaldırılsın; catalog.ts yalnızca pazarlama metni ve `key` eşlemesi tutsun.
- Geçişe kadar en azından yayından önce iki kaynağın elle eşitlendiğini gösteren bir kontrol listesi maddesi eklensin.

---

## 6. Özel inceleme konuları

### 6.1 `/demo` ve `isDemoEmail` (lib/demo.ts)

- **Varsayılan açık:** `demoEnabled = DEMO_MODE !== "off"`. Değişken unutulursa canlıda da açık kalır. Bu yaklaşım güvenli tarafta değil; tersine çevrilmeli: yalnızca `DEMO_MODE=on` iken açık.
- **Şifreler kaynak kodda** (`lib/demo.ts:8-12`). Depo erişimi olan herkes canlı veritabanındaki ortak hesaplara girebilir.
- **Gerçek veritabanını kullanıyor.** Demo kullanıcılar gerçek tablolara yazıyor ve paylaşılan hesapta başkalarının girdiği veriyi görüyor (KVKK). `isDemoEmail` yalnızca panelde sarı uyarı bandı göstermek için kullanılıyor (`app/panel/layout.tsx:57`). Demo hesabın satın alma, davet ya da deneyim paylaşımı yapmasını engelleyen bir kontrol yok.
- **Demo "Yönetici" hesabı MFA ile kırılıyor.** Hesabın profil rolü `yonetim`, `/panel` ise aal2 istiyor. İlk ziyaretçi ortak hesaba kendi telefonuyla TOTP kuruyor; ondan sonra kimse giremiyor.
- **Demo içeriği eski:**
  - "Satın alınmış bir eğitimin dersleri" deniyor, oysa `COURSES` boş.
  - "Elif'in paylaştığı mizaç sonucu" eski `parent_id` bağına dayanıyor.
  - Demo velinin `guardian_links` kaydı yok, bu yüzden `/panel/ailem` boş.
  - Yeni koç ve yönetici ekranları demoda hiç yok.
- `/giris` ve `/kayit` sayfaları demo kapalıyken de `/demo` bağlantısı gösteriyor ve bağlantı 404'e düşüyor.

**Öneri:** Demo yayından önce kaldırılmalı. Gerekiyorsa yalnızca ayrı bir Supabase projesinde, kurgusal veriyle ve yeni modele göre yeniden kurulmalı.

### 6.2 `/testler` ve eski `/odeme/[key]` akışı

- `/testler` satın alma düğmesi `/odeme/testler` sayfasına gidiyor. Bu eski `startCheckout` akışı:
  - Fiyatı (750 TL) catalog.ts'ten alıyor.
  - Siparişe `student_id` yazmıyor.
  - Ödeme ortamını kontrol etmiyor.
- **Kırık halka:** veli testleri satın alınca `has_access()` yalnızca `user_id = auth.uid()` ya da `student_id = auth.uid()` koşuluna bakıyor. Çocuk kendi hesabıyla girdiğinde erişimi olmuyor. Oysa sayfa "Veli satın aldığında, hesabına bağlı öğrenci testleri kendi hesabıyla çözebilir" diyor (`app/testler/page.tsx:39`).
- `app/testler/page.tsx:39` olmayan paket adlarından söz ediyor: "Keşif, Gelişim ve Aile Programı".
- `app/testler/page.tsx:56` "Fiyatı görmek için üye olun" diyor, oysa fiyat /paketler'de herkese açık.
- `/paketler` "Testler koçluk paketlerine dahildir" diyor; `has_access` ise yalnızca öğrenci koçluğu anahtarlarını sayıyor, davranış eğitimi paketlerini saymıyor.
- `app/odeme/[key]/page.tsx:91` "Kredi kartına 6 taksite kadar" diyor, iyzico çağrısı ise `enabledInstallments: [1]` (`lib/iyzico.ts`). Bu yanıltıcı bilgi.
- `/odeme/ogrenci-aylik` gibi koçluk anahtarlarıyla da form açılıyor; kullanıcı TC kimlik ve adres yazıp gönderdikten sonra "Paketler panelden satın alınır" hatası alıyor.
- iyzico hazır değilken "havale ile ödeyin, erişiminiz hemen açılır" deniyor, ama `grantAccess` kapalı olduğu için erişim açılamaz.

**Öneri:**

- Test ürünü de `package_versions` (kind=test) ile `/satin-al` akışına taşınsın.
- `/odeme/[key]` sayfası `/paketler`'e yönlendirilsin.
- Ya da işletme testleri ayrıca satmamaya karar verirse satın alma kutusu kaldırılsın.

### 6.3 `/panel/egitimlerim`

- Menüde yok ve hiçbir yerden bağlantı verilmiyor; URL'yi bilen açabiliyor.
- Başlığı "Paketlerim". Veli ve öğrencinin tüm ödenmiş siparişlerini catalog.ts etiketleriyle listeliyor ve "Koçunuz sizinle iletişime geçecek" diyor. Kalan hak ve bitiş tarihi göstermiyor.
- `?odeme=` sorgu parametresi eski ödeme dönüşünden kalma; yeni dönüş `/panel/odeme?durum=` kullanıyor.
- **Öneri:** sayfa silinsin ya da `/panel/ailem`'e yönlendirilsin.

### 6.4 `/panel/cocugum` (eski veli paylaşımları)

- Çocukları `profiles.parent_id` ile buluyor. Yeni modelde veli bağı `guardian_links` üzerinden kuruluyor ve `link_parent` kapatılmış.
- Yeni davetle bağlanan veli burada "Hesabınıza bağlı öğrenci yok. Çocuğunuz kendi panelindeki Hesabım sayfasından sizin e-postanızı yazarak bağlantı kurabilir." mesajını görüyor. Bu yol kapalı; çocuk denediğinde "Bağlantı kurulamadı." alıyor. Çıkmaz.
- **Gizlilik çelişkisi:** eski `parent_id` bağları (doğrulamasız kurulmuş olanlar) canlı veride duruyorsa, o veliler paylaşılan test ve deneme sonuçlarını görmeye devam ediyor. Yeni modelin "işletme doğrular" ilkesiyle çelişiyor.
- Menüde "Çocuğum ve paketler" ile "Çocuğumun paylaştıkları" yan yana duruyor; iki ayrı veli modeli aynı kullanıcıya gösteriliyor.
- **Öneri (iş kararı):**
  - Test ve deneme paylaşımı `guardian_links` (aktif, reşitse izinli) üzerinden okunsun ve `/panel/ailem`'e bir sekme olarak eklensin.
  - `parent_id` bağları geçişte ya `guardian_links`'e (işletme onayıyla) taşınsın ya da kaldırılsın.
  - `/panel/hesap`'taki "Velimi bağla" formu ve `/panel` özetindeki ilgili adım kaldırılsın.

### 6.5 İletişim ve randevu formu

Gereksiz öğrenci bilgisi istenmiyor; çocuğun adı, yaşı, okulu ya da sağlık bilgisi alanı yok. Önerilenler:

- (a) "Notunuz" alanına "Sağlık, tanı ya da ilaç bilgisi yazmayın; bunları görüşmede konuşuruz" ipucu eklensin.
- (b) "Kimin için?" alanının (Veli/Öğrenci) amaca gerçekten gerekli olup olmadığına karar verilsin.
- (c) Takvimdeki gün düğmelerinin erişilebilir adı yalnızca "22 3 boş"; ay bilgisi ve `aria-pressed` eksik (`components/AppointmentCalendar.tsx:76`).

### 6.6 Diğer çakışmalar

- **İki yönetici kavramı:**
  - Eski yönetim paneli (`/panel/yonetim/*`: randevular, blog, deneyimler, ayarlar) `profiles.role='yonetim'` istiyor.
  - Yeni yönetici paneli `user_roles.admin` istiyor.
  - `adminGrantRole` ile yönetici yapılan bir kişi randevu taleplerini ve blogu göremiyor.
  - Profil rolü `yonetim` olan biri ise `/panel/yonetici`'yi göremiyor.
- **Koç ve yönetici hesapları "Veli paneli" görüyor.** Kayıtla yalnızca öğrenci ya da veli olunabiliyor ve `handle_new_user` varsayılanı `veli`. Koç rolü verilen kişi:
  - menüde veli maddelerini görüyor ("Çocuğum ve paketler", "Davranış programı"…),
  - kenar çubuğunda "Veli paneli" etiketini görüyor (`app/panel/layout.tsx:9,29-32`).
- **Koç not sistemi ikiye bölünmüş:**
  - Eski yönetim ekranı (`/panel/yonetim/ogrenciler/[id]`) `gorusmeler` ve `koc_notlari`'na yazıyor; bunlar öğrenci ve veli özetinde (`/panel`) görünüyor.
  - Yeni koç ekranı `sessions` ve `notes`'a yazıyor; bunlar `/panel/seanslarim` ve `/panel/ailem`'de görünüyor.
  - Aynı aile iki farklı yerde iki farklı not akışı görüyor.

---

## 7. Dış servisler

| Servis | Nerede | Not |
|---|---|---|
| Supabase (Auth, Postgres, Storage, MFA) | lib/supabase/*, middleware | Temel altyapı. |
| iyzico Checkout Form | lib/iyzico.ts, platform-actions, actions, api/odeme/sonuc | Varsayılan `sandbox-api.iyzipay.com`. Tek çekim. Sandbox testi henüz yapılmadı. |
| Resend (e-posta) | lib/email.ts | Yalnızca randevu bildirimi ve eski paylaşım. **Davet, satın alma onayı ve seans hatırlatma e-postası yok.** Anahtar yoksa sessizce atlanıyor. |
| WhatsApp (`wa.me` bağlantıları) | lib/site.ts, WhatsAppFab, iletisim, odeme/[key] | `SITE.whatsapp`, `phone`, `email`, `address` hâlâ TODO yer tutucu (`lib/site.ts`). |
| Google Fonts (Poppins, Inter) | app/layout.tsx | Ziyaretçinin IP adresi Google'a gidiyor (KVKK yurt dışı aktarım). `next/font/google` ile kendi sunucudan verilmesi önerilir; CSP'den `fonts.googleapis.com` da çıkarılabilir. |
| Pexels görselleri | lib/photos.ts, next/image | `next/image` üzerinden optimize ediliyor. CSP ve `remotePatterns` içinde Unsplash da izinli ama kullanılmıyor. |
| YouTube (nocookie) / Vimeo gömme | lib/video.ts, VideoPlayer | Tanıtım videosu ve deneyim videoları. CSP `frame-src` uyumlu. |
| Görüşme bağlantıları (Meet/Zoom) | koç seans formu | Yalnızca https bağlantısı saklanıyor. |

---

## 8. Kullanıcı yolculukları ve kırık halkalar

### 8.1 Ziyaretçi

1. Ana sayfa → "Şeffaf paketler, net fiyatlar" (catalog.ts) → `/paketler`.
2. Paket kartı → "Ücretsiz ön görüşmeyle başla" → `/iletisim`.
3. Takvimden gün ve saat seçer, ad ve telefon girer → `appointments`. Varsa yöneticiye e-posta, ziyaretçiye onay e-postası gider.
4. Teşekkür ekranı.

Kırık ve eksik halkalar:

- Fiyatların satın alma kaynağıyla eşitliği garanti değil (§5).
- "Tam paket"in süresi yazmıyor (§9).
- İletişim bilgileri yer tutucu (`0 (5XX) XXX XX XX`).
- Yasal metinler taslak.
- `/testler` üye olmayana "fiyatı görmek için üye olun" diyor, ama fiyat /paketler'de açık.

### 8.2 Veli

1. Ön görüşme yapılır. İşletme veliden kendi kendine `/kayit` ile veli hesabı açmasını ister (yönetici hesap açamaz).
2. Yönetici `/panel/yonetici`'de öğrenciyi seçer, velinin e-postasını yazar, doğrulama notunu girer ve davet bağlantısı oluşturur.
3. Bağlantıyı **elle** (WhatsApp ya da e-postayla) veliye iletir.
4. Veli `/davet/[token]` → giriş ya da kayıt → "Daveti kabul et" → `/panel/ailem`.
5. Veli `/panel/ailem` → "Paket satın al" → `/satin-al/[version]?ogrenci=` → fatura bilgisi ve iki onay → iyzico → `/api/odeme/sonuc` → `/panel/odeme?durum=tamam`.
6. `/panel/ailem`'de kalan hak, seanslar (izin varsa) ve koç özetleri görünür.

Kırık ve eksik halkalar:

- Adım 2'den önce **öğrencinin de hesap açmış olması gerekiyor**. Yönetici yalnızca `role='ogrenci'` profilleri seçebiliyor; çocuk kayıt olmadan veli davet edilemiyor.
- **Davranış eğitimi** (ebeveyne yönelik, örn. 5 yaşında çocuk) için de satın alma bir "öğrenci" profiline bağlı. Küçük çocuğun hesabı olmayacağı için akış kırık. Ya "veli kendisi için" alıcı türü ya da hesapsız çocuk kaydı gerekiyor.
- Adım 3 elle yapılıyor; e-posta gönderimi yok. Bağlantı yalnızca bir kez gösteriliyor ve sitedeki kopyalama engeli (CopyGuard) yüzünden **kopyalanamıyor** (bulgu E-01).
- `/paketler` "Panelden satın al" düğmesi giriş yapmış herkesi `/panel/ailem`'e götürüyor. Öğrenci, koç ya da bağsız veli boş bir sayfa görüyor (`components/PackageCard.tsx:66`).
- `package_versions` boşsa "Paket satın al" başlığının altı bomboş.
- `/panel` özetinde ve `/panel/cocugum`'da eski "çocuğunuz sizi e-postayla bağlasın" yönlendirmesi var (çıkmaz).
- Ödeme sonrası e-posta ya da fatura bilgisi yok. İade süreci iyzico panelinden elle yapılıyor ve iade metni taslak.
- `/satin-al/[version]` sayfasında `?ogrenci=` yoksa veli kendi adını "Öğrenci" olarak görüyor ve gönderince "yetkiniz yok" hatası alıyor (`app/satin-al/[version]/page.tsx:18`).

### 8.3 Öğrenci

1. `/kayit` (öğrenci) → e-posta doğrulaması → `/panel` özeti (testler, formlar, denemeler, eski koç notları).
2. `/panel/seanslarim`: kalan hak, yaklaşan seanslar ("Görüşmeye katıl" bağlantısı), görevler ("Tamamladım"), koç geri bildirimleri. Reşitse veli izni aç/kapa.

Kırık ve eksik halkalar:

- `/panel` özeti yeni seansları ve görevleri göstermiyor; "Sıradaki adımların" listesinde kapalı "velinle bağla" adımı var.
- Reşit öğrencinin kendi adına satın alması veritabanında destekleniyor (`buyer_relation='kendisi'`), ama arayüzde bağlantı yok.
- Doğum tarihi girilmemişse reşit öğrenci reşit sayılmıyor; veli izni bölümü görünmüyor.
- Seans hatırlatma bildirimi yok.
- Testler: veli satın aldıysa çocuk erişemiyor (§6.2).

### 8.4 Koç

1. `/kayit` ile (veli olarak!) hesap açar. Yönetici e-postayla koç rolü verir.
2. İlk girişte `/panel/guvenlik` → TOTP kurulumu → `/panel/koc`.
3. Atanmış öğrenciler ve kalan haklar → `/panel/koc/[id]`: seans planla (1 hak düşer), seansı yapıldı / katılmadı / iptal olarak işaretle, görev ekle, taslak not yaz, önizle, paylaş.

Kırık ve eksik halkalar:

- Koç kenar çubuğunda "Veli paneli" etiketini ve veli menüsünü görüyor.
- MFA kurtarma yöntemi yok; telefon kaybolursa yönetici müdahalesi gerekiyor ve bunun için bir ekran yok.
- İptal süresi her zaman 24 saat gösteriliyor, çünkü `app_config` koça kapalı (`app/panel/koc/[id]/page.tsx:25`).
- "Yapıldı / İptal / Paylaş / Sil" düğmeleri hata olursa sessiz kalıyor.
- Görev ve not listelerinde boş durum mesajı yok.
- Öğrenciye ya da veliye seans bildirimi gitmiyor.
- Eski koç formları (`/panel/formlar` "Koç formu doldur") yalnızca `yonetim` profil rolüne açık; yeni koç rolüyle erişilemiyor.

### 8.5 Yönetici

1. İlk yönetici `bootstrap_first_admin` ile (servis anahtarıyla, kurulum adımı) atanır.
2. `/panel/yonetici`: veli daveti, doğum tarihi, koç atama, roller, paket sürümü yayınlama, sipariş tablosu, işlem kaydı.
3. Randevu talepleri, blog, deneyimler ve site ayarları eski `/panel/yonetim/*` altında.

Kırık ve eksik halkalar:

- İki yönetici kavramı var (§6.6). Randevu talebi yeni yöneticiye görünmüyor.
- Tek uzun sayfada 7 bölüm var ve bölümler arası gezinme yok.
- Öğrenci listesi `<select>` olduğu için arama yok; kayıt sayısı arttıkça kullanılamaz hale gelir.
- Fiyat ayrıştırma hatası var (§4.2) ve yayınlamadan önce önizleme ya da onay yok.
- "Siparişler ve erişim" sayfasında ölü "Erişimi aç" formu duruyor.
- Davet bağlantısı kopyalanamıyor (E-01).
- İşlem kaydı 40 satırla sınırlı ve sayfalama yok.

---

## 9. Paketlerin ziyaretçiye gösterimi (`/paketler`)

| Bilgi | Görünüyor mu? | Not |
|---|---|---|
| Kapsam | Kısmen | Görüşme sayıları yazıyor ("4 öğrenci, 3 veli, 1 ortak"). Bir görüşmenin **süresi (dakika)** hiçbir yerde yazmıyor; koç formunda 30–60 dakika seçilebiliyor. Görüşmenin yüz yüze mi çevrim içi mi olduğu yazmıyor. "Hedef belirleme ve haftalık takip"in neyi kapsadığı (mesaj desteği var mı?) belirsiz. |
| Ücret | Evet | Büyük puntoyla yazıyor. **KDV dahil olup olmadığı yazmıyor** (yalnızca eski `/odeme/[key]` sayfası "KDV dahildir" diyor). Taksit bilgisi yok, olması gerekip gerekmediği ayrı bir karar. |
| Süre | Kısmen | Aylık paketlerde "/ ay" yazıyor. **"Tam paket" (150.000 TL) için süre hiç yok**: kaç ay, hangi döneme kadar? Kart "Her ay 4 öğrenci görüşmesi…" diyor ama kaç ay olduğu belli değil. Bu, fiyatın en büyük belirsizliği. |
| Seans sayısı | Evet (metin olarak) | Toplam hak sayısı ve geçerlilik süresi (gün) ziyaretçiye gösterilmiyor; yalnızca panelde (`package_versions`) var. Kullanılmayan hakların ay sonunda yanıp yanmadığı yazmıyor. |
| Koşullar | Hayır | İptal ve erteleme (24 saat kuralı), iade, cayma, otomatik yenileme olup olmadığı, ödeme şekli (peşin, tek çekim) kartta yok. Yalnızca satın alma sayfasında kapalı bir `<details>` içinde ve yasal sayfalarda var; yasal sayfalar da taslak. |
| Kim için | Kısmen | Öğrenci koçluğunda yaş ya da sınıf aralığı yok. Davranış eğitiminde çocuğun yaş aralığı yok. |
| Testler | Çelişkili | "Koçluk paketlerine dahildir" deniyor ama erişim kuralı yalnızca öğrenci koçluğu anahtarlarını sayıyor. Davranış eğitimine dahil değil, bu da sayfada belirtilmiyor. |
| Satın alma yolu | Kısmen | "Ön görüşmede bilgiler doğrulandıktan sonra panelden satın alınır" açıklaması iyi. Ancak giriş yapmış kullanıcıyı rolüne bakmadan `/panel/ailem`'e yolluyor. |

Eksikler. Fiyatlara dokunulmadı; yalnızca işletmenin vermesi gereken bilgiler listelendi:

1. "Tam paket"in süresi ya da ay sayısı ve toplam seans sayısı.
2. Bir görüşmenin süresi (dakika) ve şekli (çevrim içi / yüz yüze).
3. "KDV dahil" ibaresi.
4. Hak geçerlilik süresi ve kullanılmayan hakların durumu.
5. İptal ve erteleme kuralının kısa özeti (24 saat) ve iade koşulları sayfasına bağlantı.
6. Davranış eğitiminde 4 ve 8 görüşmenin süresi; veli yanında çocuğun da katılıp katılmadığı.
7. Testlerin hangi paketlere dahil olduğunun netleşmesi.
8. Hedef yaş ve sınıf aralığı.
9. Bütün bunların catalog.ts yerine `package_versions` (`summary` / `terms`) ile tek kaynaktan gelmesi.

---

## 10. Erişilebilirlik ve mobil bulguları

Kontrast oranları `app/theme.css` değerleriyle WCAG 2.x formülüyle hesaplandı. AA sınırları: normal metin 4,5:1; büyük metin ve arayüz bileşenleri 3:1.

| Renk çifti | Kontrast |
|---|---|
| `--action`/`--accent` (232 119 46) üzerinde `--bg` | 2,71:1 |
| `--action` üzerinde `--paper` | 2,95:1 |
| `--action` üzerinde `--blush` | 2,54:1 |
| `--line` (228 224 216) üzerinde `--bg` | 1,21:1 |
| `--leaf` (180 82 26) üzerinde `--bg` | 4,63:1 |
| `--leaf` üzerinde `--paper` | 5,05:1 |
| `--leaf` üzerinde `--blush` | 4,34:1 |
| 166 74 20 üzerinde `--bg` | 5,34:1 |
| `--ink` (%60 opaklık) üzerinde `--bg` | 3,88:1 |
| `--muted` (%60 opaklık) üzerinde `--bg` | 2,84:1 |
| beyaz üzerinde `--accent` | 2,95:1 |
| `--ink` üzerinde `--action` (btn-primary) | 4,83:1, geçiyor |
| `--muted` üzerinde `--bg` | 7,28:1, geçiyor |

| No | Dosya:satır | Sorun | Önerilen düzeltme | Öncelik |
|---|---|---|---|---|
| E-01 | components/CopyGuard.tsx:11-17 + app/globals.css:13-15 + components/ActionForm.tsx:25 | Kopyalama, seçme, Ctrl+A/C/P ve sağ tık site genelinde engelli. Yönetici tek kez gösterilen **davet bağlantısını kopyalayamıyor**. MFA kurulumundaki elle girilecek anahtar (`Mfa.tsx:45`) kopyalanamıyor. Ekran büyüteci, çeviri ve okuma araçları kullananlar engelleniyor (WCAG 1.3/2.1 ruhuna aykırı). | En az `/panel`, `/davet`, `/satin-al` yollarında CopyGuard kapatılsın: `layout.tsx`'te `CopyGuard`'ı yalnızca pazarlama sayfalarında render edin ya da `CopyGuard` içinde `if (location.pathname.startsWith("/panel")) return;` ekleyin. `globals.css`'te `user-select:none` kaldırılsın ya da `.protect` sınıfına taşınsın. ActionForm:25 `<p>` yerine `<input readOnly value={state.data} className="input font-mono" onFocus={e=>e.currentTarget.select()} />` ve yanına `navigator.clipboard.writeText` çağıran "Bağlantıyı kopyala" düğmesi konulsun. | Yüksek |
| E-02 | components/Fields.tsx:5,8,14,17,23,25 + app/panel/yonetici/page.tsx:55,56,79,90,108 | Alan kimliği `f-${name}` olarak üretiliyor. Aynı sayfadaki birden çok formda `student` (3 kez) ve `email` (2 kez) adları **yinelenen id** oluşturuyor. Sonraki formlardaki `<label htmlFor>` ilk formdaki alanı gösteriyor: etikete tıklayınca başka formun alanı odaklanıyor ve ekran okuyucu ikinci ile üçüncü alanları etiketsiz okuyor. | `Fields.tsx`'te `const id = useId()` kullanın (bileşen sunucuda da çalışır; React 19 `useId` sunucu bileşeninde de geçerli) ya da `id?: string` prop'u ekleyip yoksa `f-${name}-${useId()}` üretin. Etiket zaten sarmaladığı için `htmlFor` tamamen kaldırılabilir. | Yüksek |
| E-03 | components/platform/Buttons.tsx:8 + app/platform-actions.ts:38,46,59,131,134,155,157,161,162 | `ActButton` sonucu hiç kontrol etmiyor ve işlemler RPC hatasını yutuyor. "İptal", "Yapıldı", "Paylaş", "Kaldır" başarısız olsa da kullanıcı hiçbir mesaj görmüyor. `run()` istisna atarsa `error.tsx` olmadığı için Next'in varsayılan hata ekranı açılıyor. | İşlemler `Promise<{ error?: string }>` döndürsün: `const { error } = await rpc(...); return error ? { error: friendly(error) } : {}`. `ActButton`'da `const [err,setErr]=useState("")`; `start(async()=>{ const r = await run(); if (r?.error) setErr(r.error); })`. Düğmenin yanına `<span role="alert">{err}</span>` konsun ve `run` çağrısı `try/catch` ile sarılsın. | Yüksek |
| E-04 | components/platform/Buttons.tsx:8 | `window.confirm` mobil uygulama içi tarayıcılarda (Instagram, WhatsApp web görünümü) bastırılabiliyor: `false` dönüyor ve düğme sessizce hiçbir şey yapmıyor. Görsel dille uyumsuz; metin uzun olunca okunması zor. | `<dialog>` tabanlı küçük bir onay bileşeni yazın: `ref.current.showModal()`, içinde `<h2>` olarak soru, "Vazgeç" (`autoFocus`) ve "Evet, devam et" düğmeleri; `onClose` ile odak tetikleyen düğmeye geri dönsün. Ya da satır içi iki adımlı onay: ilk tıklamada düğme metni "Emin misiniz? Tekrar tıklayın" olsun ve 5 saniye sonra sıfırlansın. | Yüksek |
| E-05 | app/globals.css:45 (`.input`) | `outline-none` odak halkasını kaldırıyor. Odak yalnızca kenarlık rengi `--action` ile gösteriliyor, kontrastı 2,71:1 (<3:1, WCAG 2.4.7/1.4.11). Normal kenarlık `--line` 1,21:1, alan sınırı neredeyse görünmüyor. | `.input { @apply ... border-[rgb(var(--muted)/0.7)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink))] }`. `outline-none` silinsin. Kenarlık için en az `ink/60` (3,88:1) kullanılsın. | Yüksek |
| E-06 | app/globals.css:25 | Genel `:focus-visible` halkası `--accent` rengiyle çiziliyor: `--bg` üzerinde 2,71:1, `--paper` üzerinde 2,95:1 (<3:1). | `outline: 3px solid rgb(var(--ink)); box-shadow: 0 0 0 5px rgb(var(--bg));` (çift halka; koyu zeminde de görünür). Ya da yeni bir `--focus: 166 74 20` değişkeni tanımlanıp kullanılsın (5,34:1). | Yüksek |
| E-07 | app/panel/koc/[id]/page.tsx:59; components/AuthForms.tsx:35,94; app/giris/page.tsx:12; app/kayit/page.tsx:14; app/panel/page.tsx:119,125; app/deneyimler/page.tsx:22 | `text-action` / `text-accent` metin bağlantıları açık zeminde 2,5–2,95:1 (AA 4,5:1 gerekir). | `theme.css`'e `--action-text: 166 74 20;` ekleyin, `tailwind.config.ts`'e `actionText` rengini tanımlayın ve bu bağlantılarda `text-action` yerine `text-actionText underline` kullanın. Alternatif olarak `text-leaf` (4,63:1; blush üzerinde 4,34 olduğu için blush zeminde kullanılmasın). | Orta |
| E-08 | app/satin-al/[version]/page.tsx:26; app/panel/layout.tsx:50; app/globals.css:37 (`.eyebrow`) | `.eyebrow` `text-accent` küçük kalın metin, 2,71:1. | `.eyebrow`'da `text-accent` yerine yukarıdaki `--action-text` ya da `text-leaf` kullanılsın. Koyu zeminde (ana sayfa) `text-accent` kalabilir (ink üzerinde 4,83:1). | Orta |
| E-09 | components/PanelNav.tsx:14 | Rozet `bg-accent text-white`, 2,95:1. Sayı tek başına okunuyor ("Bildirimler 3"); ne olduğu belirsiz. | `className="chip bg-ink text-bg"` ve `<span className="sr-only"> okunmamış</span>` eklensin. | Orta |
| E-10 | components/PanelNav.tsx:12 | Etkin menü öğesinde `aria-current="page"` yok; etkin olduğu yalnızca renkle belli. | `aria-current={on ? "page" : undefined}` eklensin. | Orta |
| E-11 | components/PanelNav.tsx:8 + app/panel/layout.tsx:40-45 | Mobilde menü yatay kaydırmalı tek şerit ve kaydırılabildiğine dair ipucu yok. Koç ve eski yönetim rolü birlikte olan kullanıcıda 14 öğe var; çoğu ekran dışında kalıyor. | Mobilde `<details>` ile "Menü" açılır listesi ya da `grid grid-cols-2 gap-2` iki sütunlu ızgara kullanın; en azından sağ kenara `mask-image: linear-gradient(to right, black 85%, transparent)` uygulanarak kaydırma ipucu verilsin. Rollere göre menü sadeleştirilsin (§6.6). | Orta |
| E-12 | components/ActionForm.tsx:16-26 (ve AppointmentForm) | React 19'da `<form action={fn}>` işlem bitince denetimsiz alanları sıfırlıyor. **Hata dönüşünde de** kullanıcının yazdıkları (ör. satın almada TC kimlik, adres; davet formu) siliniyor olabilir. Tarayıcıda doğrulanmalı. | Hata durumunda gönderilen değerler `state.values` olarak döndürülsün ve `defaultValue={state?.values?.[name]}` ile geri doldurulsun. Ya da `onSubmit={e=>{e.preventDefault(); startTransition(()=>formAction(new FormData(e.currentTarget)))}}` ile otomatik sıfırlama devre dışı bırakılsın; `resetOnOk` mantığı korunur. | Yüksek |
| E-13 | components/Fields.tsx:21-28 + app/panel/yonetici/page.tsx:55,79,89,90; app/panel/koc/[id]/page.tsx:99 | `Select`'te boş seçenek yok: `required` işe yaramıyor ve ilk öğrenci ya da koç **önceden seçili** geliyor. Yönetici yanlış öğrenciye davet ya da atama yapabilir. Liste boşsa (koç yoksa) form boş değer gönderiyor. | `Select`'e `placeholder?: string` prop'u eklensin: `{placeholder && <option value="">{placeholder}</option>}`, `defaultValue={defaultValue ?? (placeholder ? "" : undefined)}`. Yönetici formlarında `placeholder="Öğrenci seçin"`. Seçenek yoksa form yerine `<Empty>` gösterilsin. | Yüksek |
| E-14 | app/panel/koc/[id]/page.tsx:25,31,53,66 | `app_config` yalnızca yöneticiye okunur (`ek_kurallar.sql` `ayar_oku`). Koç için `cfg` null dönüyor ve iptal süresi her zaman 24 saat gösteriliyor. Ayar değişirse koça yanlış "hak geri döner/düşer" uyarısı çıkar. | `credit_summary` gibi `security definer` bir `public.cancel_free_hours()` fonksiyonu eklenip sayfada `rpc` ile okunsun. Ya da onay metni sunucu işleminden (`cancel_session` sonucu) dönsün. | Orta |
| E-15 | app/panel/yonetici/page.tsx:152-165 | Tabloda `overflow-x-auto` var ama `min-w` yok. 375 px genişlikte 6 sütun sıkışıyor, tarih ve ad satırları 3–4 satıra kırılıyor. Başlıklarda `scope` ve tabloda `<caption>` yok. | `<table className="w-full min-w-[720px] text-left">`, `<caption className="sr-only">Son 30 paket siparişi</caption>`, `<th scope="col">`. Mobilde `md:hidden` kart listesi (`<ul>` içinde tarih · paket · tutar · durum) daha iyi olur. | Orta |
| E-16 | app/panel/yonetici/page.tsx:139 + app/platform-actions.ts:62 | Fiyat alanında biçim ipucu yok. Ayrıştırma bütün noktaları sildiği için "15000.50" yazılırsa 1.500.050 TL kaydedilir; yayınlamadan önce onay da yok. | Input'a `hint="Örn. 15.000 ya da 15000,50 (kuruş için virgül)"` ve `pattern="^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$"` eklensin. Sunucuda `/^\d{1,3}(\.\d{3})+(,\d+)?$/` biçiminde değilse noktayı ondalık sayın. Gönder düğmesi `ActButton` benzeri bir onayla "X TL, N seans, G gün yayınlansın mı?" diye sorsun. | Yüksek |
| E-17 | app/actions.ts:392,409 | `"Görüşme kaydedilemedi: " + error.message` teknik veritabanı mesajını (kural adı, sütun) kullanıcıya gösteriyor. | `friendly(error, "Görüşme kaydedilemedi.")` kullanılsın; ayrıntı yalnızca `console.error` ile sunucu günlüğüne yazılsın. | Orta |
| E-18 | app/actions.ts:284 | "Ödeme altyapısı yapılandırılmamış (SUPABASE_SERVICE_ROLE_KEY)" mesajı yapılandırma değişkeninin adını ziyaretçiye gösteriyor. | "Online ödeme şu anda kullanılamıyor. Lütfen bizimle iletişime geçin." (platform-actions'taki metinle aynı). | Düşük |
| E-19 | components/platform/Buttons.tsx:9 | Bekleme sırasında düğme metni "…" oluyor: ekran okuyucu bir şey okumuyor ve düğme genişliği değişiyor. | `aria-busy={pending}`; metin `{pending ? "İşleniyor…" : children}` olsun ya da çocuklar korunup yanına `<span aria-hidden>…</span>` eklensin. Kapsayıcıya `aria-live="polite"`. | Düşük |
| E-20 | app/panel/seanslarim/page.tsx:48 | Tamamlanan görev `opacity-60`: muted metin 2,84:1, ink metin 3,88:1 (normal metin için <4,5). "✓" tek başına durum bildiriyor. | `opacity-60` kaldırılsın; `line-through text-muted` (7,28:1) ve görünür `<span className="chip bg-sage">Tamamlandı</span>` kullanılsın. "✓" `aria-hidden` olsun. | Orta |
| E-21 | app/panel/seanslarim/page.tsx:40; app/panel/koc/[id]/page.tsx:59; app/satin-al/[version]/page.tsx:53-54 | `target="_blank"` bağlantılarında yeni sekme uyarısı yok. Koç sayfasındaki bağlantı metni yalnızca "Bağlantı" (anlamsız). satin-al'daki yasal bağlantılarda `rel` yok. | `<span className="sr-only"> (yeni sekmede açılır)</span>` eklensin. Koç bağlantısı "Görüşme bağlantısını aç" olsun. `rel="noopener noreferrer"` eklensin. | Düşük |
| E-22 | app/panel/yonetici/page.tsx:65,96 | "↔" ve "→" işaretleri ekran okuyucuda "sol sağ ok" diye okunuyor. | `<span aria-hidden="true">↔</span><span className="sr-only">velisi:</span>` (benzeri "→ öğrenci:"). | Düşük |
| E-23 | app/panel/ailem/page.tsx:69-77 | `package_versions` boşken "Paket satın al" başlığının altı boş. Kartlarda süre, seans dağılımı ve KDV bilgisi yok; yalnızca "N seans · G gün geçerli". | `versions.length === 0 ? <Empty>Şu anda satışta paket yok. Bizimle iletişime geçin.</Empty> : …`. Kartta `v.summary` ve "KDV dahil" gösterilsin. | Orta |
| E-24 | app/panel/ailem/page.tsx:15-19 | Bağlı öğrenci yoksa boş durumda bir sonraki adım bağlantısı yok. | `<Empty>` içine `<Link href="/iletisim" className="btn-primary mt-4">Ön görüşme randevusu al</Link>` ve "Davet bağlantınızı aldıysanız açın" açıklaması eklensin. | Düşük |
| E-25 | app/satin-al/[version]/page.tsx:18-20 | `?ogrenci=` yoksa `studentId = me.id`: veli kendi adını "Öğrenci" olarak görüyor ve gönderince "yetkiniz yok" hatası alıyor. Yetki ön kontrolü yok. | Sayfada `guardian_can`/`is_adult` RPC ile kontrol yapılsın. Yetki yoksa formu göstermeden "Bu paketi kimin için aldığınızı seçin" ve `/panel/ailem` bağlantısı gösterilsin. | Orta |
| E-26 | app/satin-al/[version]/page.tsx:32-37 | Paket koşulları kapalı `<details>` içinde. "KDV dahil" ibaresi yok. Ödeme öncesi zorunlu bilgiler (cayma, iade) görünür değil. Görüşme süresi (dakika) yok. | `<details open>` kullanılsın ya da koşullar düz bölüm olarak gösterilsin. Fiyatın altına "KDV dahil, tek çekim" eklensin (işletme onayıyla). | Orta |
| E-27 | app/satin-al/[version]/page.tsx:46 | TC kimlik alanında neden istendiğine dair ipucu yok; `autoComplete` yok. | `hint="Fatura için iyzico tarafından zorunlu istenir; bizde saklanmaz."` (saklanmadığı doğrulanmalı), `autoComplete="off"`. | Düşük |
| E-28 | app/davet/[token]/page.tsx:15,23 | "72 saat" metni sabit (`app_config.invite_ttl_hours` ile çelişebilir). Yanlış hesapla girilmişse "farklı hesapla gir" seçeneği yok. | Süre metni RPC'den okunsun ya da genel yazılsın ("sınırlı süre"). `me` varken `<form action={signOut}><button className="btn-ghost">Başka hesapla gir</button></form>` eklensin. | Düşük |
| E-29 | app/panel/odeme/page.tsx:7-23 | "Bizimle iletişime geçin" deniyor ama bağlantı yok. Sonuç kutusunda `role="status"` yok. `durum` yoksa doğrudan alarm veren "hata" ekranı açılıyor. Hangi paket ve tutar olduğu gösterilmiyor. | `role="status"` eklensin. `whatsappLink`/`mailto:` bağlantısı konsun. `durum` yoksa `/panel`'e yönlendirilsin. Son siparişin başlığı ve tutarı `orders`'tan okunup gösterilsin. | Düşük |
| E-30 | components/platform/Mfa.tsx:36,52 | "Hazırlanıyor…" ve başlatma hatası `role` olmadan gösteriliyor. Hata kod alanına `aria-describedby` ile bağlı değil. Kurtarma yolu yok. | `<p role="status" aria-live="polite">`, hatada `role="alert"`, input'a `aria-invalid={!!err} aria-describedby="mfa-err"`. "Telefonumu kaybettim" için yöneticiye yazma bağlantısı eklensin. | Düşük |
| E-31 | components/Fields.tsx:6,24 | Zorunlu işareti `*` `text-accent` (2,71:1) ve ekran okuyucu "yıldız" okuyor. | `<span aria-hidden="true" className="text-[rgb(var(--action-text))]"> *</span>` kullanılsın. Form başına "* zorunlu alan" açıklaması eklensin. | Düşük |
| E-32 | components/Fields.tsx:12-19 + app/platform-actions.ts:148 | Textarea'ya `maxLength` geçmiyor; sunucu 4000 karakterden sonrasını **sessizce kesiyor** (koç notu, görev ayrıntısı). | `Textarea`'ya `...rest` (maxLength dahil) iletilsin. Koç notunda `maxLength={4000}` kullanılsın ve ipucuna "en fazla 4000 karakter" yazılsın. | Düşük |
| E-33 | app/panel/koc/[id]/page.tsx:86-90,103-116 | Görev ve not listelerinde boş durum yok. Planlama formunda `datetime-local` için `min` yok, geçmiş saat seçilebiliyor. | `<Empty>Henüz görev yok.</Empty>` eklensin. `min={new Date().toISOString().slice(0,16)}` (Türkiye saatine çevrilerek). | Düşük |
| E-34 | app/panel/yonetici/page.tsx (tamamı) | 7 bölümlü tek sayfa ve sayfa içi gezinme yok; mobilde çok uzun. | Başlığın altına `<nav aria-label="Bölümler">` içinde `#davet`, `#atama`, `#roller`, `#paketler`, `#siparisler`, `#kayit` çapa bağlantıları; bölümlere `id` verilsin. | Düşük |
| E-35 | app/ (tamamı) | `loading.tsx` ve `error.tsx` yok. Panel sayfaları 5–8 sorgu yapıyor; yavaş bağlantıda boş ekran, hata olursa varsayılan İngilizce Next hata ekranı çıkıyor. | `app/panel/loading.tsx` (iskelet kartlar, `aria-busy`) ve `app/panel/error.tsx` ("Bir sorun oluştu, sayfayı yenileyin" ve `reset()` düğmesi) eklensin. | Orta |
| E-36 | app/demo/page.tsx:33; app/odeme/simulasyon/[id]/page.tsx:24-25; app/panel/guvenlik/page.tsx:14 | Düz `<form>` düğmelerinde bekleme durumu yok; çift tıklamada çift gönderim. Simülasyonda `confirm_payment` tekrar korumalı; demo girişte çift oturum açma. | Küçük bir istemci bileşeni `SubmitButton` (`useFormStatus().pending` ile `disabled`) yazılıp bu üç yerde kullanılsın. | Düşük |
| E-37 | Tasarım tutarlılığı: app/panel/yonetici, koc/[id], ailem, seanslarim | Yeni sayfalar eski panelin `.card` (border + bg-bg + p-6) dili yerine `rounded-3xl bg-paper p-5` ve `rounded-2xl border border-line` karışımı kullanıyor. Başlıklar düz `h2 text-2xl`; vurgu rengi ve ikon yok. Eski panel (`/panel` özet) ve `/paketler` renkli `Stat` blokları, `.card`, `chip` ve `btn-sm` kullanıyor. Yeni sayfalarda `btn-sm` yerine `text-sm` ile tam boy düğme var. | Bölüm kapsayıcıları `.card` ile, satır listeleri ortak bir `<Row>` bileşeniyle verilsin. Küçük işlem düğmeleri `btn-ghost btn-sm` olsun. Durumlar (Planlandı, Tamamlandı, İptal) metin yerine `chip` (renk + metin) ile gösterilsin. Satın alma kartları `PackageCard` görünümünü (veritabanı verisiyle) yeniden kullansın. | Düşük |

---

## 11. Özet: yayından önce karar ya da iş gerektirenler

1. Fiyat ve kapsam için tek kaynak (`package_versions`). Herkese açık sayfalar buradan beslensin.
2. Eski akışların kapatılması:
   - `/odeme/[key]`
   - `/panel/egitimlerim`
   - `/panel/cocugum` ve `parent_id` paylaşımı
   - `linkParent`
   - `grantAccess` formu
   - `/demo` ve demo hesaplar
3. Tek yönetici kavramı (`user_roles.admin`). Eski `/panel/yonetim/*` ekranları buna bağlansın; koç ve yönetici hesabının "veli" görünümü düzeltilsin.
4. Davranış eğitimi satın alma modeli (çocuğun hesabı olmayan ebeveyn) ve reşit öğrenci satın alma ekranı.
5. Davet ve bildirim e-postaları. Kopyalama engelinin panelden kaldırılması.
6. §10'daki "Yüksek" öncelikli erişilebilirlik bulguları: E-01, E-02, E-03, E-04, E-05, E-06, E-12, E-13, E-16.
