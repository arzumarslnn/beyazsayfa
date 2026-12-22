# Teknik kurulum ve yayın rehberi

## Ortam değişkenleri (Vercel → Settings → Environment Variables)

| Değişken | Nerede | Açıklama |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | tümü | Supabase proje adresi ve herkese açık anahtar |
| `SUPABASE_SERVICE_ROLE_KEY` | yalnızca Production ve gerekiyorsa Preview | **Gizli.** Ödeme doğrulaması için. Tarayıcıya asla gitmez. |
| `IYZICO_API_KEY`, `IYZICO_SECRET_KEY` | Production | **Gizli.** Önce sandbox anahtarları |
| `IYZICO_BASE_URL` | Production | Sandbox: `https://sandbox-api.iyzipay.com`. Canlı: `https://api.iyzipay.com` |
| `PAYMENT_ENV` | tümü | `simulation`, `sandbox` ya da `live`. Veritabanındaki `app_config.payment_env` ile **aynı** olmalı. |
| `ALLOW_PAYMENT_SIMULATION` | yalnızca yerel geliştirme | `1` ise simülasyon sayfası açılır. Production'da kod bunu her durumda kapatır. |
| `NEXT_PUBLIC_SITE_URL` | Production | Örn. `https://degeriz.com.tr`. iyzico dönüş adresi bundan üretilir. |

> Vercel önizleme (Preview) dağıtımları varsayılan olarak canlı veritabanını kullanır. Yeni sistem için önizlemelerin **ayrı bir Supabase projesine** (test projesi) bakması önerilir.

## Veritabanı geçişleri

Sıra:
1. `20261222120000_gorusmeler_koc_notlari.sql`: canlıda zaten uygulandı.
2. `20261222170000_platform_v2.sql`: **canlıda yok.**
3. `20261222180000_ek_kurallar.sql`: **canlıda yok.**
4. `20261222190000_mutabakat_iade_onay.sql`: **canlıda yok.**

Önerilen yol:
1. Ayrı bir Supabase test projesi açın. Ücretsiz plan yeterli olabilir; ücretli işlem sahibin onayıyla yapılır.
2. Geçişleri önce oraya uygulayın.
3. Canlıya uygulamadan önce Supabase panelinden yedek alın: Database → Backups. Ücretsiz planda günlük yedek yoktur, `pg_dump` ile elle yedek alın.
4. Canlıya uygulayın. Hemen ardından `get_advisors` / Security Advisor uyarılarını kontrol edin.

**Geri alma:** Geçiş tek parça değildir. Sorun çıkarsa yedekten dönülür. Bu yüzden yedek zorunludur.

**Dikkat (eski yönetim hesabı):** `is_admin()` artık iki adımlı doğrulama istiyor. Geçiş uygulandığı anda eski "yonetim" hesabı, MFA kurana kadar yönetim verilerini boş görür. Kod da bu hesabı MFA sayfasına yönlendirir.

## İlk yönetici

Supabase SQL Editor'da, hesap siteden üye olduktan sonra şunu çalıştırın:

```sql
select public.bootstrap_first_admin('sahibin-eposta@ornek.com');
```

Bu komut yalnızca hiç yönetici yokken çalışır.

## Supabase Auth ayarları

- **Authentication → Sign In / Providers → Email:**
  - "Confirm email" açık olmalı. Davet kabulü, doğrulanmış e-posta ister.
  - "Leaked password protection" açılmalı.
- **Authentication → Multi-Factor:** TOTP açık olmalı. Varsayılan olarak açıktır.
- **URL Configuration:** Site URL ve Redirect URLs, yeni alan adını içermeli (`/auth/callback`).
- **Rate limits:** Varsayılanlar giriş ve kayıt denemelerini sınırlar. Kendi eklediğimiz bir hız sınırı yok (bkz. yayın değerlendirmesi).

## Ödeme ortamını değiştirmek

Ödeme ortamını değiştirmek için iki ayarın birlikte değişmesi gerekir:
- `app_config.payment_env` değeri, yalnızca sunucu anahtarıyla (SQL Editor'da) değiştirilir.
- Vercel'deki `PAYMENT_ENV` değeri.

```sql
update public.app_config set payment_env = 'sandbox', updated_at = now();
```

Veritabanı, siparişin açıldığı ortamla ödeme bildiriminin ortamı uyuşmazsa hak açmaz. Bu nedenle sandbox siparişi canlıya geçtikten sonra paket açamaz.

## Testler

```bash
npm install
npm run typecheck
npm run test:unit
npm run test:db      # PostgreSQL 16 gerekir; geçici bir veritabanı kurar, testten sonra kapatır
npx next build
```

`test:db`, Supabase'in kimlik katmanının küçük bir taklidini (`supabase/tests/local/00_supabase_stub.sql`) kurar. Ardından canlı tabloların yeniden kurulmuş hâlini (`01_baseline.sql`) ve geçişleri kurar.

> **Not:** `01_baseline.sql`, canlı veritabanı yalnızca okunarak elle yeniden kurulmuştur. Canlıdaki her ayrıntıyla birebir aynı olduğu doğrulanmadı. Bu yüzden geçişler önce bir test projesinde denenmelidir.

## iyzico

- Ödeme formu iyzico'nun sayfasında açılır. Kart bilgisi sunucumuza gelmez.
- Dönüş adresi `/api/odeme/sonuc`. Gelen bildirime güvenilmez. Sonuç iyzico'dan imzalı API çağrısıyla yeniden sorgulanır.
- Tutar kuruş olarak **birebir** karşılaştırılır.
- Şimdilik yalnızca tek çekim açık. Taksit açılırsa vade farkı tutarı değiştirebilir. Bu durumda doğrulama kuralının da güncellenmesi gerekir.
- Canlıya geçmeden önce iyzico sandbox'ta şu senaryolar denenmeli:
  - başarılı ödeme
  - başarısız ödeme
  - 3D Secure iptali
  - aynı bildirimin iki kez gelmesi
