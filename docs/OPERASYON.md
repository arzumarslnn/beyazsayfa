# Operasyon rehberi: ortamlar, alan adı, gizli ayarlar, yedek, izleme ve olay müdahalesi

**Hazırlanma ve kaynak kontrol tarihi:** 22.12.2026
**Kapsam:** `platform-v2` dalındaki kodun 22.12.2026 tarihli hâli. Kod değişirse bu belge de gözden geçirilmeli.
**Canlı adres:** https://beyazsayfa-vf95.vercel.app. Özel alan adı bağlı mı, bilinmiyor.

Bu belgede "resmî kaynak" denilen her bilgi, en alttaki **Kaynaklar** tablosunda bağlantısıyla yer alır. Metindeki `[K5]` gibi işaretler o tabloya gider. Tüm kaynaklar 22.12.2026'da kontrol edildi. Doğrulanamayan her şey **"kontrol edilemedi"** diye işaretlendi.

**Kısaltmalar ve roller**

- **Sahip:** İşletme sahibi. Bütün hesapların (alan adı, Vercel, Supabase, iyzico, e-posta, GitHub) sahibi odur. Ücretli her işlemi o onaylar.
- **İlknur:** İkinci koç. Günlük kullanıcı sorularını ilk karşılayan kişi.
- **Teknik destek:** Kod, veritabanı ve ayarlarla uğraşan kişi ya da ekip.
- **Gizli değer:** Parola, API anahtarı, kurtarma kodu. Bunlar **hiçbir zaman** sohbete, e-postaya, WhatsApp'a ya da koda yazılmaz. Sahip bu değerleri ilgili hizmetin kendi ayar ekranına kendisi girer.

---

## 0. Önce bilinmesi gereken 4 önemli bulgu

1. **Supabase'in hazır e-posta servisi gerçek kullanıcılara e-posta göndermez.** Varsayılan servis yalnızca projenin ekip üyelerinin adreslerine gönderir. Sınırı saatte 2 e-postadır ve hiçbir hizmet garantisi yoktur [K10][K11]. "Şifremi unuttum" ve "e-postanı doğrula" e-postalarının velilere ulaşması için **özel SMTP zorunludur** (bkz. Bölüm 2.4).
2. **Vercel'in ücretsiz Hobby planı yalnızca kişisel ya da ticari olmayan kullanım içindir** [K9]. Para kabul eden bir işletme sitesi için Pro planına geçiş kararını sahip vermeli. Karar en geç **canlı ödeme** aşamasından önce verilmeli; tanıtım sitesinin bugünkü durumunu da sahip değerlendirmeli.
3. **Supabase Free planında otomatik günlük yedek listelenmiyor.** Supabase, ücretsiz projeler için `db dump` ile düzenli elle yedek ve başka yerde saklamayı öneriyor [K12]. Ücretsiz proje 7 gün düşük kullanımda duraklatılabilir [K18].
4. **Vercel önizleme (Preview) dağıtımları şu an canlı veritabanını kullanıyor** (`docs/YAYIN_DEGERLENDIRMESI.md`). Bölüm 1.2'deki ayrım yapılmadan `platform-v2` dalı test edilmemeli.

---

## 1. Ortamlar ve aşamalar

### 1.1 Ortam haritası

| Ortam | Kod nerede çalışır | Veritabanı | Ödeme | Kim görür |
|---|---|---|---|---|
| Yerel | Geliştiricinin bilgisayarı | `npm run test:db` ile kurulan geçici PostgreSQL ya da test Supabase projesi | `simulation` | Yalnız geliştirici |
| Test | Vercel **Preview** | **Ayrı** test Supabase projesi | `simulation` ya da `sandbox` | Vercel girişi olanlar ve paylaşım bağlantısı verilenler |
| Canlı | Vercel **Production** | Canlı Supabase projesi | Önce kapalı, sonra `live` | Herkes |

**Kural:** Canlı veritabanının adresi ve anahtarları yalnızca **Production** kapsamında bulunur. Preview ve Development kapsamında yalnızca test projesinin değerleri bulunur.

### 1.2 Vercel ortam değişkeni kapsamları (Preview'in canlı veriye bağlanmasını önlemek)

Vercel'de her değişken için bir ya da birden fazla ortam seçilir: Production, Preview, Development [K4]. Preview değişkenleri, Production dalı dışındaki bütün dallara uygulanır. İstenirse tek bir dal için ayrı değer verilebilir. Dala özel değer, genel Preview değerinin yerine geçer [K4].

**Değişiklik eski sürümleri etkilemez.** Bir değişken değiştirildikten sonra ilgili ortam yeniden yayınlanmalıdır (redeploy). Mevcut dağıtımlar eski değerleri kullanmaya devam eder [K4]. `NEXT_PUBLIC_` ile başlayan değerler derleme sırasında sayfaya gömülür [K4]. Bu yüzden onlar da yeniden yayın ister.

Değişkenler "Config" ya da "Secret" olarak kaydedilir. Secret değerler kaydedildikten sonra panelde okunamaz, yalnızca değiştirilebilir [K4]. **Gizli bütün anahtarlar Secret olarak kaydedilmeli.**

Hedef ayar tablosu (Vercel → proje → Settings → Environment Variables):

| Değişken | Production | Preview | Development | Gizli mi? |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | canlı proje adresi | **test** proje adresi | test proje adresi | Hayır |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | canlı yayınlanabilir anahtar | **test** yayınlanabilir anahtar | test | Hayır (herkese açık anahtar) |
| `SUPABASE_SERVICE_ROLE_KEY` | canlı gizli anahtar | **test** projesinin gizli anahtarı. Canlınınki **asla** | test | **Evet, Secret** |
| `IYZICO_API_KEY`, `IYZICO_SECRET_KEY` | önce sandbox, canlı ödeme aşamasında canlı | yalnızca **sandbox** | boş ya da sandbox | **Evet, Secret** |
| `IYZICO_BASE_URL` | `https://sandbox-api.iyzipay.com`, canlı ödemede `https://api.iyzipay.com` | yalnızca sandbox adresi | sandbox | Hayır |
| `PAYMENT_ENV` | `app_config.payment_env` ile aynı | `simulation` ya da `sandbox` | `simulation` | Hayır |
| `ALLOW_PAYMENT_SIMULATION` | **eklenmez** | `1` (yalnız simülasyon testinde) | `1` | Hayır |
| `NEXT_PUBLIC_SITE_URL` | canlı adres (alan adı bağlanınca o) | test dalının sabit adresi (dala özel değer) | `http://localhost:3000` | Hayır |
| `RESEND_API_KEY` | canlı | boş bırakılabilir (test e-postası gerekmiyorsa) | boş | **Evet, Secret** |
| `EMAIL_FROM` | `Değerİz <bildirim@ALAN-ADINIZ>` | aynı biçim | — | Hayır |

Koddan notlar (bu proje için doğrulandı):
- Ödeme ortamı üç ayara bakar: veritabanındaki `app_config.payment_env`, siparişin açıldığı ortam ve `IYZICO_BASE_URL` adresinden çıkan ortam (`lib/payments.ts`, `lib/reconcile.ts`). Üçü uyuşmazsa ödeme başlamaz ya da hak açılmaz. `PAYMENT_ENV` de `app_config.payment_env` ile aynı tutulmalı (`docs/KURULUM_VE_YAYIN.md`).
- Production'da simülasyon kod tarafından her durumda kapalıdır (`lib/payments.ts`).
- `.env.example` içindeki `NEXT_PUBLIC_SITE_URL` (`beyazsayfa.vercel.app`) bugünkü canlı adresle (`beyazsayfa-vf95.vercel.app`) aynı değil. Production değeri, gerçek canlı adres olmalı. iyzico dönüş adresi bu değerden üretilir.

### 1.3 Erişimi kısıtlı önizleme (Vercel Deployment Protection)

Resmî bilgiler [K1][K2][K3]:
- **Standard Protection** bütün planlarda vardır. Production alan adları dışındaki bütün adresleri korur [K1].
- **Vercel Authentication** Hobby dahil bütün planlarda ek ücretsizdir. Yalnızca uygun erişimi olan Vercel kullanıcıları açabilir [K1][K2].
- **Password Protection** (parolayla koruma) **Hobby'de yoktur**. Pro'da korunan proje başına ayda 20 ABD dolarıdır [K1][K2].
- **Shareable Links** (paylaşım bağlantısı) bütün planlarda vardır. **Hobby'de hesap başına toplam 1 bağlantıyla** sınırlıdır [K2][K3]. Bağlantı, dağıtım sayfasındaki **Share** penceresinden "Anyone with the link" seçilerek açılır. "Only people with access" seçilerek geri alınır [K3].
- Ayar yeri: proje → **Settings** → **Deployment Protection** [K1].

**Öneri (ek ücret yok):** Standard Protection + Vercel Authentication. İlknur'un test sürümünü görmesi gerekirse tek paylaşım bağlantısı kullanılır. İş bitince bağlantı kapatılır. Parolayla koruma, Pro planı ve ek ücret gerektirdiği için şimdilik önerilmez.

**Kontrol edilemedi:** Korumalı bir Preview adresinde, iyzico sandbox ödeme sonrası tarayıcının `/api/odeme/sonuc` adresine dönüşünün korumaya takılıp takılmadığı. Sandbox testinde ilk iş bu denenmeli. Takılırsa Vercel'in bypass seçenekleri incelenir [K1]. Korumayı kapatmak çözüm değildir.

### 1.4 Aşamalar: giriş koşulu ve kontrol listesi

Bir aşamaya, ancak önceki aşamanın bütün maddeleri işaretlenince geçilir.

#### Aşama 1: Yerel
**Giriş koşulu:** Kod deposuna erişim. Canlı anahtar gerekmez.
- [ ] `.env.local` yalnızca test projesi değerlerini içeriyor. Canlı `SUPABASE_SERVICE_ROLE_KEY` yerel bilgisayarda **yok**.
- [ ] `npm run typecheck`, `npm run test:unit`, `npm run test:db`, `npx next build` geçiyor.
- [ ] `.env.local` dosyası git'e eklenmiyor.

#### Aşama 2: Test (ayrı Supabase projesi + Vercel Preview)
**Giriş koşulu:** Sahip, ayrı bir test Supabase projesi açtı (ücretsiz plan yeterli olabilir). Ücretli bir adım varsa sahip onaylar.
- [ ] Preview ve Development değişkenleri test projesini gösteriyor (Bölüm 1.2). Canlı proje adresi Preview'de **yok**.
- [ ] Bütün geçişler (`supabase/migrations/*.sql`) sırayla test projesine uygulandı. Security Advisor uyarıları okundu.
- [ ] Test projesinde yalnızca kurgusal kişiler var. Gerçek öğrenci verisi **yok**.
- [ ] Ödeme `simulation`, sonra iyzico **sandbox** ile denendi: başarılı, başarısız, 3D iptali, aynı bildirimin iki kez gelmesi (`docs/KURULUM_VE_YAYIN.md`).
- [ ] Yedekten geri yükleme bu projede bir kez denendi (Bölüm 4.4).

#### Aşama 3: Erişimi kısıtlı önizleme
**Giriş koşulu:** Aşama 2 tamam.
- [ ] Deployment Protection: Standard Protection + Vercel Authentication açık (Bölüm 1.3).
- [ ] Önizleme adresi oturum açmadan açılmıyor (gizli pencerede denenir).
- [ ] Paylaşım bağlantısı yalnızca İlknur'a verildi. İş bitince kapatılacağı tarih yazıldı: `____`.

#### Aşama 4: Halka açık tanıtım sayfaları
**Giriş koşulu:** Hukuki metinlerin taslak olduğu sayfalarda satış yok. İşletme bilgileri (unvan, adres, vergi no) tamam.
- [ ] Vercel planı kararı verildi (Hobby'nin ticari olmayan kullanım şartı [K9]).
- [ ] Alan adı bağlandı, e-posta bozulmadı (Bölüm 2). `www` ve çıplak alan adı aynı yere gidiyor.
- [ ] `NEXT_PUBLIC_SITE_URL` gerçek alan adı. Supabase Auth "Site URL" ve izinli yönlendirme adresleri yeni alan adını içeriyor (`docs/KURULUM_VE_YAYIN.md`).
- [ ] Kesinti takibi kuruldu ve bir deneme uyarısı alındı (Bölüm 5).
- [ ] Paket satın alma kartları gizli (Bölüm 8.1, `packages.active = false`) ya da ödeme ortamı kapalı.

#### Aşama 5: Gerçek üyelik (gerçek öğrenci ve veli verisi)
**Giriş koşulu:** Gerçek bir çocuğun verisi girilmeden önce aşağıdakilerin hepsi.
- [ ] Özel SMTP kuruldu. Şifre yenileme e-postası, ekip dışı bir adrese ulaştı (Bölüm 2.4).
- [ ] `/demo` ortak demo hesapları canlıdan kaldırıldı (`docs/YAYIN_DEGERLENDIRMESI.md` madde 5).
- [ ] Supabase Auth: "Confirm email" açık, "Leaked password protection" açık, TOTP açık.
- [ ] Sahip ve İlknur'un yönetici/koç hesaplarında iki adımlı doğrulama (MFA) kurulu. Kurtarma yöntemi kayıt altında (Bölüm 7b).
- [ ] Canlı veritabanı yedeği alındı ve test projesine geri yüklenerek doğrulandı (Bölüm 4).
- [ ] Supabase plan kararı verildi: Free (günlük yedek listelenmiyor [K12], 7 günlük düşük kullanımda duraklatılabilir [K18]) ya da Pro (son 7 günün günlük yedekleri [K12]).
- [ ] Haftalık elle yedek takvimi başladı. Sorumlu: `____`.
- [ ] KVKK aydınlatma metni hukukçu tarafından onaylandı.
- [ ] Bağımsız güvenlik incelemesi yapıldı (`docs/YAYIN_DEGERLENDIRMESI.md` madde 8).

#### Aşama 6: Canlı ödeme
**Giriş koşulu:** iyzico üye işyeri hesabı onaylandı. Sandbox senaryolarının hepsi test ortamında geçti.
- [ ] Vercel planı ticari kullanıma uygun (Hobby değil) [K9].
- [ ] Mesafeli satış, ön bilgilendirme ve iade metinleri hukukçu onaylı.
- [ ] Ödeme ortamını değiştirmeden **hemen önce** veritabanı yedeği alındı.
- [ ] Production: `IYZICO_*` canlı anahtarlar (Secret), `IYZICO_BASE_URL=https://api.iyzipay.com`, `PAYMENT_ENV=live`. Yeniden yayın yapıldı.
- [ ] Veritabanında `app_config.payment_env = 'live'` (SQL Editor). Üç ayar aynı.
- [ ] Sahip kendi kartıyla en düşük tutarlı paketi aldı. Hak açıldı. iyzico panelinde işlem görünüyor. Ardından iade akışı denendi.
- [ ] Bölüm 8'deki "satışı durdurma" komutları teknik destek tarafından hazır tutuluyor.

---

## 2. Alan adı ve e-posta geçişi

**Amaç:** Siteyi Vercel'e bağlarken mevcut e-postaların (MX kayıtları) çalışmaya devam etmesi.

**Bilinmeyenler (sahip doldurur):**
- Alan adı: `____` · Kayıt firması: `____` · DNS'i yöneten yer: `____`
- Kurumsal e-posta sağlayıcısı: `____` · Bugün çalışan adresler: `____`
- Eski site nerede barınıyor: `____`

### 2.1 Değişiklikten önce: mevcut DNS kayıtlarını dışa almak

1. Sahip, DNS'i yöneten panelde alan adının **bütün kayıtlarını** görür: A, AAAA, CNAME, MX, TXT (SPF, DKIM, doğrulama kayıtları), SRV, CAA.
2. Panel dışa aktarma (zone file / export) sunuyorsa dosyayı indirir. Sunmuyorsa her satırın ekran görüntüsünü alır. Ayrıca bir tabloya şunları yazar: tür, ad, değer, öncelik, TTL. (Panel düğme adları sağlayıcıya göre değişir. Kontrol edilemedi.)
3. Dosyayı tarihli adla parola yöneticisindeki güvenli nota ya da şifreli klasöre koyar: `DNS-yedek-GG.AA.YYYY`.
4. Teknik destek, internetten görünen kayıtları ayrıca kaydeder (karşılaştırma için):
   ```bash
   for t in A AAAA CNAME MX TXT CAA NS; do dig +short ALAN-ADINIZ $t; done
   dig +short www.ALAN-ADINIZ CNAME
   dig +short _dmarc.ALAN-ADINIZ TXT
   ```
5. Bir test e-postası gönderilip alınır. Sorunsuz çalıştığı not edilir. Geçişten sonra aynı test tekrarlanır.

### 2.2 Bağlama yöntemi: yalnızca site kayıtlarını değiştirmek (önerilen)

Vercel iki yöntem sunar. Mevcut DNS sağlayıcısında yalnızca sitenin kayıtlarını değiştirmek ya da ad sunucularını (nameserver) Vercel'e taşımak [K6].

**Öneri: ad sunucularını taşımayın.** Vercel'in kendi belgesi, yalnızca A ya da CNAME kaydını değiştirmenin diğer DNS kayıtlarını taşımayı gerektirmediğini söyler. Ad sunucusu taşınacaksa, önce MX ve doğrulama TXT kayıtları dahil bütün kayıtların Vercel'e kopyalanması gerekir [K6]. Yalnızca site kaydını değiştirmek, e-postaya dokunmaz.

Adımlar (DNS değişikliği **sahibin açık onayıyla** yapılır):
1. Vercel → proje → **Settings** → **Domains** → **Add Existing**. Alan adı girilir. Vercel `www` eklemeyi de önerir [K6].
2. Vercel'in o projeye özel gösterdiği değerler kullanılır: çıplak alan adı için **A** kaydı, `www` gibi alt alan adları için **CNAME** kaydı [K6]. Başka bir projeden ya da internetten değer kopyalanmaz.
3. Alan adı başka bir Vercel hesabında kullanılıyorsa Vercel bir TXT doğrulama kaydı ister [K6].
4. Mevcut DNS panelinde yalnızca `@` (çıplak alan adı) ve `www` için A/CNAME kayıtları değiştirilir. **MX, SPF, DKIM, DMARC ve diğer TXT kayıtlarına dokunulmaz.** Aynı ad için çakışan eski A/AAAA/CNAME kaydı varsa kaldırılır. Vercel, çakışan kayıtları "invalid configuration" sebebi olarak sayar [K6].
5. Vercel panelinde alan adı geçerli görünene kadar beklenir. DNS değişikliklerinin yayılması zaman alabilir [K6].
6. Kontrol: site yeni alan adında HTTPS ile açılıyor. Test e-postası hâlâ gidiyor ve geliyor. `dig MX` çıktısı 2.1'deki kayıtla aynı.
7. Alan adı bağlandıktan sonra: `NEXT_PUBLIC_SITE_URL` güncellenir ve yeniden yayın yapılır. Supabase Auth URL ayarları güncellenir. iyzico'daki site adresi bilgisi gerekiyorsa güncellenir.

**Geri dönüş:** Site açılmazsa A/CNAME kayıtları 2.1'deki eski değerlerine döndürülür. Eski site eski barındırmada silinmeden durmalı. Sahip, eski barındırmanın iptalini yeni sitenin en az 2 hafta sorunsuz çalışmasından sonra yapar.

Kayıt dosyasında e-posta sorunu çıkarsa Vercel'in önerisi, e-posta sağlayıcısının kayıtlarını geri yüklemektir [K6].

### 2.3 SPF, DKIM, DMARC

- **SPF:** Alan adı adına kimlerin e-posta gönderebileceğini söyleyen TXT kaydı. Bir alan adında birden fazla SPF kaydı **olmamalı** [K28]. Kurumsal e-posta sağlayıcısının mevcut SPF kaydı varsa, yeni bir gönderici (ör. Resend) **aynı ada** eklenecekse ikinci kayıt açılmaz, mevcut kayda eklenir. Daha güvenli yol, sistem e-postalarını bir **alt alan adından** göndermektir (ör. `bildirim.ALAN-ADINIZ`). Resend de gönderimi alt alan adından yapmayı önerir [K26a]. Böylece kurumsal e-postanın SPF kaydına hiç dokunulmaz.
- **DKIM:** Gönderici servisin verdiği TXT/CNAME kayıtlarıdır. Resend'in vereceği değerler Resend panelinde alan adı eklenince görünür. Kayıt değerleri burada yazılmadı (kontrol edilemedi, panelden alınacak).
- **DMARC:** SPF ve/veya DKIM açılmadan DMARC kullanılamaz [K27]. Başlangıç politikası `p=none` olmalı. Raporlar izlenip bütün gönderimler geçince `quarantine`, sonra `reject` politikasına geçilir [K26][K27]. Örnek başlangıç kaydı (ad: `_dmarc`, tür: TXT):
  ```
  v=DMARC1; p=none; rua=mailto:dmarc-raporlari@ALAN-ADINIZ
  ```
  Alan adında zaten bir DMARC kaydı varsa **ikincisi eklenmez**. Mevcut kayıt korunur, gerekiyorsa teknik destek düzenler.

### 2.4 Supabase Auth için özel SMTP (sistem e-postaları)

**Neden zorunlu:** Supabase'in varsayılan e-posta servisi yalnızca projenin ekip üyelerinin adreslerine gönderir. Diğer adresler "Email address not authorized" hatası alır. Sınır saatte 2 e-postadır ve bütün planlarda aynıdır. Servis "en iyi çaba" esasıyla, yalnızca deneme amaçlı verilir [K10][K11]. Yani bugün velilere **doğrulama ve şifre yenileme e-postası gitmez.**

**Kurulum (Aşama 5'ten önce):**
1. Sistem e-postaları için gönderici seçilir. Projede zaten Resend kullanılıyor (`lib/email.ts`). Resend'in SMTP bilgileri: sunucu `smtp.resend.com`, kullanıcı adı `resend`, parola bir Resend API anahtarı, port 465 (SSL) ya da 587 (STARTTLS) [K25]. Resend planı ve ticari kullanım şartı satın alma rehberinde ayrıca kontrol edilmeli (bu belgede kontrol edilmedi).
2. Resend'de gönderim alan adı (tercihen alt alan adı) eklenir, DKIM/SPF kayıtları DNS'e girilir, doğrulama beklenir (Bölüm 2.3).
3. Supabase'e ayrı bir Resend API anahtarı açılır. Sitenin `RESEND_API_KEY` anahtarıyla aynı anahtar kullanılmaz. Böylece biri sızarsa yalnız o yenilenir.
4. Supabase panelinde Authentication ayarlarındaki SMTP bölümü açılır. Sunucu, port, kullanıcı, parola ve gönderen adresi girilir [K10]. (Bölümün panel içindeki tam adı kontrol edilemedi.) Parolayı sahip kendisi girer.
5. Panelden özel SMTP açılınca e-posta sınırı saatte 30'a çıkar. Management API ile açılırsa sınır, `rate_limit_email_sent` ayarlanana kadar 2'de kalır [K10]. Gerekirse sınır Auth hız sınırı ayarlarından değiştirilir [K11].
6. **Kontrol:** Ekip dışından bir adresle (ör. sahibin kişisel e-postası) kayıt olunur. Doğrulama e-postası gelir. "Şifremi unuttum" e-postası gelir. E-posta başlığında `dmarc=pass` görülür [K26].

---

## 3. Gizli ayarlar

### 3.1 Hangi değer nerede, kim girer

| Değer | Nerede saklanır | Kim girer / görür | Sızarsa etkisi |
|---|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` (gizli sunucu anahtarı) | Vercel (Production, Secret) + parola yöneticisi | Sahip girer. Teknik destek yalnızca gerektiğinde kullanır | **Çok yüksek.** Bütün yetki kurallarını atlar. Bütün öğrenci verisi okunur ve değiştirilir. Ödeme onaylanmadan hak açılabilir |
| `IYZICO_API_KEY`, `IYZICO_SECRET_KEY` | Vercel (Production, Secret) + parola yöneticisi | Sahip | **Yüksek.** iyzico adına API çağrısı yapılabilir |
| `RESEND_API_KEY` (site) ve Supabase SMTP anahtarı | Vercel / Supabase SMTP ayarı | Sahip | Orta. Alan adınız adına e-posta gönderilebilir (oltalama) |
| Supabase veritabanı parolası | Yalnız parola yöneticisi | Sahip. Teknik destek yedek alırken geçici kullanır | Çok yüksek. Doğrudan veritabanı erişimi |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel, `.env.example` | Herkese açıktır | Düşük. Tarayıcıya zaten gider; korumayı veritabanı kuralları sağlar |
| Hesap parolaları ve MFA kurtarma kodları (Vercel, Supabase, iyzico, alan adı, e-posta, GitHub) | Parola yöneticisi + kâğıt kurtarma kodları kasada | Yalnız sahip | Hesabın ele geçirilmesi |
| Yedek şifreleme parolası | Parola yöneticisi + kâğıtta ikinci kopya | Sahip | Yedekler açılır |

**Kurallar:**
- Gizli değer koda, `.env.example` dosyasına, sohbete, e-postaya ya da ekran görüntüsüne girmez.
- Canlı gizli anahtar yalnızca **Production** kapsamındadır. Preview'de test projesinin anahtarı vardır (Bölüm 1.2).
- Her anahtar yenilendiğinde tarihi Bölüm 9.4'teki tabloya yazılır.
- Planlı yenileme: gizli anahtarlar yılda bir kez ve bir ekip üyesi ayrıldığında yenilenir.

### 3.2 `SUPABASE_SERVICE_ROLE_KEY` sızarsa: adım adım

Önce hangi tür anahtar kullanıldığına bakılır. Supabase panelinde **Settings > API Keys** bölümünde iki tür vardır: yeni tip `sb_secret_...` gizli anahtarlar ve eski tip (legacy) `service_role` anahtarı [K15][K16]. Projede yayınlanabilir anahtar yeni tip (`sb_publishable_...`). Gizli anahtarın hangi tip olduğu bu belgeyi yazarken görülmedi (kontrol edilemedi).

Supabase'in resmî sırası [K16]:
1. **Sızıntının kaynağını kapat** (ör. anahtarın yazıldığı dosya, paylaşılan ekran, açık depo). Aksi hâlde yeni anahtar da aynı yoldan sızar. Anahtar fiilen kötüye kullanılıyorsa beklemeden 4. adıma geç. Bu durumda site kısa süre ödeme onaylayamaz; kabul edilir.
2. **Yeni gizli anahtar oluştur:** Supabase → **Settings > API Keys** [K16]. Değeri sahip kopyalar ve doğrudan Vercel'e girer.
3. **Vercel'de değiştir ve yeniden yayınla:** Production'daki `SUPABASE_SERVICE_ROLE_KEY` güncellenir, sonra yeniden yayın yapılır (eski dağıtımlar eski değeri kullanır [K4]). Kontrol: yönetici panelinde "Yeniden sorgula" çalışıyor, test ödemesi hak açıyor.
4. **Eski anahtarı kaldır:**
   - Yeni tip anahtar: **Settings > API Keys** bölümünden silinir. Silme geri alınamaz [K16].
   - Eski tip `service_role`: aynı bölümde eski tip anahtarlar devre dışı bırakılır. Ayrıca eski JWT sırrı (legacy JWT secret) iptal edilir [K16]. Eski tip anahtar kullanılıyorsa tarayıcı tarafındaki eski `anon` anahtarı da yayınlanabilir anahtarla değiştirilir [K16]. Eski tip anahtarlar, bir istemciyi düzeltmek için **yeniden açılmaz** [K16].
   - Eski JWT anahtarlarını döndürmek bütün bağlantıları hemen keser. Yeni değerler yayınlanana kadar kesinti olur [K17]. Bu yüzden uygunsa önce yeni tip anahtarlara geçilir [K17].
5. **Zarar kontrolü:** Teknik destek, sızıntı süresince `audit_log`, `orders` (beklenmedik `odendi`), `entitlements`, `user_roles` (yeni yönetici) tablolarına bakar. Kullanıcı oturumlarının bu işlemden etkilenip etkilenmediği resmî belgede yazmıyor (kontrol edilemedi).
6. Öğrenci verisine erişilmiş olabilir. Bu bir kişisel veri ihlali şüphesidir: Bölüm 7e ve KVKK değerlendirmesi.

### 3.3 iyzico anahtarları sızarsa: adım adım

**Kontrol edilemedi:** iyzico'nun canlı panelinde anahtar yenileme düğmesinin adı ve yeri. Resmî belgede yalnızca sandbox panelindeki yol var: Settings > Merchant Settings > API Keys > Show detail [K29]. Yenilemenin panelden mi destekten mi yapıldığı belgede yazmıyor.

1. **Hemen iyzico'yu ara ya da destek kaydı aç:** "API anahtarımızın sızdığından şüpheleniyoruz, yenilenmesini ve eski anahtarın iptalini istiyoruz." Sahip yapar, çünkü üye işyeri hesabı sahibe aittir.
2. **Satışı durdur:** Teknik destek Bölüm 8.1'deki paket gizleme komutunu çalıştırır. Gerekirse Vercel'den `IYZICO_API_KEY` ve `IYZICO_SECRET_KEY` silinir ve yeniden yayın yapılır. Bu durumda ödeme başlatılamaz. Not: Anahtarlar silinirse ödeme sonrası doğrulama da çalışmaz. O sırada ödeme yapan kişinin siparişi "bekliyor" kalır, sonra Bölüm 7c ile çözülür.
3. **Yeni anahtarları gir:** Sahip yeni anahtarları Vercel Production'a Secret olarak girer, yeniden yayın yapılır. Sahibin kartıyla küçük bir deneme yapılır.
4. **Kontrol:** iyzico panelinde sızıntı süresindeki işlemler gözden geçirilir. Tanınmayan iade ya da işlem varsa iyzico'ya bildirilir.

### 3.4 Diğer anahtarlar

- **Resend anahtarı:** Resend panelinde yeni anahtar açılır, Vercel'e (ve SMTP için Supabase'e) girilir, eskisi silinir. (Resend panel adımları kontrol edilemedi.)
- **Veritabanı parolası:** Supabase veritabanı ayarlarından sıfırlanır [K13]. Yedek komutlarında kullanılan bağlantı dizeleri güncellenir.

---

## 4. Yedek ve geri yükleme

### 4.1 Plana göre Supabase yedekleri (resmî)

| Plan | Otomatik günlük yedek | PITR (belirli bir ana dönüş) |
|---|---|---|
| Free | Belgede listelenmiyor. Supabase, `db dump` ile düzenli elle yedek ve dış yerde saklama öneriyor [K12] | Yok [K12] |
| Pro | Son 7 günün günlük yedekleri [K12] | Ek ücretli eklenti [K12] |
| Team | Son 14 gün [K12] | Ek ücretli eklenti [K12] |

Diğer resmî notlar [K12]:
- Günlük yedekler panelden geri yüklenir. Fiziksel yedekler indirilemez. İndirilebilir dosya için elle mantıksal yedek (CLI ya da `pg_dump`) gerekir.
- **Storage'a yüklenen dosyalar veritabanı yedeğine dahil değildir.** Bu proje şu an Storage kullanmıyor gibi görünüyor (kodda `storage` çağrısı görülmedi). Kullanmaya başlarsa ayrı yedek gerekir.
- PITR açıldığında günlük yedekler alınmaz. PITR fiziksel yedeğe dayanır ve belirli bir Postgres sürümü ister [K12].
- Panel yolu "Database → Backups" `docs/KURULUM_VE_YAYIN.md` içinde geçiyor. Bu belgeyi yazarken panel görülmedi (kontrol edilemedi).

**Öneri:** Gerçek üyelik başlamadan Supabase Pro'ya geçiş sahibin kararına sunulur. Plan ne olursa olsun haftalık elle yedek **ayrıca** alınır. Çünkü panel yedeği aynı sağlayıcıda durur, indirilemez ve hesap kaybında işe yaramaz.

### 4.2 Haftalık elle yedek (plandan bağımsız)

**Sıklık:** Her pazartesi. Ayrıca her veritabanı geçişinden ve ödeme ortamı değişikliğinden **hemen önce**.
**Sorumlu:** Teknik destek alır, sahip saklama yerini onaylar.
**Gerekenler:** Supabase CLI. Resmî belgeye göre `db dump`, `pg_dump`'ı bir kapsayıcı (container) içinde çalıştırır [K14]. Bu yüzden Docker gerekebilir (belgeden çıkarım, kontrol edilemedi). Ayrıca `psql`, `gpg`.

Bağlantı dizesi: Supabase'in doğrudan bağlantı dizesi kullanılır. Ağda IPv6 yoksa oturum havuzu (session pooler) dizesi kullanılır [K13]. Parola dizeye komut satırında yazılmaz. Ortam değişkeninden okunur ve terminal geçmişine düşmez.

Supabase'in resmî üç dosyalı yedeği [K13]:
```bash
# Parolayı ekrana basmadan oku (terminal geçmişine yazılmaz)
read -rs -p "Canlı DB bağlantı dizesi: " DB_URL; echo
TARIH=$(date +%Y-%m-%d)
mkdir -p "yedek-$TARIH" && cd "yedek-$TARIH"
supabase db dump --remote="$DB_URL" -f roles.sql --role-only
supabase db dump --remote="$DB_URL" -f schema.sql
supabase db dump --remote="$DB_URL" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
```
> Komutlar resmî belgedeki biçimle yazıldı [K13]. Kurulu CLI sürümünde bayrak adı farklı olabilir. İlk kullanımda `supabase db dump --help` ile kontrol edilmeli (kontrol edilemedi).

Not: Varsayılan `db dump`, `auth` ve `storage` şemalarını ve eklenti şemalarını şema dökümüne almaz. Veri ve özel rolleri de varsayılan olarak içermez [K14]. Bu yüzden üç ayrı komut çalıştırılır. `auth` ya da `storage` şemasına eklenmiş özel tetikleyici ya da kurallar ayrıca taşınır. Auth ayarları, API anahtarları ve proje ayarları yedekte yoktur, elle yeniden kurulur [K13].

Bunlara ek olarak sipariş kayıtlarının **okunabilir** kopyası alınır (felaket anında tek başına işe yarar):
```bash
for t in orders entitlements credit_ledger sessions refund_requests audit_log; do
  psql "$DB_URL" -c "\copy (select * from public.$t) to '$t.csv' csv header"
done
psql "$DB_URL" -Atc "select 'orders', count(*) from public.orders union all select 'profiles', count(*) from public.profiles union all select 'entitlements', count(*) from public.entitlements" > sayimlar.txt
```

**Şifreleme ve saklama (zorunlu; yedek çocukların kişisel verisini içerir):**
```bash
cd .. && tar czf "yedek-$TARIH.tar.gz" "yedek-$TARIH"
gpg --symmetric --cipher-algo AES256 "yedek-$TARIH.tar.gz"   # parola: parola yöneticisindeki "Yedek şifreleme parolası"
shred -u "yedek-$TARIH.tar.gz" && rm -rf "yedek-$TARIH"       # şifresiz kopyaları sil
```
- Yalnızca `.gpg` dosyası saklanır. **İki ayrı yerde:** (1) sahibin bulut depolaması, (2) şifreli harici disk.
- Saklama süresi: son 8 haftalık yedek + her ayın ilk yedeği 12 ay. Daha eskiler silinir. (Süre KVKK saklama politikasıyla hukukçu tarafından onaylanmalı.)
- Şifreleme parolası kaybolursa yedekler açılmaz. Parola yöneticisinde ve kasadaki kâğıtta durur.

### 4.3 Yedek günlüğü

| Tarih | Alan | Dosya adı | `sayimlar.txt` (orders / profiles / entitlements) | Geri yükleme testi yapıldı mı? |
|---|---|---|---|---|
| | | | | |

### 4.4 Yedeğin doğrulanması: ayrı test veritabanına geri yükleme

**Sıklık:** İlk yedekte, sonra ayda bir. **Asla canlı projeye yüklenmez.**

1. Hedef: ayrı test Supabase projesi (ya da yalnız geri yükleme için açılan boş proje). Test projesinde önemli test verisi varsa önce o proje sıfırlanır ya da yeni proje açılır.
2. Yedek çözülür: `gpg -d yedek-TARIH.tar.gz.gpg | tar xz`
3. Resmî geri yükleme komutu [K13]:
   ```bash
   read -rs -p "TEST DB bağlantı dizesi: " TEST_URL; echo
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file roles.sql --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql --dbname "$TEST_URL"
   ```
   Bilinen hata ve çözümleri (`supabase_admin` sahiplik satırları, `cli_login_postgres` rolü) resmî belgede var [K13].
4. Doğrulama: test projesinde aynı sayım sorgusu çalıştırılır ve `sayimlar.txt` ile karşılaştırılır. Rastgele bir siparişin `orders` → `entitlements` → `credit_ledger` zinciri kontrol edilir. Test projesinde siteye kurgusal bir hesapla girilir.
5. Sonuç 4.3'teki tabloya yazılır. Test bitince test projesindeki gerçek kişisel veriler silinir. Gerçek veri test projesinde bekletilmez.

---

## 5. İzleme

> **Açık not:** Bu bölümdeki araçlar kurulup bir deneme uyarısı alınana kadar sitenin "izlendiği" söylenemez. 22.12.2026 itibarıyla **hiçbir kesinti takibi ve hata bildirimi kurulu değildir.**

### 5.1 Kesinti takibi (ücretsiz)

**Öneri: UptimeRobot Free.** Resmî fiyat sayfasına göre 50 izleyici ve 5 dakikalık kontrol aralığı sunuyor. Kişisel ve ticari projeler için uygun olarak tanımlanıyor [K23]. Ücretsiz planda e-posta uyarısının dahil olduğu fiyat tablosundan net okunamadı (kontrol edilemedi). Kurulumda bir deneme uyarısıyla doğrulanır.
- İzleyici 1: ana sayfa (`https://ALAN-ADINIZ/`), HTTP durumu.
- İzleyici 2: `https://ALAN-ADINIZ/giris` (Supabase'e bağlı sayfa).
- Uyarı alıcıları: sahip + teknik destek.

**Yedek seçenek: Better Stack.** Ücretsiz katman 10 izleyici, 1 durum sayfası, Slack ve e-posta uyarısı içeriyor. Ancak "kişisel projeler için ücretsiz gözlemlenebilirlik" olarak tanımlanıyor [K24]. Ticari kullanıma uygunluğu kontrol edilemedi. Yalnızca UptimeRobot uygun olmazsa ve koşulu kontrol edildikten sonra kullanılır.

### 5.2 Vercel ve Supabase kayıtları

- **Vercel çalışma kayıtları (Runtime Logs):** proje → **Logs**. Saklama süresi Hobby'de **1 saat**, Pro'da 1 gün [K7]. Yani Hobby'de bir hata 1 saat içinde incelenmezse kaydı kaybolur. 5xx yanıtlar kırmızı "Error" olarak işaretlenir [K7]. Kayıtları dışa akıtma (Drains) Hobby'de yok, Pro'da var [K8].
- **Vercel derleme kayıtları:** Production dağıtım kartından açılır [K7].
- **Supabase kayıtları:** Supabase panelinde API, Auth ve veritabanı kayıtları görülebilir. Plana göre saklama süreleri bu çalışmada kontrol edilemedi.
- **Uygulama içi kayıt:** `audit_log` tablosu (yönetici panelinde son kayıtlar). Bu bir izleme aracı değil, sonradan inceleme kaydıdır.

### 5.3 Hata bildirimi

**Durum: kurulu değil.** Kodda hata bildirimi servisi yok. Ödeme sonrası hatalar kullanıcıya "beklemede" olarak döner. Yönetici panelinde "15 dakikadan uzun bekleyen" siparişler listelenir (`app/panel/yonetici/page.tsx`). Bu liste **ancak birisi panele bakarsa** görülür.

Geçici yöntem (araç kurulana kadar):
- İlknur ya da sahip, ödeme alınan günlerde günde bir kez yönetici panelindeki "inceleme bekleyen ödeme" listesine bakar.
- Teknik destek, haftalık yedek gününde Vercel kayıtlarında `level:error` filtresine bakar (Hobby'de yalnız son 1 saat görünür [K7]).

Bir hata bildirim servisinin seçimi (ör. ücretsiz katmanlı bir servis ya da Vercel Pro + Drains) satın alma rehberinde ayrıca değerlendirilmeli. Bu belgede hiçbir servis doğrulanmadı.

---

## 6. Güncellemeler

### 6.1 Sıklık

| Tür | Sıklık | Kim | Nasıl |
|---|---|---|---|
| Güvenlik güncellemesi (özellikle `next`, `@supabase/*`) | Duyurudan sonra en geç 7 gün; kritikse aynı gün | Teknik destek | Test projesinde dene → Preview → Production |
| Normal sürüm güncellemesi | Ayda bir, toplu | Teknik destek | Aynı sıra |
| Büyük sürüm (ör. Next 15 → 16) | Planlı, ayrı iş | Teknik destek + sahip onayı | Ayrı dal, tam test |

`package.json` sürümleri sabitlenmiş durumda (ör. `next 15.5.28`). Güncelleme kendiliğinden olmaz. Her güncellemeden sonra şunlar çalışmalı: `npm run typecheck`, `npm run test:unit`, `npm run test:db`, `npx next build`.

### 6.2 Dependabot (proje GitHub'daysa)

Proje klasöründe `.github` yok. Kodun GitHub'da olup olmadığı bu çalışmada görülmedi (kontrol edilemedi).

- **Güvenlik güncellemeleri:** depo → **Settings** → "Security and quality" altında **Advanced Security** → "Dependabot security updates" yanında **Enable**. Yazma yetkisi olan kullanıcılar açabilir [K22].
- **Sürüm güncellemeleri:** depoda `.github/dependabot.yml` dosyası işlenerek açılır. Dosya `version: 2` ile başlar [K21]. Önerilen içerik (teknik destek ekler; bu belge dosyayı oluşturmaz):
  ```yaml
  version: 2
  updates:
    - package-ecosystem: "npm"
      directory: "/"
      schedule:
        interval: "monthly"
  ```
  `schedule.interval` kontrol sıklığını belirler. Varsayılan olarak yalnızca doğrudan bağımlılıklar güncellenir [K21].
- Dependabot'un açtığı her değişiklik **otomatik birleştirilmez**. Testler geçmeden Production'a alınmaz.

---

## 7. Olay müdahalesi

Her olayda önce bir **olay kaydı** açılır (tarih-saat, kim fark etti, ne oldu, ne yapıldı). Kişisel veri içeriği kayda kopyalanmaz. Yalnızca "hangi kayıt, kime" bilgisi yazılır. Bu kayıt KVKK açısından da gereklidir. Veri sorumlusu bütün kişisel veri ihlallerini belgelemelidir [K30].

### 7a. Bir bilgi yanlış öğrenciye ya da veliye paylaşıldı

Olası durumlar: koç notu yanlış öğrenciye paylaşıldı, veli yanlış öğrenciye bağlandı, koç yanlış öğrenciye atandı.

**İşletmenin ilk 3 adımı:**
1. **Erişimi hemen kes.**
   - Yanlış veli bağlantısı: yönetici panelinden bağlantı kaldırılır ("admin_revoke_guardian_link" işlemi).
   - Yanlış koç ataması: yönetici panelinden atama bitirilir.
   - Paylaşılmış not: koç bunu panelden **geri alamaz** (yalnız taslaklar silinebilir). İlknur ya da sahip teknik desteği arar. Teknik destek notu SQL Editor'den taslağa çeker: `update public.notes set status='taslak', shared_at=null where id='NOT-ID';`
2. **Kaydet:** Ne paylaşıldı (içerik değil, tür), kime, ne zaman paylaşıldı, ne zaman kapatıldı. Görülüp görülmediği bilinmiyorsa "bilinmiyor" yazılır. Teknik destek `audit_log` kaydından paylaşım saatini çıkarır.
3. **Hukuk değerlendirmesi başlat:** Bu bir kişisel veri ihlali olabilir ve veri çocuğa ait olabilir. KVKK Kurulu kararına göre veri sorumlusu, ihlali öğrendikten sonra gecikmeksizin ve **en geç 72 saat** içinde Kurul'a bildirir. İlgili kişilere de makul en kısa sürede bilgi verilir [K30]. Bildirimin gerekip gerekmediğine hukukçu karar verir. **72 saat, ihlalin öğrenildiği andan sayılır.** Hukukçuya aynı gün ulaşılmalı.

### 7b. Bir kullanıcı hesabına erişemiyor / MFA telefonu kayıp

**Veli ya da öğrenci (MFA yok, parola unutuldu):**
1. Kullanıcı `/sifremi-unuttum` sayfasını kullanır. **Özel SMTP kurulmadan bu e-posta gerçek kullanıcıya gitmez** [K10] (Bölüm 2.4).
2. E-posta gelmediyse: spam klasörü kontrol edilir. Ardından teknik destek Supabase Auth kayıtlarında gönderim hatasına bakar. Saatlik e-posta sınırına takılmış olabilir [K11].
3. Kullanıcının e-posta adresinin kendisine ait olduğundan emin olunmadan hesap bilgisi değiştirilmez. Telefonla arayan kişiye hesap bilgisi verilmez.

**Koç ya da yönetici (MFA telefonu kayıp):**
1. **Kimliği doğrula:** Sahip ya da İlknur, kişiyi bilinen telefon numarasından geri arayarak ya da görüntülü görüşmeyle doğrular. Yalnızca e-postayla gelen talep yeterli değildir.
2. **Teknik destek MFA faktörünü siler:** Supabase'in yönetici API'sindeki `auth.admin.mfa.deleteFactor` işlevi kullanılır. Bu işlev sunucu anahtarı gerektirir. Silinen faktörle `aal2` seviyesine çıkmış oturumlar `aal1` seviyesine düşer [K19]. Supabase panelinde bir kullanıcının faktörünü silen düğme olup olmadığı ve SQL ile doğrudan silmenin resmî olarak desteklenip desteklenmediği **kontrol edilemedi**. Supabase'in MFA belgesi kurtarma kodundan söz etmiyor. Kullanıcı yalnızca `aal2` oturumdayken kendi faktörünü kaldırabiliyor [K20]. Uygulamada kurtarma kodu yok (`docs/YAYIN_DEGERLENDIRMESI.md` madde 9).
3. **Yeniden kurulum:** Kişi giriş yapar, `/panel/guvenlik` sayfasında yeni telefonla MFA kurar. Olay kaydına "MFA sıfırlandı, kim doğruladı" yazılır. Telefon çalınmışsa kişinin parolası da değiştirilir.

**Önlem:** Sahip ve İlknur'un ikisi de yönetici olur. İkisi de MFA'yı ikinci bir cihaza (ör. tablet) ya da yedekli bir doğrulayıcı uygulamaya kurar. Supabase, Vercel, iyzico, alan adı ve e-posta hesaplarının **kendi** kurtarma kodları kâğıda yazılıp kasada saklanır.

### 7c. Tahsilat görünüyor ama paket açılmamış (sipariş "bekliyor")

Kodun davranışı (doğrulandı): Hak, yalnızca ödeme iyzico'dan sunucu tarafında yeniden sorgulanıp veritabanındaki `confirm_payment` kontrollerinden (tutar, para birimi, ortam, sağlayıcı) geçince açılır. `confirm_payment` yalnızca sunucu anahtarı (`service_role`) ile çağrılabilir (`20261222170000_platform_v2.sql`). Tutar ya da ortam uyuşmazsa hak açılmaz. iyzico ödeme numarası `review_payment_id` alanında saklanır (`20261222190000_mutabakat_iade_onay.sql`).

**İşletmenin ilk 3 adımı:**
1. **Müşteriyi sakinleştir, tekrar ödeme yaptırma:** "Ödemeniz kayıtlı, kontrol ediyoruz. Lütfen tekrar ödeme yapmayın." Sipariş tarihi, saat ve alıcının e-postası alınır. Kart bilgisi istenmez.
2. **iyzico panelinde ödemeyi bul:** İşlem başarılı mı, tutar ne, iyzico ödeme numarası ne? Bu bilgiler not edilir. (Canlı iyzico panelinin menü adları kontrol edilemedi.)
3. **Yönetici panelinde "Yeniden sorgula":** `/panel/yonetici` → "inceleme bekleyen ödemeler" listesi → ilgili siparişte **Yeniden sorgula**. Bu düğme ödemeyi iyzico'dan tekrar sorgular. Doğrulanırsa hak açılır. Sonuç "tutar ya da ortam uyuşmuyor" ise işlem durdurulur ve teknik destek aranır.

**Teknik destek ne yapar (yeniden sorgulama çözmezse):**
- Siparişe bakar: `select id, status, failure_code, env, provider, amount_kurus, currency, review_payment_id, created_at from public.orders where id = 'SIPARIS-ID';` ve `select payment_env from public.app_config;`
- `failure_code = 'ortam_uyusmuyor'` ise genellikle ödeme ortamı sipariş açıldıktan sonra değişmiştir (ör. Bölüm 8'deki kapatma). Ortam eski hâline getirilince yönetici "Yeniden sorgula" ile tekrar dener. Ortam geri alınamıyorsa sahip, iyzico panelinden iade kararı verir.
- `failure_code = 'tutar_uyusmuyor'` ise **hak elle açılmaz.** Sahip, iyzico panelinden ödemeyi inceler ve iade eder. Müşteri yeniden satın alır.
- **Son çare (elle onay):** Yalnızca sahip iyzico panelinde ödemenin başarılı olduğunu, tutarın siparişle **kuruşu kuruşuna** aynı olduğunu ve ödeme numarasını **yazılı** olarak teyit ettiyse yapılır. Teknik destek Supabase SQL Editor'den (sunucu yetkisiyle) çalıştırır:
  ```sql
  select public.confirm_payment(
    'SIPARIS-ID'::uuid, 'iyzico', 'IYZICO-ODEME-NO', TUTAR_KURUS, 'TRY',
    (select env from public.orders where id = 'SIPARIS-ID'), true);
  ```
  Beklenen sonuç `odendi`. Ortam `app_config` ile uyuşmuyorsa fonksiyon yine `ortam_uyusmuyor` döner. Bu bilinçli bir kilittir, atlatılmaz. İşlem `audit_log` kaydına "sistem" olarak düşer. Olay kaydına kimin teyit ettiği ayrıca yazılır.
- **Mutabakat:** Haftalık yedek gününde iyzico'daki başarılı işlemlerle `orders` içindeki `odendi` kayıtları karşılaştırılır. Fark varsa bu bölüm uygulanır.

### 7d. Site kesintisi

**İşletmenin ilk 3 adımı:**
1. **Gerçekten kesinti mi:** Siteyi telefonda mobil veriyle (Wi-Fi kapalı) aç. UptimeRobot uyarısı geldi mi bak. Sadece giriş mi bozuk, bütün site mi? Bunu not et.
2. **Teknik desteğe haber ver:** Saat, hangi sayfa, ne hata görüldü, ekran görüntüsü. Son değişiklik ne zaman yapıldı? (Yeni yayın, DNS, ayar değişikliği.)
3. **Müşterilere kısa bilgi:** Planlı seansı olanlara WhatsApp'tan "Sitede geçici bir sorun var. Seansınız saatinde, bağlantı ayrıca iletilecek." Seans bağlantıları siteye bağımlıysa koç bağlantıyı doğrudan gönderir.

**Teknik destek:**
- Son yayından sonra başladıysa Vercel **Instant Rollback** (Bölüm 8.3).
- Vercel tarafı sağlamsa Supabase durumuna bakılır. Ücretsiz proje duraklatılmış olabilir: duraklatılan proje panelden **Resume project** ile geri açılır [K18].
- DNS değişikliğinden sonra başladıysa kayıtlar 2.1'deki yedekle karşılaştırılır.
- Hobby'de Vercel kullanım sınırı aşılırsa ekip duraklatılabilir ve kendiliğinden açılmaz [K31]. Bu ihtimal de kontrol edilir.

### 7e. Gizli anahtar sızıntısı

**İşletmenin ilk 3 adımı:**
1. **Hangi anahtar, nereye sızdı:** Sızan değeri tekrar kopyalayıp kimseye gönderme. Yalnızca "hangi anahtar, nerede görüldü, ne zaman" bilgisini teknik desteğe ilet.
2. **Satışı durdur:** Teknik destekten Bölüm 8.1'deki paket gizleme adımını iste. Ödeme anahtarı ya da sunucu anahtarı sızdıysa bu adım şarttır.
3. **Anahtarı yenile:** Sunucu anahtarı için Bölüm 3.2, iyzico için Bölüm 3.3. Yeni değerleri sahip kendisi girer. Sonra Bölüm 7a/3'teki KVKK değerlendirmesi: sunucu anahtarı sızdıysa bütün öğrenci verisine erişilebilir olduğu varsayılır.

---

## 8. Kritik hata hâlinde özellik kapatma ve geri dönüş

### 8.1 Satın almayı hemen durdurmak (yeniden yayın gerekmez)

**En hızlı ve en az yan etkili yol: paketleri yayından kaldırmak.** Teknik destek Supabase SQL Editor'de çalıştırır:
```sql
-- Önce hangi paketlerin açık olduğunu kaydet (geri açarken aynı listeyi kullan)
update public.packages set active = false where active returning key;
```
Etkisi (kodda doğrulandı):
- Veli panelindeki paket satın alma kartları kaybolur (`app/panel/ailem/page.tsx` yalnız `packages.active` olanları listeler).
- `/satin-al/...` sayfası "bulunamadı" verir. `create_order` yeni sipariş açmaz (`paket_bulunamadi`).
- Zaten ödeme sayfasında olan kişinin ödemesi **doğrulanmaya devam eder.** Bekleyen ödemeler bozulmaz.
- **Kapsamaz:** Eski tek seferlik test ürünleri (`/odeme/[key]`) bu tabloya bağlı değil. Onları da durdurmak gerekirse 8.2'deki ikinci yol kullanılır.

Geri açma: `update public.packages set active = true where key in ('...','...');` (Önceki komutun döndürdüğü liste.)

### 8.2 Ödeme ortamını kapatmak

**Veritabanı tarafı (`app_config.payment_env`):** Canlı ortamda değer `simulation` yapılırsa yeni siparişler simülasyon ortamında açılır. Production'da simülasyon kapalı olduğundan ödeme sayfasına geçilemez (`lib/payments.ts`, `app/platform-actions.ts`):
```sql
update public.app_config set payment_env = 'simulation', updated_at = now();
```
**Yan etkisi:** O anda iyzico'da ödeme yapan kişinin siparişi `ortam_uyusmuyor` olarak incelemeye düşer, hak açılmaz. Ortam `live` yapılınca yönetici "Yeniden sorgula" ile tamamlar (Bölüm 7c). Bu yüzden önce 8.1 tercih edilir.

**Vercel tarafı (`PAYMENT_ENV`, `IYZICO_*`):**
- `PAYMENT_ENV` tek başına kapatma anahtarı **değildir.** Production'da değer boş ya da `simulation` olsa bile kod bunu `live` sayar (`lib/payments.ts`).
- Bütün online ödemeyi (eski test ürünleri dahil) kesmek için Production'dan `IYZICO_API_KEY` ve `IYZICO_SECRET_KEY` silinir ve **yeniden yayın** yapılır. Kullanıcı "Online ödeme şu anda kullanılamıyor" mesajı görür. Yan etkisi: bekleyen ödemelerin doğrulaması da durur (Bölüm 3.3). Yalnızca anahtar sızıntısında kullanılır.
- Kalıcı bir "satış kapalı" anahtarı kodda yok. Gerekirse teknik destek ayrı iş olarak ekler.

### 8.3 Vercel'de önceki sürüme dönüş (Instant Rollback)

Resmî bilgiler [K5]:
- Proje ana sayfasındaki Production dağıtım kartında **Instant Rollback**. Açılan pencerede dönülecek sürüm seçilir, **Continue**, bilgiler kontrol edilir, **Confirm Rollback**. Deployments listesinde satırın sağındaki ⋮ menüsünden de yapılır.
- **Hobby'de yalnızca bir önceki dağıtıma** dönülebilir. Pro ve Enterprise'da, daha önce production alan adına bağlanmış bütün uygun dağıtımlara dönülebilir.
- Geri dönüşte **ortam değişkenleri değişmez.** Eski derleme, eski değerlerle çalışır. Bu yüzden anahtar yenilemesinden sonra geri dönüş, eski anahtarı kullanan sürüme dönmek demek olabilir. Dikkat edilmelidir.
- Geri dönüşten sonra Vercel, production alan adlarının otomatik atanmasını kapatır. Yeni gönderimler kendiliğinden yayına çıkmaz. Normale dönmek için Production kartındaki **Manage** düğmesinden bir dağıtım seçilip **Confirm** ile yükseltilir (ya da `vercel promote`).
- Silinen ya da saklama süresi dolan dağıtımlara dönülemez.

**Önemli:** Instant Rollback yalnızca **kodu** geri alır. **Veritabanını geri almaz.** Bir veritabanı geçişinden sonra eski koda dönmek, eski kodun yeni veritabanıyla çalışması demektir. Bu proje için `platform-v2` geçişlerinden sonra eski koda dönmek güvenli kabul edilmemeli. Önce test projesinde denenmeli.

### 8.4 Veritabanı geçişi geri alınamazsa: sipariş kayıtlarını kaybetmeden yedekten dönüş

Geçişler tek parça geri alınamaz (`docs/KURULUM_VE_YAYIN.md`). Plan:

**Önleyici (geçiş gününden önce):**
1. Geçiş, satışın olmadığı bir saatte yapılır. Geçişten **önce** 8.1 ile satış durdurulur. Böylece yedek ile geçiş arasında yeni sipariş oluşmaz.
2. Geçişten hemen önce elle yedek (Bölüm 4.2) ve sayımlar alınır. Pro plandaysa panel yedeğinin tarihi de not edilir.
3. Geçiş önce test projesinde, aynı yedeğin geri yüklenmiş kopyası üzerinde denenir.

**Geri dönüş gerekirse (sırasıyla):**
1. **Yazmayı durdur:** 8.1 (paketleri kapat). Gerekirse Vercel Deployment Protection ile siteyi geçici olarak "All Deployments" korumasına al [K1] ya da bakım duyurusu yap.
2. **Yedekten sonraki kayıtları dışa al:** Yedek saatinden sonra oluşan veya değişen kayıtlar CSV olarak alınır: `orders`, `entitlements`, `credit_ledger`, `sessions`, `refund_requests`, `audit_log`, yeni `profiles` ve yeni kullanıcılar. Örnek: `\copy (select * from public.orders where created_at > 'YEDEK-SAATI' or paid_at > 'YEDEK-SAATI') to 'orders_sonra.csv' csv header`. Aynı zaman aralığı için iyzico panelinden başarılı işlem listesi bağımsız kaynak olarak alınır.
3. **Geri yükleme hedefi:** Tercihen **yeni bir Supabase projesine** geri yüklenir (Bölüm 4.4 komutları). Canlı proje, inceleme için dokunulmadan kalır. Supabase belgesinde panelden "Restore to a new project" akışı da anılıyor [K13]. Hangi planlarda olduğu kontrol edilemedi ve bu akış denenmedi.
4. **Siparişleri geri işle:** 2. adımdaki siparişler, iyzico listesiyle eşleştirilerek yeni veritabanına teknik destek tarafından aktarılır. Hak açma işi elle tablo eklemeyle değil, her ödenmiş sipariş için `confirm_payment` ile yapılır. Böylece tutar ve tekrar kontrolleri yine çalışır.
5. **Geçiş:** Vercel Production değişkenleri yeni projeye çevrilir, yeniden yayın yapılır. Supabase Auth ayarları (SMTP, URL'ler, MFA, sızan parola koruması) yeni projede elle yeniden kurulur. Bunlar yedekte yoktur [K13]. Yedekten sonra açılan kullanıcı hesapları taşınamadıysa bu kişilere ayrı ayrı haber verilir.
6. **Kontrol:** Sayımlar ve rastgele 3 sipariş zinciri doğrulanır. Ardından satış yeniden açılır.

> Bu plan bu çalışmada **uçtan uca denenmedi.** İlk canlı geçişten önce test projesinde bir kez prova edilmeli.

---

## 9. Bakım takvimi

### 9.1 Bugün (22.12.2026)

| İş | Sorumlu |
|---|---|
| Alan adı, DNS ve e-posta sağlayıcısını belirle. Bölüm 2'deki boşlukları doldur | Sahip |
| Mevcut DNS kayıtlarının dışa alımı (Bölüm 2.1). **Henüz hiçbir kayıt değiştirilmez** | Sahip, teknik destek yardımıyla |
| Bütün hesaplarda (alan adı, e-posta, Vercel, Supabase, GitHub, iyzico) MFA açık mı, kurtarma kodları kasada mı, kontrol et | Sahip |
| Vercel'de Preview değişkenlerinin canlı Supabase'i göstermediğini kontrol et. Gösteriyorsa `platform-v2` önizlemesini kullanmayı durdur | Teknik destek, sahip onayıyla |
| Canlı veritabanının ilk elle yedeği ve şifreli saklama (Bölüm 4.2) | Teknik destek |

### 9.2 İlk hafta

| İş | Sorumlu |
|---|---|
| Test Supabase projesi aç; Preview/Development değişkenlerini ona bağla (Bölüm 1.2) | Sahip açar, teknik destek bağlar |
| Deployment Protection: Standard Protection + Vercel Authentication (Bölüm 1.3) | Teknik destek |
| Geçişleri test projesine uygula, ilk yedeği test projesine geri yükleyerek doğrula (Bölüm 4.4) | Teknik destek |
| UptimeRobot kur, deneme uyarısı al (Bölüm 5.1) | Sahip hesap açar, teknik destek kurar |
| Vercel ve Supabase plan kararları (Hobby ticari kullanım şartı, Supabase yedek durumu) | Sahip |
| Supabase Auth: "Leaked password protection" aç | Teknik destek |

### 9.3 İlk ay

| İş | Sorumlu |
|---|---|
| Özel SMTP + SPF/DKIM/DMARC (`p=none`) (Bölüm 2.3–2.4) | Sahip onaylar, teknik destek kurar |
| Alan adını Vercel'e bağlama (Bölüm 2.2), sahibin açık onayıyla | Teknik destek, sahip onayıyla |
| Dependabot güvenlik güncellemeleri (Bölüm 6.2) | Teknik destek |
| Olay müdahalesi provası: İlknur ile 7b (MFA sıfırlama) ve 7c (bekleyen sipariş) masa başı denemesi | İlknur + teknik destek |
| Geri dönüş provası: test projesinde 8.4 | Teknik destek |
| DMARC raporlarını incele; sorun yoksa `quarantine` planla | Teknik destek |
| **Sürekli:** Her pazartesi elle yedek (4.2); ayda bir geri yükleme testi (4.4); ayda bir bağımlılık güncellemesi (6.1); ödeme alınan günlerde günde bir "inceleme bekleyen ödemeler" kontrolü (5.3) | Teknik destek / İlknur |

### 9.4 Yenileme ve son tarih tablosu (doldurulacak)

| Kalem | Sağlayıcı | Plan | Yenileme / bitiş tarihi | Otomatik yenileme açık mı? | Hatırlatma (30 gün önce) | Sorumlu |
|---|---|---|---|---|---|---|
| Alan adı | | | | | | Sahip |
| Kurumsal e-posta | | | | | | Sahip |
| Vercel | | Hobby / Pro | | | | Sahip |
| Supabase (canlı) | | Free / Pro | | | | Sahip |
| Supabase (test) | | | | | | Sahip |
| iyzico üye işyeri sözleşmesi | | | | | | Sahip |
| Resend | | | | | | Sahip |
| UptimeRobot | | Free | | | | Sahip |
| Parola yöneticisi | | | | | | Sahip |

| Gizli değer | Son yenileme tarihi | Sonraki planlı yenileme | Yenileyen |
|---|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | | | |
| `IYZICO_API_KEY` / `IYZICO_SECRET_KEY` | | | |
| `RESEND_API_KEY` (site) | | | |
| Supabase SMTP anahtarı | | | |
| Supabase veritabanı parolası | | | |
| Yedek şifreleme parolası | | | |

HTTPS sertifikası Vercel tarafından verilir ve yenilenir. Takvime ayrıca eklenmez. Alan adı yenilemesi ise unutulursa site **ve** e-posta birlikte durur. Bu yüzden alan adında otomatik yenileme açık olmalı ve kayıtlı kart güncel tutulmalı.

---

## Kontrol edilemeyenler (özet)

- iyzico canlı panelinde anahtar yenileme yolu ve ödeme durumu ekranının menü adları.
- Supabase panelinde SMTP bölümünün tam adı. Bir kullanıcının MFA faktörünü silen panel düğmesi. SQL ile faktör silmenin resmî desteği. Kayıt (log) saklama süreleri. "Database → Backups" yolu.
- Gizli anahtar yenilemesinin kullanıcı oturumlarını düşürüp düşürmediği.
- Supabase CLI `db dump` için Docker gerekip gerekmediği (belgeden çıkarım) ve kurulu sürümdeki bayrak adları.
- Korumalı Preview adresinde iyzico sandbox dönüşünün çalışıp çalışmadığı.
- UptimeRobot Free'de e-posta uyarısının dahil olup olmadığı (fiyat tablosundan okunamadı). Better Stack ücretsiz katmanının ticari kullanıma uygunluğu.
- Resend DKIM/SPF kayıt değerleri ve Resend planının ticari koşulları.
- Alan adı, DNS sağlayıcısı, e-posta sağlayıcısı, Vercel ve Supabase planları, kodun GitHub'da olup olmadığı (hesaplar görülmedi).
- 8.4'teki yedekten dönüş planı ve 4.4'teki geri yükleme uçtan uca denenmedi.

---

## Kaynaklar (hepsi 22.12.2026'da kontrol edildi)

| No | Kaynak | Bağlantı |
|---|---|---|
| K1 | Vercel: Deployment Protection | https://vercel.com/docs/deployment-protection |
| K2 | Vercel: Deployment Protection kullanım ve fiyat | https://vercel.com/docs/deployment-protection/usage-and-pricing |
| K3 | Vercel: Sharable Links | https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links |
| K4 | Vercel: Environment variables | https://vercel.com/docs/environment-variables |
| K5 | Vercel: Instant Rollback | https://vercel.com/docs/instant-rollback |
| K6 | Vercel: Add a custom domain | https://vercel.com/docs/domains/working-with-domains/add-a-domain |
| K7 | Vercel: Runtime Logs | https://vercel.com/docs/logs/runtime |
| K8 | Vercel: Hobby plan | https://vercel.com/docs/plans/hobby |
| K9 | Vercel: Terms of Service, Hobby bölümü ("personal or non-commercial use") | https://vercel.com/terms |
| K10 | Supabase: Custom SMTP | https://supabase.com/docs/guides/auth/auth-smtp |
| K11 | Supabase: Auth rate limits | https://supabase.com/docs/guides/auth/rate-limits |
| K12 | Supabase: Database backups | https://supabase.com/docs/guides/platform/backups |
| K13 | Supabase: Backup and restore using the CLI | https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore |
| K14 | Supabase CLI: `db dump` | https://supabase.com/docs/reference/cli/supabase-db-dump |
| K15 | Supabase: API keys | https://supabase.com/docs/guides/api/api-keys |
| K16 | Supabase: Rotate a leaked or compromised API key | https://supabase.com/docs/guides/security/rotate-leaked-api-keys |
| K17 | Supabase: Rotating anon, service and JWT secrets | https://supabase.com/docs/guides/troubleshooting/rotating-anon-service-and-jwt-secrets-1Jq6yd |
| K18 | Supabase: Project pausing (Free) | https://supabase.com/docs/guides/platform/free-project-pausing |
| K19 | Supabase JS: `auth.admin.mfa.deleteFactor` | https://supabase.com/docs/reference/javascript/auth-admin-mfa-deletefactor |
| K20 | Supabase: Multi-factor authentication | https://supabase.com/docs/guides/auth/auth-mfa |
| K21 | GitHub: Configuring Dependabot version updates | https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuring-dependabot-version-updates |
| K22 | GitHub: Configuring Dependabot security updates | https://docs.github.com/en/code-security/dependabot/dependabot-security-updates/configuring-dependabot-security-updates |
| K23 | UptimeRobot: Pricing | https://uptimerobot.com/pricing/ |
| K24 | Better Stack: Pricing | https://betterstack.com/pricing |
| K25 | Resend: Send with SMTP | https://resend.com/docs/send-with-smtp |
| K26 | Resend: DMARC | https://resend.com/docs/dashboard/domains/dmarc |
| K26a | Resend: Domains (alt alan adı önerisi) | https://resend.com/docs/dashboard/domains/introduction |
| K27 | Google Workspace: Set up DMARC | https://knowledge.workspace.google.com/admin/security/set-up-dmarc |
| K28 | RFC 7208 (SPF), bölüm 3.2 | https://www.rfc-editor.org/rfc/rfc7208#section-3.2 |
| K29 | iyzico: Sandbox | https://docs.iyzico.com/v/en/getting-started/preliminaries/sandbox |
| K30 | KVKK Kurulu 24.01.2019 tarihli 2019/10 sayılı karar (veri ihlali bildirimi) | https://www.kvkk.gov.tr/Icerik/6647/The-Board-Decision-No-2019-10-of-24-01-2019-about-Procedures-and-Principles-of-Personal-Data-Breach-Notification- |
| K31 | Vercel: Fair Use Guidelines (Hobby duraklatma) | https://vercel.com/docs/limits/fair-use-guidelines |

---

## Ek (ekip lideri, 22.12.2026): bu belgeden sonra koda eklenenler

- **Satış anahtarı:** `app_config.sales_open` (geçiş `20261222210000`).
  - Varsayılan değeri **kapalı**: yönetici açmadan hiçbir paket için sipariş açılamaz.
  - Yönetici ekranındaki "Satışı durdur / Satışı aç" düğmesi tek hamlede çalışır, yeniden yayın gerektirmez.
  - Ödeme sayfasındaki kişinin işlemini ve mevcut hakları etkilemez.
  - Yukarıdaki `packages.active = false` yöntemi yedek olarak geçerli.
- **Not geri çekme:** Koç ya da yönetici, paylaşılmış bir notu "Geri çek" ile alıcıdan kaldırabilir. Metin silinmez, işlem kaydına yazılır. Alıcının daha önce okumuş olabileceği geri alınamaz.
- **Ödeme ortamı:** iyzico adresinden (`IYZICO_BASE_URL`) belirlenir. Varsayılan adres yoktur. Veritabanı ortamıyla uyuşmazsa ödeme başlamaz.
