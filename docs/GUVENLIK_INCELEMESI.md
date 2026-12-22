# Güvenlik ve mahremiyet incelemesi (platform-v2)

- **İnceleme tarihi:** 22.12.2026
- **Kapsam:** `platform-v2` dalının `main` (77755c7) ile farkı. Ayrıca bu farkı etkileyen eski dosyalar da incelendi: `lib/demo.ts`, `supabase/migrations/20261222120000_gorusmeler_koc_notlari.sql`, `app/actions.ts` içindeki eski akışlar.
- **Yöntem:** Kod okundu. Yerel test veritabanında (`KEEP=1 bash scripts/db-test.sh`, 12/12 test geçti) aşağıdaki "doğrulandı" işaretli senaryolar elle denendi. Denemelerde yalnızca kurgusal kayıtlar kullanıldı. İş bitince başlatılan sunucu durduruldu. Canlı sisteme, Supabase MCP'ye ya da dış hesaplara erişilmedi.
- **İncelenen sürüm:** İlk inceleme (bölüm 1-4) `8c71261` commit'ine göre yazıldı. Düzeltmeler `48387b9`, `f4399aa` ve `f004c5c` commit'leriyle geldi. Bu düzeltmelerin yeniden incelemesi **bölüm 0**'dadır (`git diff 8c71261 f004c5c`). Bölüm 1'deki tablo ilk durumu gösterir; güncel durum için bölüm 0'a bakın.
- **Bağımsızlık:** Bu belge kodu yazan kişiden bağımsız bir gözden geçirmedir. Hukuki konularda hüküm içermez. Bu konular avukata ya da mali müşavire sorulacak sorulara dönüştürüldü.

Önem dereceleri: **Kritik** = herhangi bir ziyaretçi ya da sıradan kullanıcı, çocuk verisine toplu erişebilir veya yetki yükseltebilir. **Yüksek** = belirli bir koşulda yetkisiz erişim olur ya da para alınıp hizmet verilmez. **Orta** = sınırlı bir zarar ya da mevzuat riski var. **Düşük** = sağlamlaştırma önerisi.

---

## 0. Yeniden inceleme: düzeltmelerin durumu (`8c71261` → `f004c5c`)

- **Tarih:** 22.12.2026
- **Yöntem:** `git diff 8c71261 f004c5c` okundu. Yerel test veritabanında (`PGPORT=54352 KEEP=1 bash scripts/db-test.sh`) 20/20 test geçti. Aşağıdaki **[D]** işaretli maddeler kurgusal kayıtlarla elle denendi. İş bitince başlattığım sunucuyu durdurdum.
- **Durum işaretleri:** **Giderildi** = kanıtla doğrulandı. **Kısmen** = bulgunun bir bölümü açık. **Açık** = değişiklik yok.

### 0.1 İlk bulguların durumu

| No | İlk önem | Durum | Kanıt / kalan açık | Güncel önem |
|---|---|---|---|---|
| 1 | Kritik | **Kısmen** | Kodda giderildi. `lib/demo.ts`: demo yalnızca `DEMO_MODE=on` iken ve production dışında açılıyor, parolalar artık ortam değişkeninde. `degeriz_is_coach()` artık `is_admin()` çağırıyor, yani MFA gerekiyor: yönetim profili aal1 düzeyinde `koc_notlari` ve `gorusmeler` tablolarında 0 satır görüyor **[D]**. **Açık kalan:** Demo "yonetim" hesabı canlı veritabanında duruyorsa, parolası git geçmişinde (`d7c1ce1`) açık. Bu parolayla `/demo` sayfasına gerek kalmadan Supabase Auth API üzerinden doğrudan giriş yapılabilir. Hesapta doğrulanmış bir TOTP faktörü yoksa saldırgan kendi faktörünü kurup aal2 düzeyine çıkar; `is_admin()` true döner ve bütün profiller, siparişler ve koç notları açılır (yönetim + aal2 ile `koc_notlari` okunuyor **[D]**). Göç dosyalarında demo hesapları kapatan bir adım yok. Bu durum canlı veritabanı görülmeden doğrulanamaz. | **Kritik** (canlıda demo hesaplar kaldırılana kadar) |
| 2 | Yüksek | **Kısmen** | MFA şartı geldi **[D]**. Eski "yonetim" profili ve `admin` rolü (aal2) atama aramadan bütün `koc_notlari` ve `gorusmeler` kayıtlarını görüyor ve yazabiliyor (`koc_notlari_koc for all using degeriz_is_coach()`). Bu, "yönetici koç notunu göremez" ilkesiyle (YETKI_TABLOSU) çelişiyor. Yeni atanmış koç bu tabloları okuyabiliyor ama yazamıyor. | Orta |
| 3 | Yüksek | **Giderildi** | `20261222200000_guvenlik_duzeltmeleri.sql:229-233` bütün `parent_id` değerlerini siliyor ve kaç bağın silindiğini denetim kaydına yazıyor. `degeriz_is_parent_of` artık `is_active_guardian` çağırıyor: reşit ve onay vermemiş öğrencinin `parent_id` ile bağlı eski velisi 0 not görüyor **[D]**. Yeni `parent_id` yazan bir yol yok (sütun yetkisi verilmemiş, `link_parent` kapalı). Canlıdaki `share_item` kontrol edilemedi, ancak alıcı artık boş. **Kalan (düşük):** `app/panel/page.tsx:37,72,120`, `app/panel/cocugum/page.tsx:11`, `testlerim`, `denemeler`, `testler/sonuc`, `yonetim/ogrenciler*` hâlâ `parent_id` kullanıyor; artık hep boş olduğu için işlevsiz ve yanıltıcı (bkz. 25). | — |
| 4 | Yüksek | **Kısmen** | `confirm_payment` artık `basarisiz` durumdan `odendi` durumuna geçişe izin veriyor: başarısız + başarısız + başarılı sırasıyla gelen bildirimler `basarisiz`, `basarisiz`, `odendi`, `zaten_odendi` sonuçlarını veriyor **[D]**. `lib/reconcile.ts` API hatasında ya da sonuçsuz yanıtta siparişi kapatmıyor (`continue`). Tutar veya ortam uyuşmazlığında `review_payment_id` saklanıyor. Yönetici ekranında mutabakat listesi ve "yeniden sorgula" düğmesi, kullanıcı ekranında da "durumu kontrol et" düğmesi var. **Açık kalanlar:** (a) Zamanlanmış bir mutabakat işi yok; kimse tıklamazsa sorun fark edilmiyor. (b) Yönetici listesi yalnızca `bekliyor` durumundaki siparişleri gösteriyor. Bir denemesi kesin FAILURE ile `basarisiz` olmuş, başka bir token'la ödenmiş ama geri dönüşü hiç gelmemiş sipariş (tarayıcı kapandı) bu listede çıkmıyor (bkz. Y-4). (c) Eski test yolu (`route.ts`, eski dal) hâlâ her başarısız sonucu kalıcı `basarisiz` yapıyor ve bu siparişler için kurtarma yok. | Orta |
| 5 | Yüksek | **Kısmen** | Paket yolu giderildi. `iyzicoEnv()` ortamı yalnızca adresten türetiyor (`api.` ise live, `sandbox-api.` ise sandbox, başka değerse null). Varsayılan adres kaldırıldı, sipariş ortamı ile adres eşleşmezse ödeme başlamıyor, `confirm_payment` de `iyzicoEnv()` değerini alıyor. **Açık kalan:** Eski test satışı (`app/actions.ts` `startCheckout`) yalnızca `iyzicoReady()` kontrolü yapıyor. Eski geri dönüş dalı (`route.ts`, son bölüm) ortamı denetlemiyor. Canlıda adres sandbox'a ayarlanırsa test ürünleri sandbox test kartıyla "ödendi" olur ve `has_access()` erişim açar. | Orta |
| 6 | Orta | **Giderildi** | `payment_attempts` tablosu her token'ı ayrı saklıyor, geri dönüş token ile denemeyi buluyor ve `reconcileOrder` siparişin bütün token'larını sorguluyor. İstemci bu tabloya erişemiyor **[D]**. **Not:** `platform-actions.ts` içinde `payment_attempts` insert hatası yok sayılıyor; insert başarısız olursa yalnızca üzerine yazılan `iyzico_token` kalır (düşük risk). | — |
| 7 | Orta | **Açık** | `app/actions.ts` içindeki `startCheckout` değişmedi: katalog fiyatıyla, service-role üzerinden, ortam kontrolü olmadan sipariş açıyor. Hata metninde ortam değişkeninin adı hâlâ geçiyor. Eski geri dönüş dalına yalnızca para birimi kontrolü eklendi. | Orta |
| 8 | Orta | **Giderildi** | `cancel_session(p_session, p_koc_kaynakli)` ve koç ekranında iki ayrı düğme var ("öğrenci isteği" / "benden kaynaklı"). Koç kaynaklı iptalde hak geri dönüyor. İptalin kaynağı yalnızca denetim kaydının `meta` alanında tutuluyor; `sessions` tablosunda sütun yok (düşük). | — |
| 9 | Orta | **Giderildi** | `complete_session` artık `seans_baslamadi` hatası veriyor (`guvenlik_duzeltmeleri.sql:281`). | — |
| 10 | Orta | **Kısmen** | `birth_date` alanının okuma yetkisi kaldırıldı. Sütun yetkisinde artık `birth_date` yok ve koç `birth_date` okuyamıyor **[D]**. Yönetici doğum tarihini `admin_birth_dates()` ile görüyor. **Açık kalan:** Koç ve veli hâlâ öğrencinin `email`, `phone` ve `parent_id` alanlarını okuyabiliyor **[D]**. | Orta |
| 11 | Orta | **Kısmen** | (a) Giderildi: onayı yalnızca reşit öğrenci verebiliyor ve onay 18 yaşından önceki bir tarihe aitse geçersiz sayılıyor (`is_active_guardian`). (b) Açık: doğum tarihi girilmemiş reşit öğrenci, reşit değil gibi işleniyor ve verisi onayı olmadan veliye açık kalıyor. | Orta |
| 12 | Orta | **Kısmen** | Formdaki adrese e-posta gönderimi kaldırıldı. Açık kalan: randevu formunda hız sınırı ve bot koruması yok. | Düşük |
| 13 | Orta | **Kısmen** | Davet kabulüne hesap başına saatte 10 deneme sınırı geldi (11. denemede `cok_fazla_deneme`) **[D]**. Diğer işlemlerde (satın alma, `recheckMyOrder`, randevu) sınır yok. Supabase Auth ayarları kontrol edilemedi. | Orta |
| 14 | Orta | **Açık** | `docs/YETKI_TABLOSU.md` değişmedi. Var olmayan dosya adına atıf hâlâ duruyor. Yeni tablolar (`payment_attempts`, `refund_requests`, `data_requests`, `legal_*`, `invite_attempts`) ve eski tablolar tabloda yok. | Orta |
| 15 | Orta | **Açık** | `koc_notlari` ve `gorusmeler` üzerindeki eski yönetim işlemleri için denetim tetikleyicisi yok. | Orta |
| 16 | Düşük | **Açık** | `is_adult(uuid)` ve `entitlement_remaining(uuid)` hâlâ `authenticated` rolüne açık. | Düşük |
| 17 | Düşük | **Kısmen** | `addGorusme` ve `addKocNotu` artık sade mesaj gösteriyor. `startCheckout` mesajındaki ortam değişkeni adı ve kayıttaki "zaten hesap var" mesajı duruyor. | Düşük |
| 18 | Düşük | **Açık** | `adminGrantRole` hâlâ `ilike` kullanıyor. | Düşük |
| 19 | Düşük | **Açık** | iyzico yanıt imzası doğrulanmıyor, `conversationId` karşılaştırılmıyor. | Düşük |
| 20 | Düşük | **Açık** | Veli görüşmesinin bağlantısı hâlâ yalnızca öğrenciye ve koça gidiyor. Alan adı izin listesi yok. | Düşük |
| 21 | Düşük | **Açık** | CSP'de `unsafe-inline` duruyor. | Düşük |
| 22 | Düşük | **Açık** | Davet token'ı hâlâ URL yolunda. | Düşük |
| 23 | Düşük | **Kısmen** | 15 dakikadan eski bekleyen siparişler yönetici listesinde görünüyor. Siparişlerin süresi hâlâ dolmuyor ve tekrar kontrolünde kilit yok. | Düşük |
| 24 | Düşük | **Açık** | `app/panel/ailem/page.tsx:24-25` değişmedi: reşit öğrenci onay vermemişse `kids` boş, `cur` undefined ve sayfa çöküyor. | Düşük |
| 25 | Düşük | **Kısmen** | `/panel/hesap` sayfasından eski form kaldırıldı. `app/panel/page.tsx:37` ("velinle bağla" adımı) ve `:120` ("e-postanızı yazarsa bağlanır" metni) duruyor. | Düşük |
| 26 | Düşük | **Açık** | MFA kurulumu ve kurtarma süreci değişmedi. | Düşük |

### 0.2 Düzeltmelerle gelen yeni bulgular

| No | Önem | Dosya:satır | Açıklama | Önerilen düzeltme |
|---|---|---|---|---|
| Y-1 | Orta | `20261222190000_mutabakat_iade_onay.sql:42-48,74-94,109-121,166-176,191-193`; `20261222200000_guvenlik_duzeltmeleri.sql:340-346`; `supabase/tests/local/00_supabase_stub.sql:31` | Yeni tablolarda (`invite_attempts`, `legal_versions`, `legal_acceptances`, `refund_requests`, `data_requests`, `payment_attempts`) `revoke all ... from anon, authenticated` yok. `platform_v2.sql:634` bu adımı yapıyordu. Supabase, `public` şemasında yeni tablolara varsayılan olarak `anon` ve `authenticated` rollerine bütün yetkileri veriyor. Bu yüzden canlıda bu tablolar yalnızca RLS ile korunuyor. Bugün yazma için izin veren bir politika olmadığından açık yok; tek istisna `data_requests` insert. Yerel taklit (stub) Supabase'in varsayılan yetkilerini kurmadığı için testler bu farkı yakalayamaz. `data_requests` tablosunda insert yetkisi kolonlarla sınırlanmak istenmiş, ancak canlıda tablo düzeyindeki yetki de olacağından kullanıcı `id` ve `created_at` alanlarını da yazabilir. | Her yeni tablo için önce `revoke all on ... from anon, authenticated` yazıp sonra gereken yetkiyi verin. Stub'a Supabase'in varsayılan yetkilerini ekleyin (`alter default privileges in schema public grant all on tables to anon, authenticated`) ki testler canlıdaki gibi çalışsın. |
| Y-2 | Düşük | `20261222200000_guvenlik_duzeltmeleri.sql:330-331` ve uygulama | Sütun yetkisi sonrası `select *` ve `birth_date` seçen sorgu kalmadı. Repodaki bütün `from("profiles")` sorguları açık sütun listesi kullanıyor. `getMe` güncellenmiş. `select *` artık `permission denied` hatası veriyor **[D]**. **Kontrol edilemedi:** Canlıda `profiles` tablosunu `*` ile okuyan bir görünüm, fonksiyon (invoker) ya da politika (ör. `share_item`, eski tablo politikaları) varsa bozulur. | Canlıda bu göçü uygulamadan önce `pg_depend` ve `pg_policies` üzerinden `profiles` tablosuna bağımlı nesneleri listeleyin. Uygulamadan sonra eski panelleri (öğrenci, veli, yönetim) birer kez açarak deneyin. |
| Y-3 | Düşük | `20261222190000_mutabakat_iade_onay.sql:122-123,158-159` | İade talebini açan kişi, yöneticinin `admin_note` notunu da görüyor **[D]**. Not alanı "iç not" gibi kullanılırsa notun alıcıya görüneceği yöneticiye söylenmiyor. | Ekranda "bu not alıcıya görünür" uyarısı gösterin ya da iç not için ayrı bir sütun açın. |
| Y-4 | Orta | `app/panel/yonetici/page.tsx` (mutabakat sorgusu, `.eq("status","bekliyor")`); `lib/reconcile.ts` | Mutabakat yalnızca biri tıklarsa ya da geri dönüş gelirse çalışıyor. `basarisiz` durumdaki siparişler yönetici listesine hiç düşmüyor. Senaryo: kullanıcının ilk kartı reddedilir (FAILURE, sipariş `basarisiz` olur), aynı sayfada ikinci kartla öder ve geri dönüş kaybolur (tarayıcı kapanır). Para çekilir ama sipariş `basarisiz` kalır ve listede görünmez. | Zamanlanmış bir iş (cron) ekleyin: son N gün içindeki `bekliyor` ve `basarisiz` iyzico siparişleri için `reconcileOrder` çalıştırsın. Yönetici listesine son 7 günün `basarisiz` siparişlerini de ekleyin. |
| Y-5 | Düşük | `app/platform-actions.ts` `recheckMyOrder`, `adminRecheckOrder`; `lib/reconcile.ts:19-24` | "Durumu kontrol et" düğmesine her basış, siparişin bütün token'ları için iyzico API'sine istek gönderiyor. Hız sınırı yok. | Sipariş başına örneğin 30 saniyede bir sorgu sınırı koyun. Token sayısını son 5 denemeyle sınırlayın. |
| Y-6 | Düşük | `supabase/migrations/20261222170000_platform_v2.sql:683-689` (`has_access`); `20261222190000_mutabakat_iade_onay.sql:156` | İade edilen siparişin durumu `odendi` olarak kalıyor ve yalnızca `refunded_at` dolduruluyor. `has_access()` ise `refunded_at` alanına bakmıyor. Bu yüzden iade edilmiş test siparişlerinde erişim sürüyor. Seans haklarını kapatma mantığı doğru çalışıyor: iade sonrası kalan hak 0 **[D]**. | `has_access` içine `and o.refunded_at is null` koşulunu ekleyin. |
| Y-7 | Düşük | `20261222190000_mutabakat_iade_onay.sql:203-204` | `app_config` artık giriş yapmış herkese açık: ödeme ortamı ve süreler görünüyor **[D]**. Bu veriler gizli değil, ancak gelecekte bu tabloya eklenecek bir ayar da otomatik olarak herkese açılır. | Ayarları sütun yetkisiyle sınırlayın ya da `public_config()` adlı bir fonksiyonla yalnızca gerekli alanları döndürün. |

Davet deneme sınırı (`invite_attempts`): Geçersiz denemeler artık hata yerine `null` döndürüyor. Bu sayede deneme kaydı geri alınmıyor ve 10 denemeden sonra sınır devreye giriyor **[D]**. Uygulama tarafı `null` değerini "davet geçersiz" olarak gösteriyor. Sınır hesap başına konuyor; saldırgan yeni hesap açarak sınırı aşabilir, ancak token 256 bit olduğu için bu önemli değil. Sınır, kendi daveti için 10 kez hata yapan gerçek bir veliyi de bir saat bekletir. Sorun görülmedi.

`basarisiz` durumundan `odendi` durumuna geçiş: Geçiş kilit altında yapılıyor. Tutar, ortam ve sağlayıcı kontrolleri aynen uygulanıyor. `basketId` sipariş kimliğiyle eşleşmeli. Aynı ödeme numarası iki siparişe yazılamıyor (`orders_provider_payment_unique`). İade edilen sipariş için tekrar onay `zaten_odendi` dönüyor **[D]**. `iptal` durumundaki siparişler kapalı kalıyor. Bu geçiş yeni bir açık getirmiyor.

`refund_requests` ve `data_requests` politikaları: Kullanıcı başkası adına veri talebi açamıyor (RLS), talebi kapatamıyor (yetki yok) **[D]**. İade talebini yalnızca alıcı açabiliyor, yararlanan öğrenci talebi görmüyor **[D]**. Kapatma ve iade kararını yalnızca MFA'lı yönetici verebiliyor. Yeni sorun yalnızca Y-1 ve Y-3'te.

**Güncel özet:** Toplam 26 ilk bulgudan 4'ü giderildi (3, 6, 8, 9), 11'i kısmen giderildi, 11'i açık. Düzeltmelerle 7 yeni bulgu geldi (2 orta, 5 düşük). Açık kalan kritik bulgu: 1 numara (canlı veritabanındaki demo hesaplar; operasyonel adım). Açık kalan yüksek bulgu yok; 2, 4 ve 5 numaralı yüksek bulgular kısmen giderildi ve ortaya indirildi.

---

## 1. Bulgular tablosu (ilk inceleme, `8c71261`)

| No | Önem | Dosya:satır | Açıklama | İstismar senaryosu | Önerilen düzeltme |
|---|---|---|---|---|---|
| 1 | **Kritik** | `lib/demo.ts:5,10`; `app/actions.ts:372-382`; `supabase/migrations/20261222180000_ek_kurallar.sql:14-19`; `supabase/migrations/20261222120000_gorusmeler_koc_notlari.sql:6-9,46-61` | Demo modu varsayılan olarak açık: yalnızca `DEMO_MODE=off` verilirse kapanır. `demoLogin("yonetim")` sunucu işlemi, parolası koda gömülü ortak "yonetim" hesabına herkesi şifresiz sokar. Bu hesabın profil rolü `yonetim`. (a) `degeriz_is_coach()` iki adımlı doğrulama (MFA) aramadığı için bu oturum, aal1 düzeyinde bile bütün `koc_notlari` ve `gorusmeler` kayıtlarını okuyup yazabilir ve silebilir (**doğrulandı**). (b) Hesaba ilk giren kişi `/panel/guvenlik` sayfasında kendi TOTP'sini kurarak aal2 düzeyine çıkar. Bundan sonra `is_admin()` true döner ve eski "yönetim" kurallarıyla bütün profiller, siparişler, test sonuçları ve mesajlar açılır (**doğrulandı**: yonetim + aal2 için `is_admin()` = true ve 35 profilin tamamı görünüyor). | Herhangi bir ziyaretçi `/demo` sayfasından yönetim olarak girer. Tarayıcıdaki herkese açık anahtarla PostgREST'i doğrudan çağırır (ekran kontrolleri devre dışı kalır) ve reşit olmayan öğrencilerin koç notlarını indirir ya da değiştirir. MFA'yı ilk kuran kişi hesabı ele geçirmiş olur. | Canlıda demo kodunu ve demo hesaplarını tamamen kaldırın. En azından demoyu varsayılan olarak kapatın: `DEMO_MODE === "on"` olmadıkça kapalı olsun, `VERCEL_ENV=production` iken hiç açılmasın. Demo hesapları ayrı bir projede tutun. Gömülü parolaları değiştirin (git geçmişinde duruyorlar). `degeriz_is_coach()` fonksiyonunu kaldırın ya da `mfa_ok()` ile birlikte `has_role('coach')` ve atama kontrolüne bağlayın (bkz. 2). |
| 2 | **Yüksek** | `supabase/migrations/20261222120000_gorusmeler_koc_notlari.sql:6-14,46-61` | v2 göçü eski `is_parent_of` ve `is_admin` fonksiyonlarını değiştirdi. Ancak `gorusmeler` ve `koc_notlari` tabloları ayrı fonksiyonlar kullanıyor ve bunlara dokunulmadı: `degeriz_is_coach()` (MFA yok, atama yok: her `yonetim` profili bütün öğrencileri görür) ve `degeriz_is_parent_of()` (`profiles.parent_id`). | Parolası çalınan ve MFA'sı olmayan bir yönetim hesabı bütün koç notlarını okuyup yazabilir (**doğrulandı**). Yönetim rolündeki her kişi atanmamış öğrencileri de görür. | Bu iki tabloyu yeni modele taşıyın: okuma için `is_assigned_coach(student_id) or has_role('admin')` ve `is_active_guardian(student_id)`, yazma için atanmış koç kullanın. Ya da bu tabloları salt okunur arşive çevirip yeni `sessions` ve `notes` tablolarına geçin. `degeriz_*` fonksiyonlarını kaldırın. |
| 3 | **Yüksek** | `20261222120000_gorusmeler_koc_notlari.sql:11-14,57`; `supabase/tests/local/01_baseline.sql:11,58-86` (eski otomatik eşleştirme); `app/actions.ts:206` ve canlıdaki `share_item` | Eski, e-posta yazarak yapılan otomatik veli eşleştirmesinden kalan `profiles.parent_id` değerleri silinmedi. Bu değerler `degeriz_is_parent_of` üzerinden erişim vermeye devam ediyor. Yöneticinin bağlantıyı kaldırması (`admin_revoke_guardian_link`) ve reşit öğrencinin onayı bu yolu etkilemiyor. | Eskiden bir öğrencinin e-postasını `link_email` alanına yazarak kaydolan herhangi bir kişi, bu öğrencinin "veliye" notlarını ve görüşme sayılarını okumaya devam eder. Öğrenci reşit olsa ve onay vermemiş olsa da durum aynıdır (**doğrulandı**: yeni kurala göre `is_active_guardian` = false iken eski veli notu okunuyor). Canlıdaki `share_item` RPC'sinin, test ve deneme sonuçlarını `parent_id`'deki kişiye e-postayla gönderdiği tahmin ediliyor (**kontrol edilemedi**: tanımı repoda yok). | Göç adımı ekleyin: `parent_id` değerlerini ya yöneticinin doğrulayacağı bekleyen `guardian_links` kayıtlarına aktarın ya da doğrudan `NULL` yapın. Ardından `parent_id` sütununu kullanmayı bırakın. `share_item`, `my_parent_id` ve `parent_id` kullanan bütün canlı politikaları ve fonksiyonları listeleyip yeni modele taşıyın. `/panel/hesap`, `/panel/cocugum` ve `app/panel/page.tsx:72` artık `parent_id` kullanmamalı. |
| 4 | **Yüksek** | `app/api/odeme/sonuc/route.ts:22-34,38-41`; `supabase/migrations/20261222170000_platform_v2.sql:409-416` | Başarısız bir bildirim siparişi kalıcı olarak `basarisiz` durumuna geçirir. Sonradan gelen gerçek başarılı ödeme `siparis_kapali` döner ve hak açılmaz (**doğrulandı**). `success=false` kararı yalnızca "iyzico ödemenin başarısız olduğunu söyledi" durumunda değil, iyzico API'sinin `status: failure` döndüğü her durumda da veriliyor: imza ya da yapılandırma hatası, hız sınırı, kısa süreli kesinti. Tutar ve ortam uyuşmazlığında para çekilmiş olsa da sipariş `bekliyor` durumunda kalıyor. Bunları listeleyen bir yönetici ekranı ya da mutabakat işi yok (`failure_code` hiçbir yerde gösterilmiyor). | (a) Kullanıcı ödeme sayfası açıkken kendi token'ını `/api/odeme/sonuc` adresine elle POST eder. Sipariş başarısız olur. Ardından ödemeyi tamamlar: para çekilir ama hak açılmaz ve ortada bir anlaşmazlık doğar. (b) iyzico'nun kısa bir kesintisi ödenmiş siparişleri "başarısız" yapar. | Yalnızca `paymentStatus` kesin olarak `FAILURE` olduğunda ve `basketId` eşleştiğinde `basarisiz` yazın. API hatasında hiçbir şeyi değiştirmeyin. `confirm_payment` sonradan gelen gerçek başarılı ödemeyi `basarisiz` durumdan da kabul etsin (aynı tutar, ortam ve ödeme numarası şartıyla) ya da bu durum için ayrı bir "çekildi ama kapalı" kaydı oluştursun. Bekleyen ve uyuşmayan siparişleri iyzico'dan yeniden sorgulayan zamanlanmış bir mutabakat işi ve yönetici listesi ekleyin. |
| 5 | **Yüksek** | `lib/payments.ts:7-12`; `lib/iyzico.ts:9`; `.env.example` (IYZICO_BASE_URL) | Ödeme ortamı `PAYMENT_ENV` ve `VERCEL_ENV` değişkenlerinden belirleniyor. iyzico'nun gerçekte hangi adrese bağlandığı ise ayrı bir ayar ve varsayılanı **sandbox**. Production'da `PAYMENT_ENV` verilmezse ortam `live` sayılır. Bu sırada `IYZICO_BASE_URL` ve anahtarlar sandbox'ta kaldıysa sipariş `live` olarak açılır, ödeme sandbox'tan teyit edilir ve `confirm_payment(p_env='live')` hakkı açar. | Yanlış ya da eksik bir yapılandırmada herkes iyzico'nun herkese açık test kartlarıyla canlı seans hakkı alır. Veritabanındaki ortam kontrolü bunu yakalayamaz, çünkü iki taraf da aynı ortam değişkenine bakıyor. | Ortamı tek bir kaynaktan türetin: `live` ancak `IYZICO_BASE_URL === "https://api.iyzipay.com"` ise geçerli olsun. Sandbox adresinde ortam `sandbox` sayılsın. Uyuşmazlık varsa uygulama ödeme başlatmayı reddetsin. Base URL için varsayılan değer kullanmayın. Production'da `PAYMENT_ENV` ayarlı değilse sistem çalışmasın (fail-closed). |
| 6 | Orta | `app/platform-actions.ts:87-111`; `20261222180000_ek_kurallar.sql:48-53` | `create_order`, 30 dakika içinde bekleyen aynı siparişi geri döndürüyor. Her denemede yeni bir iyzico ödeme formu açılıyor ve `orders.iyzico_token` üzerine yazılıyor. Geri dönüş adresi siparişi token ile arıyor (`route.ts:18`). | Kullanıcı iki sekmede ödeme sayfası açıp ilk sekmeden öder. İlk token artık hiçbir siparişle eşleşmez: "hata" görünür, para çekilir ve hak açılmaz. | Ödeme denemelerini ayrı bir tabloda tutun (`payment_attempts(order_id, token, created_at)`). Geri dönüşte token ile denemeyi bulun ya da iyzico'dan alınan `basketId`/`conversationId` ile siparişi doğrulayın. Bir siparişin aynı anda yalnızca bir açık ödeme formu olsun. |
| 7 | Orta | `app/actions.ts:276-304`; `app/api/odeme/sonuc/route.ts:37-41` | Eski `startCheckout`, test ürünlerini katalog fiyatıyla service-role üzerinden sipariş olarak açıyor. Bu yol `package_versions` tablosunu, "canlıda test paketi satılmaz" kuralını (`ek_kurallar.sql:55`), ortam ve para birimi kontrollerini atlıyor. Eski geri dönüş yolu da para birimini ve ortamı denetlemiyor. Ayrıca hata mesajı ortam değişkeninin adını gösteriyor (`:284`). | Canlıda test ürünleri hâlâ satılabilir. Fiyat koddaki katalogdan geliyor ve yönetici ekranındaki sürümlerden bağımsız. Sandbox ödemesi canlı kayda işlenebilir (bulgu 5 ile birleşir). | Eski satın alma yolunu kapatın. Testler de `create_order` ve `confirm_payment` üzerinden satılsın. Eski geri dönüş dalını yalnızca geçiş süresince ve ortam, para birimi kontrolleriyle tutun. |
| 8 | Orta | `20261222170000_platform_v2.sql:499-518` | Koç kendi seansını 24 saatten az kala iptal ettiğinde öğrencinin hakkı düşüyor (**doğrulandı**: iptalden önce ve sonra kalan hak 3, rezerve edilen hak geri gelmedi). Geç iptalde kimin iptal ettiği ayırt edilmiyor. | Koç ya da işletme kaynaklı iptaller ücretli hakkı tüketir. Bu bir tüketici şikâyeti ve ayıplı ifa riski doğurur. | İptali yapanı kaydedin (`cancelled_by`, `cancel_reason`). İşletme ya da koç kaynaklı iptalde hak her zaman geri dönsün. Geç iptal kuralı yalnızca öğrenci ya da veli kaynaklı iptalde (ve hukuki onaydan sonra) uygulansın. |
| 9 | Orta | `20261222170000_platform_v2.sql:486-495` | `complete_session` içinde zaman kontrolü yok: koç gelecekteki bir seansı "tamamlandı" ya da "gelmedi" olarak işaretleyebiliyor (**doğrulandı**). Bu kontrol yalnızca ekranda var (`app/panel/koc/[id]/page.tsx:93`). | Koç ya da ele geçirilmiş bir koç hesabı, yapılmamış seansları "gelmedi" diye kapatır ve öğrencinin hakkını yakar. | `if s.starts_at > now() then raise exception 'henuz_baslamadi'`. Hak düşüren bu işlemleri yöneticinin görebileceği bir rapora ekleyin. |
| 10 | Orta | `20261222170000_platform_v2.sql:628-631`; `supabase/tests/local/01_baseline.sql:105` | Profil okuma politikası satır düzeyinde çalışıyor, ancak `select` yetkisi bütün tabloya verilmiş. Atanmış koç ve aktif veli, öğrencinin e-postasını, telefonunu, **doğum tarihini** ve `parent_id` değerini görür (**doğrulandı**). `docs/KVKK_VERI_TABLOSU.md` ise doğum tarihini "kendisi, yönetici" olarak gösteriyor. | Koç, reşit olmayan öğrencinin telefonuna ve doğum tarihine erişir. Bu, veri minimizasyonu ilkesiyle ve aydınlatma metniyle çelişir. | Sütun düzeyinde yetki verin: `authenticated` yalnızca `id, full_name, grade, role` sütunlarını okusun. Kendi profili, e-posta ve telefon gibi alanlar `security definer` bir fonksiyonla (ör. `my_profile()`) dönsün. Ya da öğrenci kartı için ayrı bir görünüm (view) kullanın. |
| 11 | Orta | `20261222170000_platform_v2.sql:76-79,191-198`; `app/panel/seanslarim/page.tsx:69` | (a) Reşit olmayan öğrenci "veliye izin" verebiliyor ve bu kayıt 18 yaşını doldurduğunda geçerli onay sayılıyor (**doğrulandı**). (b) Doğum tarihi girilmemiş öğrenci reşit sayılmıyor. Bu yüzden doğum tarihi eksik olan reşit öğrencinin verisi, onayı olmadan veliye açık kalıyor. | 18 yaşına giren öğrencinin verisi, küçükken verilmiş (ve anlamı olmayan) bir "onay" ile veliye açık kalır. Doğum tarihi eksik reşit öğrencide de durum aynıdır. | Onay yalnızca `is_adult(student)` true iken yazılabilsin. Onay kaydı verildiği tarihteki yaşı da saklasın. 18 yaşına girişte mevcut onaylar sıfırlansın ve öğrenciye bildirim gitsin. Doğum tarihi olmayan öğrenciler için yöneticiye uyarı listesi gösterin ve koç atamasını doğum tarihi girilene kadar engelleyin. |
| 12 | Orta | `app/actions.ts:30-50` | Herkese açık randevu formu giriş istemiyor. Hız sınırı ya da bot koruması (CAPTCHA) yok. Formdaki `email` alanına yazılan **herhangi bir adrese** site adına e-posta gönderiliyor. Ayrıca `appointments` tablosuna anonim kayıt ekleniyor (canlı politikası **kontrol edilemedi**). | E-posta bombalama ya da istenmeyen e-posta için site kullanılır. Gönderen alan adının itibarı düşer. Takvim sahte randevularla doldurulur. | IP ve telefon bazında hız sınırı koyun (ör. Upstash ya da Vercel KV). Bot koruması ekleyin (ör. Turnstile). Onay e-postasını, adres doğrulanmadan göndermeyin ya da içeriği en aza indirin. |
| 13 | Orta | Bütün sunucu işlemleri (`app/platform-actions.ts`, `app/actions.ts`) | Uygulama düzeyinde deneme sınırı yok. Giriş ve kayıt için Supabase Auth'un hız sınırlarına güveniliyor (proje ayarları **kontrol edilemedi**). `create_order` çağrıları ve davet kabul denemeleri de sınırsız. Davet token'ı 256 bit olduğu için tahmin riski düşük. | Toplu sipariş açma, kaynak tüketme, parola deneme (Supabase sınırları gevşekse). | Supabase'te sızdırılmış parola koruması, CAPTCHA ve e-posta/IP hız sınırlarını açın ve belgeleyin. Satın alma ve davet işlemlerine kullanıcı başına sınır koyun. |
| 14 | Orta | `docs/YETKI_TABLOSU.md:3,19`; `docs/KVKK_VERI_TABLOSU.md:9` | Yetki tablosu var olmayan bir dosyaya (`20261222180000_mfa_denetim.sql`) atıf yapıyor; gerçek dosya `..._ek_kurallar.sql`. Tabloda `gorusmeler`, `koc_notlari`, `test_results`, `messages`, `denemeler`, `behavior_programs`, `abc_logs`, `daily_logs`, `appointments`, `form_entries` ve `testimonials` yok. Profil satırı hangi alanların görüldüğünü söylemiyor (bkz. 10). Koçun geç iptalinde hakkın düştüğünü (bkz. 8) ve eski `yonetim` rolünün yeni "Y" tanımından farklı çalıştığını belirtmiyor. | Belge, gerçekte açık olan erişimleri saklıyor. Bu yüzden KVKK envanteri ve aydınlatma metni yanlış hazırlanabilir. | Tabloyu bütün tablolar için yeniden yazın. Testlerden otomatik üretilmesi en sağlam yol olur. Eski tablolar için "geçiş durumu" sütunu ekleyin. |
| 15 | Orta | `app/actions.ts` (eski yönetim işlemleri: `addGorusme`, `addKocNotu`, `moderateTestimonial`, `saveBlogPost`, `saveSetting` vb.) | Eski yönetim işlemleri denetim kaydına (`audit_log`) yazılmıyor. `koc_notlari` ekleme ve silme gibi çocuk verisini etkileyen işlemlerin izi kalmıyor. | Notlar ve görüşme kayıtları kim tarafından değiştirildiği bilinmeden silinir ya da eklenir (bulgu 1 ile birleşince ciddileşir). | `koc_notlari` ve `gorusmeler` için `audit_task_insert` benzeri tetikleyiciler (insert/update/delete) ekleyin. Metin içeriğini kayda yazmayın. |
| 16 | Düşük | `20261222170000_platform_v2.sql:76,396,647-659` | `is_adult(uuid)` ve `entitlement_remaining(uuid)` fonksiyonları, giriş yapmış her kullanıcı tarafından istenilen kimlikle çağrılabiliyor (**doğrulandı**: başka bir öğrencinin reşit olup olmadığı okunuyor). | Kimliği bilinen bir öğrencinin 18 yaşından büyük olup olmadığı ve bir hakkın kalan sayısı öğrenilir. | Bu fonksiyonları `authenticated` rolünden geri alın ve yalnızca diğer definer fonksiyonlarının içinden kullanın. Ekranın ihtiyacı için `me_is_adult()` gibi parametresiz bir fonksiyon ekleyin. |
| 17 | Düşük | `app/actions.ts:392,409,284`; `components/AuthForms.tsx:12` | Hata mesajlarında teknik ayrıntı görünüyor: `error.message` doğrudan gösteriliyor, ortam değişkeninin adı mesajda geçiyor. Kayıt formu "Bu e-postayla zaten bir hesap var" diyerek hesabın varlığını ortaya çıkarabiliyor (Supabase'in e-posta doğrulama ayarına bağlı). | Veritabanı kısıt adları ve şema bilgisi öğrenilir. Bir e-postanın sistemde kayıtlı olup olmadığı anlaşılır: çocuk koçluğu sitesinde kayıtlı olmak kendi başına hassas bir bilgidir. | `friendly()` kullanın. Kayıtta her durumda "E-postanızı kontrol edin" deyin. |
| 18 | Düşük | `app/platform-actions.ts:52` | Rol verirken e-posta `ilike` ile aranıyor. `%` ve `_` joker karakter olarak çalışır. | Yönetici yazım hatası ya da joker karakter yüzünden yanlış kişiye koç veya yönetici rolü verebilir (tek eşleşme varsa). | `eq("email", email)` kullanın ya da joker karakterleri kaçışlayın. Rol vermeden önce kişinin adını gösterip onay isteyin. |
| 19 | Düşük | `app/api/odeme/sonuc/route.ts:24-25`; `lib/iyzico.ts:66-73` | iyzico yanıtındaki imza (`signature`) doğrulanmıyor. `conversationId` ve `price` alanları karşılaştırılmıyor. `buyer.ip`, istemcinin değiştirebileceği `x-forwarded-for` başlığının ilk değerinden alınıyor. | Ortadaki adam saldırısı riski TLS nedeniyle düşük. Asıl sorun, savunmanın tek katmana dayanması. | iyzico'nun yanıt imzası doğrulamasını ekleyin. `conversationId === order.id` kontrolü yapın. Vercel'de istemci IP'sini Vercel'in güvenilir başlığından alın. |
| 20 | Düşük | `20261222170000_platform_v2.sql:600-602`; `app/panel/koc/[id]/page.tsx:81` | Görüşme bağlantısını yalnızca öğrenci ve koç görüyor. Türü "veli görüşmesi" ya da "ortak" olan seanslarda bağlantı veliye ulaşmıyor, öğrenciye gidiyor. Bağlantı herhangi bir https adresi olabiliyor (alan adı kısıtı yok). | Veli görüşmesinin bağlantısı yanlış kişiye gider ya da hiç ulaşmaz. Koç hesabı ele geçirilirse öğrenciye oltalama bağlantısı gönderilebilir. | Bağlantının kime görüneceğini seans türüne göre belirleyin (`veli` ve `ortak` türlerinde aktif veliye de). Alan adı izin listesi kullanın (meet.google.com, zoom.us vb.). Bekleme odası ve tek kullanımlık oda önerin. |
| 21 | Düşük | `next.config.mjs:6,10` | CSP `script-src 'unsafe-inline'` ve `media-src https:` içeriyor. HSTS ayarında `preload` yok. | Bir XSS açığı bulunursa CSP onu engellemez. | Next.js'in nonce tabanlı CSP'sine geçin (middleware ile). `media-src` değerini Supabase ve bilinen alan adlarıyla sınırlayın. |
| 22 | Düşük | `app/davet/[token]/page.tsx:18-19`; `next.config.mjs:17` | Davet token'ı URL yolunda taşınıyor. Referrer sızıntısı engellenmiş, ancak Vercel erişim kayıtlarına ve tarayıcı geçmişine yazılır. Giriş ve kayıt yönlendirmesinde `sonra=/davet/<token>` parametresi de kayıtlara düşer. | Kayıtlara erişen biri, süresi dolmamış ve kullanılmamış bir daveti görebilir. Kabul için e-posta eşleşmesi gerektiğinden etkisi sınırlıdır. | Token'ı fragment (`#`) içinde taşıyın ya da ilk açılışta tek kullanımlık bir çereze aktarıp URL'den silin. |
| 23 | Düşük | `20261222180000_ek_kurallar.sql:48-53`; `20261222170000_platform_v2.sql:342-367` | Bekleyen siparişlerin süresi dolmuyor. 30 dakikalık tekrar kontrolü kilitsiz çalışıyor (eşzamanlı iki istek iki sipariş açar). | Eski bir ödeme formu sonradan ödenirse beklenmedik bir hak açılır ya da kullanıcı farkında olmadan çift ödeme yapar. | `bekliyor` durumundaki siparişleri belirli bir süre sonra `iptal` durumuna geçirin. Tekrar kontrolünü `pg_advisory_xact_lock(hash(user, student, version))` ile yapın. |
| 24 | Düşük | `app/panel/ailem/page.tsx:21-23` | Reşit öğrenci onay vermediğinde veli bağlantıyı görür ama öğrencinin profilini göremez. `kids` boş kaldığı için `cur` undefined olur ve sayfa çöker. | Bir veri sızıntısı yok, ancak kullanılabilirlik ve hata kaydı sorunu var. | Boş listede "öğrenci izin vermedi" mesajı gösterin. |
| 25 | Düşük | `app/panel/hesap/page.tsx:4,34`; `app/panel/page.tsx:37,120` | Kapatılan "velimi bağla" formu ve "e-postanızı yazarsa bağlanır" metni hâlâ görünüyor. | Kullanıcı yanılır. Bu aynı zamanda aydınlatma metniyle de çelişir. | Formu ve metni kaldırın. Yerine "veli bağlantısı ön görüşmeden sonra işletme tarafından kurulur" yazın. |
| 26 | Düşük | `components/platform/Mfa.tsx:13-24`; `app/panel/yonetici/page.tsx:256` | Koç ya da yönetici rolü verilen bir hesap, MFA'yı ilk girişinde kendisi kurar. Bu hesabın parolası daha önce çalındıysa MFA'yı saldırgan kurar. MFA kurtarma ya da sıfırlama süreci tanımlı değil. | Rol verilmesiyle ilk giriş arasında hesap ele geçirilebilir. | Rol verildikten sonra yeni bir parola sıfırlama zorunlu olsun. MFA kurulumu rol verilmeden önce yapılsın. Kurtarma için yöneticinin onayladığı bir süreç tanımlayın. |

**Toplam: 26 bulgu.** Dağılım: 1 kritik, 4 yüksek, 10 orta, 11 düşük.

### 1.1 Açığa çıkmış gizli bilgi taraması (git geçmişi dahil)

Tarama `git log --all -p` çıktısında JWT, `sb_secret_`, `sk_`, `AKIA`, `-----BEGIN`, `password:` ve `*_KEY=` kalıplarıyla yapıldı. Değerler bu belgeye yazılmadı.

| Dosya | Commit | Tür | Değerlendirme |
|---|---|---|---|
| `lib/demo.ts:8-10` | `d7c1ce1` (16.11.2026) ve sonrası, hâlâ HEAD'de | Üç demo hesabın düz metin parolası (öğrenci, veli, **yonetim**) | **Değiştirilmeli.** Yonetim hesabı bulgu 1'in kaynağı. Parolalar git geçmişinde kaldığı için silmek yetmez, hesapları değiştirin ya da silin. |
| `.env.example` | `d8b27bd` | Supabase proje URL'si ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` (46 karakter, publishable/anon anahtar) | Tasarım gereği herkese açık bir anahtar ve tarayıcıya zaten gidiyor. Gizli değil, ancak proje kimliğini ortaya koyuyor. Güvenlik tamamen RLS'e bağlı. |
| `.env.example` | `d8b27bd` | `SUPABASE_SERVICE_ROLE_KEY`, `IYZICO_API_KEY`, `IYZICO_SECRET_KEY`, `RESEND_API_KEY` | **Boş.** Sızıntı yok. |

`NEXT_PUBLIC_` önekiyle yalnızca Supabase URL'si, anon anahtarı ve site adresi kullanılıyor. Service-role anahtarı yalnızca sunucu dosyalarında okunuyor (`lib/supabase/server.ts:30`, `app/platform-actions.ts`, `app/actions.ts`, `app/api/odeme/*`). `lib/payments.ts` dosyasında `server-only` var. `lib/supabase/server.ts` ve `lib/iyzico.ts` dosyalarında `server-only` içe aktarımı **yok**. Bu dosyaların yanlışlıkla bir istemci bileşenine aktarılmasını derleme zamanında engellemek için `import "server-only"` eklenmesi önerilir.

### 1.2 Baseline (`01_baseline.sql`) ve eski tabloların değerlendirmesi

`is_parent_of` artık `is_active_guardian` fonksiyonuna, `is_admin` ise `mfa_ok() and (yonetim profili or admin rolü)` koşuluna bağlı.

| Tablo / nesne | Baseline'da var mı | Eski politika | Değişikliğin etkisi |
|---|---|---|---|
| `profiles` | Evet | `id = my_parent_id() or parent_id = auth.uid()` | Yeni politikayla değiştirildi. Eski `parent_id` artık profil görünürlüğü sağlamıyor. Sütunların tamamı açık (bulgu 10). |
| `orders` | Evet | `user_id = auth.uid() or is_admin()` ve yönetim için insert/update | Insert ve update kaldırıldı (tablo düzeyinde `revoke`, sütun yetkilerini de kapsar). Öğrenci, velinin kendi adına aldığı siparişi göremiyor (tasarım gereği). |
| `test_results` | Evet | `shared and is_parent_of(user_id)` | Yeni veli modeline bağlandı ve reşit öğrencide onay şartı geldi. Olumlu bir değişiklik. Eski bağla gelen veliler erişimi kaybetti (işlevsel etki). |
| `messages` | Evet | `to_user = auth.uid() or is_admin()` | Yönetim artık MFA olmadan okuyamıyor. Olumlu bir değişiklik. Mesajları üreten `share_item` **kontrol edilemedi** (bulgu 3). |
| `has_access()` | Evet | `my_parent_id()` | Öğrenci adına alınan siparişe bağlandı. Eski veli-satın alma ilişkisi kalktı. |
| `gorusmeler`, `koc_notlari` | Baseline'da yok, göç dosyası `20261222120000` | `degeriz_is_coach()` ve `degeriz_is_parent_of()` | **Değişiklikten etkilenmiyor. Açık kalıyor** (bulgu 1, 2, 3). |
| `behavior_programs`, `abc_logs`, `daily_logs` | Hayır | — | **Kontrol edilemedi.** Uygulama `owner` sütununa göre sorguluyor. Politikada `is_admin`, `is_parent_of` ya da `parent_id` kullanılıyorsa davranış değişir. Canlıdaki politika metni alınmalı. |
| `appointments`, `slot_blocks`, `site_settings`, `testimonials`, `blog_posts` | Hayır | — | **Kontrol edilemedi.** `appointments` tablosuna anonim insert yapılıyor (bulgu 12). Yönetim işlemleri `is_admin()` kullanıyorsa artık MFA gerekir. Ekran tarafı (`requireAdmin`) yalnızca profil rolüne bakıyor, ancak veritabanı reddettiği için bu bir açık değil, işlevsel bir sorun. |
| `form_entries`, `denemeler` (tablo ve depolama) | Hayır | — | **Kontrol edilemedi.** Depolama kovası (`denemeler`) politikaları da bilinmiyor. `share_item` fonksiyonu da bilinmiyor. |
| `busy_slots()`, `share_item()` | Hayır | — | **Kontrol edilemedi.** |

### 1.3 Olumlu bulgular (kanıtlı)

- Fiyat, hak sayısı ve geçerlilik süresi sunucudaki paket sürümünden alınıyor (`create_order`). Tutar, para birimi, ortam ve sağlayıcı satır kilidi altında karşılaştırılıyor. Hak ve hareket kayıtları için tekil indeksler (`credit_ledger_one_grant`, `orders_provider_payment_unique`) var. Eşzamanlı onay ve eşzamanlı rezervasyon testleri geçiyor.
- Bütün `security definer` fonksiyonlarda `set search_path = public, pg_temp` var. Yetki gerektiren fonksiyonlar `auth.uid()` ve rolü içeride kontrol ediyor. `confirm_payment` ve `bootstrap_first_admin` fonksiyonlarını yalnızca `service_role` çalıştırabiliyor. `audit()` fonksiyonu istemciye kapalı.
- Kayıtla yönetici ya da koç olunamıyor (`handle_new_user`). Rol ve veli alanı sütun yetkisiyle korunuyor.
- Davet token'ı 256 bit, veritabanında yalnızca SHA-256 özeti tutuluyor, davet tek kullanımlık ve süreli. E-posta doğrulanmış olmalı ve eşleşmeli. Bütün hatalar aynı genel mesajı veriyor.
- Açık yönlendirme kapatıldı (`lib/safe-path.ts`, `app/auth/callback/route.ts:8`, `AuthForms`, `Mfa`).
- `/panel` ve `/davet` sayfaları `no-store`. Davet sayfası `no-referrer`. `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff` ve HSTS ayarlı.
- Erişim her istekte veritabanında o anki ilişkiye göre denetleniyor. Bağlantı ya da atama kaldırıldığında açık oturumda da bir sonraki istekte erişim kesiliyor (test 04). **İstisna:** eski tablolar (bulgu 2 ve 3).
- Server Actions, Next.js'in yerleşik Origin/Host kontrolüyle CSRF'e karşı korunuyor. Simülasyon uç noktası ek Origin kontrolü yapıyor ve production'da kapalı.
- Denetim kaydına not ya da görev metni yazılmıyor (test ile doğrulanıyor).

---

## 2. OWASP ASVS 5.0, Seviye 2: ilgili başlıklarda durum

Sürüm, [OWASP ASVS GitHub deposundan](https://github.com/OWASP/ASVS) doğrulandı: son kararlı sürüm **5.0.0 (Mayıs 2025)**. Ana dalda 5.0.1 yama sürümü üzerinde çalışılıyor. Kontrol tarihi: 22.12.2026. Bölüm adları resmî sayfadan otomatik okunamadı, ASVS 5.0 yapısına göre verildi. Madde numaraları için asvs.owasp.org üzerinden teyit edin. "Kontrol edilmedi" olan satırlar için uygunluk iddia edilmez.

| ASVS 5.0 bölümü | Durum | Kanıt / eksik |
|---|---|---|
| V1 Kodlama ve temizleme (enjeksiyon) | Kısmen | SQL için yalnızca parametreli RPC ve PostgREST kullanılıyor, dinamik SQL yalnızca sabit listeli `format` içinde. `ilike` joker karakter sorunu var (bulgu 18). React varsayılan olarak çıktıyı kodluyor. Eski sayfalardaki HTML üretimi (blog gövdesi vb.) **kontrol edilmedi**. |
| V2 Doğrulama ve iş mantığı | Kısmen | Fiyat sunucuda belirleniyor, kilitler ve tekillik var. Eksikler: başarısız sonrası kurtarma yok (4), token üzerine yazılıyor (6), gelecekteki seans tamamlanabiliyor (9), koçun geç iptali hak yakıyor (8), iş akışı hız sınırları yok (12, 13). |
| V3 Web ön yüz güvenliği (CSP, çerçeve, başlıklar) | Kısmen | Başlıklar var. `unsafe-inline` var (21). Çerez özellikleri `@supabase/ssr` varsayılanlarına bırakılmış (**kontrol edilmedi**). |
| V4 API ve web servisleri | Kısmen | PostgREST yalnızca RLS ve yetkiyle açılıyor. Eski tablolarda RLS açığı var (2, 3). Ödeme geri dönüşü iyzico'dan sunucu tarafında teyit ediliyor, yanıt imzası doğrulanmıyor (19). |
| V5 Dosya işleme | Kontrol edilmedi | `denemeler` yükleme akışı ve depolama politikaları kapsam dışı ya da canlıda. |
| V6 Kimlik doğrulama | Kısmen | Koç ve yönetici için TOTP ile MFA var ve veritabanında zorunlu (`mfa_ok`). Ancak demo yönetim hesabı (1) ve MFA'sız `degeriz_is_coach` (2) bunu delik deşik ediyor. Parola politikası (en az 8 karakter), sızdırılmış parola kontrolü ve hız sınırı Supabase ayarlarında (**kontrol edilmedi**). Hesap varlığı ifşa ediliyor (17). MFA kurtarma süreci yok (26). |
| V7 Oturum yönetimi | Kısmen | Supabase oturumu kullanılıyor. "Tüm cihazlardan çıkış" var (`signOutEverywhere`). JWT içindeki `aal`, token süresi dolana kadar geçerli. Oturum süreleri ve yenileme token'ı ayarları **kontrol edilmedi**. |
| V8 Yetkilendirme | Kısmen | Yeni tablolarda nesne düzeyinde (IDOR'a karşı) RLS var ve testlerle doğrulanıyor. Eski tablolarda yetki atlatılabiliyor (1, 2, 3). Alan düzeyinde yetki yok (10). Herkese açık yardımcı fonksiyonlar bilgi sızdırıyor (16). |
| V9 Kendi içinde doğrulanan token'lar | Kısmen | `auth.jwt()->>'aal'` kullanılıyor. JWT doğrulamasını Supabase yapıyor (**kontrol edilmedi**). |
| V10 OAuth ve OIDC | Uygulanmaz / kontrol edilmedi | Sosyal giriş görülmedi. `exchangeCodeForSession` (PKCE) var. Supabase yönlendirme izin listesi **kontrol edilmedi**. |
| V11 Kriptografi | Uygulandı (kapsam dahilinde) | `gen_random_bytes(32)` ve SHA-256 özeti. iyzico için HMAC-SHA256. Kendi kriptografi kodu yazılmamış. |
| V12 Güvenli iletişim | Kısmen | HSTS (preload yok). Dış servislere TLS ile bağlanılıyor. Vercel ve Supabase TLS ayarları **kontrol edilmedi**. |
| V13 Yapılandırma | **Yok / zayıf** | Demo varsayılan olarak açık (1). Ödeme ortamı ile sağlayıcı adresi tutarsız (5). Gizli anahtarlar ortam değişkenlerinde, ancak `server-only` koruması kısmi. `app_config.payment_env` varsayılanı `simulation`. |
| V14 Veri koruma | Kısmen | Taslak notlar paylaşılmıyor, veli/öğrenci ayrımı var, görüşme bağlantıları ayrı tabloda. Fazla alan açığa çıkıyor (10), eski bağlar sürüyor (3), saklama ve imha süreleri tanımsız, dışa aktarma ve silme (ilgili kişi hakları) akışı yok. `no-store` yalnızca `/panel` ve `/davet` için açıkça ayarlı. |
| V15 Güvenli kodlama ve mimari | Kısmen | Bağımlılık sürümleri sabitlenmiş. Bağımlılık açığı taraması (`npm audit`) **kontrol edilmedi**. Eski ve yeni yetki modeli bir arada yaşıyor (mimari risk). |
| V16 Güvenlik kaydı ve hata yönetimi | Kısmen | Yeni işlemler `audit_log` tablosuna yazılıyor ve hassas metin kayda girmiyor. Eski yönetim işlemleri kayda yazılmıyor (15). Bazı hatalar teknik ayrıntı sızdırıyor (17). Uygulama kayıtları ve uyarılar **kontrol edilmedi**. |
| V17 WebRTC | Uygulanmaz | Görüşmeler harici bağlantılarla yapılıyor (20). |

---

## 3. Risk listesi

### 3.1 Çocuk verileri

1. **Toplu erişim:** Demo yönetim hesabı ve MFA'sız eski koç kontrolü, reşit olmayan öğrencilerin koç notlarına ve görüşme sayılarına toplu erişim sağlıyor (1, 2).
2. **Eski veli bağları:** Doğrulanmamış eski veli bağları erişim vermeye devam ediyor. Bağlantının kaldırılması bu bağları kesmiyor (3).
3. **Reşitlik sınırı:** Reşit öğrencinin onayı, küçükken verilen bir kayıtla geçerli sayılabiliyor. Doğum tarihi eksikse reşit öğrenci de reşit değil gibi işleniyor (11).
4. **Fazla alan erişimi:** Koç ve veli, öğrencinin iletişim bilgilerini ve doğum tarihini görüyor (10).
5. **Hassas içerik:** Koç metinlerinde sağlık bilgisi yazılmaması yalnızca uyarıya dayanıyor. Teknik bir engel yok (gerekirse anahtar kelime uyarısı eklenebilir).
6. **Eski e-posta paylaşımı:** `share_item`, öğrencinin test sonucunu e-posta ve WhatsApp bağlantısıyla eski veliye gönderiyor (kontrol edilemedi). Gönderilen e-posta, bağlantı kaldırıldıktan sonra geri alınamaz.
7. **İlgili kişi hakları:** Saklama, imha, erişim ve silme talepleri için bir akış yok. Velinin "temsil yetkisi" yalnızca yöneticinin serbest metin notuyla kanıtlanıyor.

### 3.2 Ödeme

1. Para çekildiği hâlde hakkın açılmadığı durumlar: başarısız sonrası başarılı ödeme, token'ın üzerine yazılması, tutar veya ortam uyuşmazlığı. Mutabakat ve kurtarma yok (4, 6).
2. Ortam yanlış yapılandırılırsa sandbox ödemesiyle canlı hak açılır (5).
3. Eski test satış yolu yeni kuralları atlıyor (7).
4. İade sistemden yapılmıyor, iyzico panelinden elle yapılıyor. İade ile hak düşümü arasında bağ yok (`credit_ledger.reason='iade_para'` tanımlı ama kullanılmıyor).
5. Geç iptal ve "gelmedi" kuralları tüketici hukuku açısından onaylanmamış (8, 9).
6. Fatura kesimi otomatik değil. TCKN ve adres yalnızca iyzico'ya gidiyor; fatura nasıl kesilecek, belirsiz.

### 3.3 Dış servisler

- **Supabase:** Veritabanı ve kimlik doğrulama. Bölgesi belgelenmemiş (`[bölge]`). Yurt dışı aktarım mekanizması belirlenmemiş. Auth hız sınırları, sızdırılmış parola kontrolü, e-posta şablonları ve yönlendirme izin listesi **kontrol edilmedi**.
- **Vercel:** Barındırma ve erişim kayıtları (davet token'ı yolda taşındığı için kayıtlara düşer, bulgu 22). Preview ortamları canlı veritabanına bağlıysa simülasyon ödemesi riski var: `ALLOW_PAYMENT_SIMULATION=1` ve `app_config.payment_env='simulation'` birleşirse ücretsiz hak açılır.
- **iyzico:** Ödeme kuruluşu. Alıcının TCKN'si, adresi ve IP'si iletiliyor. Yanıt imzası doğrulanmıyor.
- **E-posta sağlayıcısı (Resend):** Randevu e-postalarında ad, telefon ve not metni gidiyor. Herhangi bir adrese gönderim yapılabiliyor (12).
- **WhatsApp (`wa.me` bağlantısı):** Test sonucu metni URL içinde taşınıyor ve WhatsApp'a (Meta, yurt dışı) aktarılıyor.
- **YouTube-nocookie, Vimeo, Google Fonts, Unsplash, Pexels:** Ziyaretçinin IP adresi bu üçüncü taraflara gidiyor. Bu, çerez ve yurt dışı aktarım değerlendirmesine girer.

### 3.4 İşletme hesapları

- **Demo hesaplar** (özellikle yönetim) canlıda kaldırılmalı. Parolaları git geçmişinde duruyor.
- **İlk yönetici** `bootstrap_first_admin` ile service-role üzerinden atanıyor. Service-role anahtarını kimlerin tuttuğu belgelenmeli.
- **Eski `yonetim` profil rolü** ile yeni `admin` rolü bir arada. İki ayrı yetki modeli var. Eski rol kaldırılmalı ya da `user_roles` tablosuna taşınmalı.
- **Koç ve yönetici MFA'sı:** Kurtarma ve kayıp telefon süreci yok. Rolden çıkan personelin oturumunun kapatılması `signOut global` ile yapılmalı. Rol kaldırma şu an yalnızca veritabanı yetkisini kesiyor; bu yeterli, ancak süreç olarak da belgelenmeli.
- **Ortak hesaplar:** Supabase, Vercel, iyzico, Resend ve alan adı hesaplarında MFA, en az yetki ilkesi ve devir planı **kontrol edilmedi**.

---

## 4. Hukuki sorular (avukat ve mali müşavir için)

Kontrol tarihi: **22.12.2026**. kvkk.gov.tr ve mevzuat.gov.tr sayfalarının bir kısmı otomatik okumaya kapalıydı. Bu sayfalar için ikincil kaynak kullanıldı ve aşağıda **resmî metinden teyit edilmeli** diye işaretlendi. Aşağıdakiler hukuki görüş değildir, yalnızca sorulacak sorulardır.

### 4.1 KVKK: çocuk verisi, temsil, açık rıza ve aydınlatma

Kaynaklar:
- [KVKK, Çocuklar Tarafından Dikkat Edilmesi Gerekenler](https://www.kvkk.gov.tr/Icerik/8028/Cocuklar-Tarafindan-Dikkat-Edilmesi-Gerekenler-Brosur-) (bağlantı arama sonucundan alındı, içerik otomatik okunamadı; teyit edilmeli)
- [KVKK, Ebeveynler İçin Afişler](https://www.kvkk.gov.tr/Icerik/8026/Ebeveynler-Icin-Afisler)
- 6698 sayılı Kanun ve Aydınlatma Yükümlülüğü Tebliği: mevzuat.gov.tr (otomatik okunamadı; resmî metinden teyit edilmeli)

1. Koçluk hizmetinde reşit olmayan öğrencinin verisi (ad, sınıf, seans, koç notu, test sonucu) hangi hukuki sebebe dayanıyor: sözleşmenin ifası, meşru menfaat, açık rıza? Sözleşmeyi veli yapıyorsa, öğrencinin verisi için ayrıca velinin açık rızası gerekir mi?
2. Ayırt etme gücüne sahip, ancak reşit olmayan bir öğrencinin (ör. 15-17 yaş) kendi hesabını açması ve kendi verisini girmesi için veli onayı şart mı? Şartsa nasıl kanıtlanmalı? Şu an kayıt formunda veli onayı yok.
3. Velinin "temsil yetkisi" yöneticinin serbest metin notuyla kayda alınıyor. Hangi belge görülmeli (nüfus kaydı, velayet kararı vb.)? Bu belge saklanmalı mı? Boşanmış ya da ayrı yaşayan ebeveynlerde iki velinin de erişimi nasıl ele alınmalı?
4. 18 yaşını dolduran öğrencinin verisinin veliye açılması için kurgulanan "öğrenci izni" doğru mu? Bu izin açık rıza mı, yoksa başka bir hukuki sebep mi uygulanmalı? 18 yaşına girildiğinde mevcut veli erişimi otomatik olarak kapanmalı mı?
5. Kayıt formundaki "KVKK aydınlatma metnini okudum ve kabul ediyorum" kutusu ve randevu formundaki zorunlu "KVKK onay" kutusu, aydınlatma ile açık rızayı birleştiriyor ve hizmeti rızaya bağlıyor. Bu kutular ayrılmalı mı? Aydınlatma yalnızca bilgi verme olarak mı kalmalı?
6. Koç notlarına sağlık veya psikolojik bilgi yazılması (özel nitelikli veri, m.6) teknik olarak engellenmiyor, yalnızca uyarı var. Davranış programı (`behavior_programs`, `abc_logs`) özel nitelikli veri sayılır mı? Bu durumda hangi şartlar uygulanır?
7. VERBİS kaydı yükümlülüğü bu işletme için doğuyor mu?
8. Saklama ve imha süreleri ne olmalı (koç notu, seans kaydı, denetim kaydı, sipariş)? Hesap kapandığında hangi veriler hemen silinmeli?

### 4.2 Yurt dışına aktarım (m.9, 2024 değişikliği)

Kaynaklar:
- [Kişisel Verilerin Yurt Dışına Aktarılmasına İlişkin Usul ve Esaslar Hakkında Yönetmelik özeti (RG 10.07.2024, sayı 32598)](https://www.alomaliye.com/2024/07/10/kisisel-verilerin-yurt-disina-aktarilmasi/) (ikincil kaynak, resmî metinden teyit edilmeli)
- [KVKK, Standart Sözleşme Bildirim Modülü duyurusu](https://www.kvkk.gov.tr/Icerik/8043/Standart-Sozlesme-Bildirim-Modulu-Hakkinda-Kamuoyu-Duyurusu) (otomatik okunamadı)
- [KVKK, Yurt Dışına Aktarım sayfası](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim) (otomatik okunamadı)

Bu kaynaklara göre, yeterlilik kararı yoksa uygun güvencelerden biri gerekiyor: standart sözleşme, bağlayıcı şirket kuralları, taahhütname veya idari düzenleme. İmzalanan standart sözleşme, son imzadan sonra 5 iş günü içinde Kurum'a bildiriliyor. Arızi aktarım ise son çare: düzenli olmayan, tekil ve süreklilik arz etmeyen aktarımlar için kullanılabiliyor.

1. Supabase (bölgesi ne?), Vercel, Resend, iyzico'nun yurt dışındaki alt işleyenleri, WhatsApp, YouTube, Vimeo ve Google Fonts için aktarım mekanizması ne olacak? Bu sağlayıcılarla Kurul'un yayımladığı standart sözleşme imzalanabilir mi? İmzalanırsa 5 iş günlük bildirimi kim yapacak?
2. Sürekli işleme (barındırma) "arızi aktarım" sayılabilir mi? Kaynaklara göre sayılmaz; teyit edin.
3. Veritabanının Türkiye'de ya da AB bölgesinde barındırılması değerlendirmeyi değiştirir mi?
4. Çocuk verisi içeren aktarımlar için ek önlem gerekir mi?

### 4.3 Çerezler

Kaynak: [KVKK, Çerez Uygulamaları Hakkında Rehber](https://kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber). Okunan kopyada yayın bilgisi Temmuz 2025 (Yayın No. 69) olarak görünüyor; ilk sürüm 2022'deydi, güncel sürümü teyit edin.

Rehbere göre zorunlu çerezler (oturum açma vb.) genel olarak açık rıza gerektirmiyor. Reklam ve pazarlama çerezleri açık rıza gerektiriyor. Rıza önceden işaretlenmiş kutu ya da "devam ederek kabul" şeklinde alınamıyor. "Kabul" ve "Reddet" seçenekleri eşit ağırlıkta sunulmalı.

1. Site yalnızca Supabase oturum çerezlerini kullanıyor. Bu durumda yalnızca bilgilendirme yeterli mi?
2. YouTube-nocookie ve Vimeo yerleştirmeleri ile Google Fonts, üçüncü taraf çerez, yerel depolama ya da IP aktarımı yapıyor. Bunlar için rıza veya "tıkla-yükle" yöntemi gerekir mi?
3. "Gizlilik ve Çerez Politikası" metnindeki "analiz aracı kullanılmaz" beyanı, ileride bir analiz aracı eklenirse nasıl güncellenmeli?

### 4.4 Mesafeli sözleşmeler ve cayma hakkı

Kaynaklar:
- [Mesafeli Sözleşmeler Yönetmeliği, güncel metin (Lexpera)](https://www.lexpera.com.tr/mevzuat/yonetmelikler/mesafeli-sozlesmeler-yonetmeligi) (ikincil kaynak)
- [Resmî Gazete 27.11.2014](https://resmigazete.gov.tr/eskiler/2014/11/20141127-6.htm) (ilk metin)
- [Değişiklik, RG 24.05.2025](https://www.alomaliye.com/2025/05/24/mesafeli-sozlesmeler-yonetmeliginde-degisiklik-24-05-2025/)
- tuketici.ticaret.gov.tr (doğrudan okunamadı; teyit edilmeli)

Bu kaynaklara göre:
- m.9/2: Hizmet sözleşmelerinde cayma süresi sözleşmenin kurulduğu gün başlıyor.
- m.15/1-(h): "Cayma hakkı süresi sona ermeden önce, tüketicinin onayı ile ifasına başlanan hizmetler" istisna.
- m.15/1-(ğ): "Elektronik ortamda anında ifa edilen hizmetler veya tüketiciye anında teslim edilen gayrimaddi mallar" istisna.
- m.15'e 2022'de eklenen bazı bentler Danıştay'ca iptal edildi. Danıştay 10. Daire, E.2022/5534, K.2026/2753, 6.5.2026 tarihli kararla (ı), (j) ve (k) bentlerini iptal etti. Güncel durumu teyit edin.

Sorular:
1. Çok seanslı canlı koçluk paketi için cayma süresi ne zaman işler? İlk seans yapıldıktan sonra cayma hâlinde kullanılmamış seansların bedeli iade edilmeli mi? Kısmi iade nasıl hesaplanır?
2. (h) bendinin uygulanması için tüketicinin ifaya başlanmasına "onayı" nasıl ve ne zaman alınmalı? Şu an satın alma formunda bu onay için ayrı bir kutu yok.
3. Test paketleri anında erişilen dijital içerik olarak (ğ) bendine girer mi? Seans içeren paketler bu bende girmez mi?
4. Geç iptalde hakkın düşmesi, "gelmedi" kuralı ve koçun iptal etmesi hâlleri sözleşmede nasıl düzenlenmeli? Bu kurallar haksız şart sayılır mı? (Bkz. bulgu 8)
5. Alıcı veli, hizmeti alan reşit olmayan öğrenci. Sözleşmenin tarafı ve "tüketici" kim? Ön bilgilendirme ve sözleşme kime, hangi kalıcı veri saklayıcısıyla (e-posta, PDF) gönderilmeli? Şu an yalnızca onay kutusu var; sözleşme metni kalıcı olarak saklanmıyor ve gönderilmiyor.
6. Paket geçerlilik süresi (ör. 35 gün) dolduğunda kullanılmayan seanslar yanar mı? Bu kural tüketici mevzuatına uygun mu?

### 4.5 Ticari elektronik ileti (İYS)

Kaynaklar: [Ticaret Bakanlığı, İleti Yönetim Sistemi](https://ticaret.gov.tr/ic-ticaret/ticari-elektronik-iletiler/ileti-yonetim-sistemi-iys), iys.org.tr (doğrudan okunamadı). Sayfaya göre sistemin dayanağı 6563 sayılı Kanun'a 2017'de yapılan değişiklik ve 04.01.2020'de değiştirilen Ticari İletişim ve Ticari Elektronik İletiler Hakkında Yönetmelik.

1. Randevu onayı, seans hatırlatması ve "çocuğunuz sonuç paylaştı" bildirimleri bilgilendirme iletisi mi sayılır? Bunlar İYS onayı gerektirmez mi?
2. Kampanya veya paket tanıtım e-postası ya da WhatsApp mesajı gönderilecekse İYS kaydı ve onay toplama nasıl yapılmalı?
3. Velinin telefon numarasına WhatsApp ile gönderilen içerik (`wa.me` bağlantısı) ticari ileti sayılır mı?

### 4.6 Faturalama

Kaynaklar:
- [e-Fatura ve e-Arşiv mevzuatı özeti (VUK 509 Sıra No.lu Genel Tebliğ)](https://www.alomaliye.com/2023/10/30/elektronik-belge-mevzuati-e-fatura-ve-e-arsiv-fatura/) (ikincil kaynak)
- gib.gov.tr (doğrudan okunamadı; güncel eşikleri teyit edin)

Kaynağa göre internet üzerinden satış yapanlar için e-Arşiv zorunluluğu ciro eşiğine bağlı. 2022 ve sonrası için eşik 500.000 TL. Belge alanında e-Arşiv kullanmayan alıcılara kesilen ve vergiler dahil 5.000 TL'yi aşan faturalar ise e-Arşiv olmak zorunda. İnternet satışlarında faturada "Bu satış internet üzerinden yapılmıştır" ibaresi bulunmalı.

1. Bu işletme için e-Arşiv fatura zorunlu mu? Güncel eşik ne? Fatura kim adına kesilmeli: veli mi, öğrenci mi?
2. Fatura için TCKN ve adres şu an yalnızca iyzico'ya iletiliyor, sistemde saklanmıyor. Faturayı kesecek kişi bu bilgiyi nereden alacak? Saklama süresi ne olacak (VUK)?
3. Koçluk hizmetinin KDV oranı ne? Paket fiyatları "KDV dahil" olarak giriliyor.
4. Kullanılmamış seanslar için yapılan kısmi iadede fatura ve iade belgesi nasıl düzenlenir?
5. iyzico komisyonu ve para iadeleri muhasebeye nasıl yansıtılır?

---

## Ek: Yerel denemelerin özeti

Bütün kayıtlar kurgusaldır. Deneme komutları `tests/db/` dizinine eklenmedi.

| Deneme | Sonuç |
|---|---|
| `yonetim` profili, aal1: `koc_notlari` ve `gorusmeler` okuma ve ekleme | Okundu ve eklendi (bulgu 1, 2) |
| `yonetim` profili, aal2: `is_admin()` ve profil sayısı | `true`, bütün profiller görünüyor (bulgu 1) |
| Eski `parent_id` velisi, reşit ve onay vermemiş öğrenci: `koc_notlari` (veli) ve `gorusmeler` | Okundu. `is_active_guardian` = false (bulgu 3) |
| Atanmış koç, aal2: öğrencinin `email`, `phone`, `birth_date` ve `parent_id` alanları | Hepsi okundu (bulgu 10) |
| Başka bir kullanıcı: `is_adult(<öğrenci kimliği>)` | Sonuç döndü (bulgu 16) |
| `confirm_payment`: önce başarısız, sonra geçerli başarılı ödeme | `basarisiz`, ardından `siparis_kapali` (bulgu 4) |
| Koç, 2 saat kala kendi seansını iptal ediyor | `gec_iptal_hak_dustu`, kalan hak geri gelmedi (bulgu 8) |
| Koç, 3 gün sonraki seansı `complete_session` ile tamamlıyor | Kabul edildi (bulgu 9) |
| Reşit olmayan öğrenci `student_set_guardian_consent(true)` çağırıyor | Onay kaydedildi (bulgu 11) |
