# Satın Alma Rehberi ve Maliyet Planı

Hazırlanma ve kontrol tarihi: **22.12.2026**
Kimin için: İşletme sahibi ve İlknur (2 koç). Teknik bilgi gerektirmeyecek şekilde yazıldı.
Bütçe dosyası: `docs/BUTCE.csv` (Excel veya Google E-Tablolar ile açılır; ayraç noktalı virgül).

> Önemli: Kodda veya dosyalarda bir servisin adının geçmesi, o servise aktif bir aboneliğiniz olduğu anlamına gelmez. Aşağıda "kontrol gerekiyor" yazan her kalem için önce mevcut hesaplarınıza bakın.
>
> Fiyatlar sağlayıcıların kendi sayfalarından 22.12.2026 tarihinde okundu. Yabancı sağlayıcıların fiyatları **ABD doları (USD) ve KDV hariçtir**. TL karşılıkları TCMB'nin 21.12.2026 tarihli döviz satış kuruyla (1 USD = 51,4406 TL) hesaplandı. Fiyatlar ve kur değişebilir; satın almadan önce bağlantıdaki sayfayı tekrar açın.

---

## 1. Kısa özet: Ne zaman ne yapılacak?

### Bugün yap

**Bugün satın almanız gereken bir şey yok.** Bugün yapılacaklar ücretsizdir:

1. **Hesapların kimde olduğunu tespit edin.** GitHub, Vercel ve Supabase hesapları kimin e-postasıyla açılmış? Sahibi işletme sahibi olmalı; geliştirici gerekirse "ekip üyesi" olarak eklenmeli.
2. **Bu üç hesapta iki aşamalı doğrulamayı (MFA) açın.** Ücretsizdir. Telefon uygulamasıyla (ör. Google Authenticator) kod üretilmesi yeterli.
3. **Ücretsiz bir parola yöneticisi kurun** (öneri: Bitwarden ücretsiz kişisel hesap; her koç kendi hesabını açar). Bütün şifreleri oraya taşıyın.
4. **Alan adını seçin** (ör. `isletmeadi.com.tr` veya `isletmeadi.com`) ve boş olup olmadığına bakın. Henüz satın almayın, sadece karar verin.
5. **Mali müşavirinize bir görüşme ayarlayın.** Aşağıdaki "Mali müşavire sorulacaklar" listesini götürün.

### Şimdiden başvuru sürecini araştır

- **Ödeme sağlayıcısı (sanal POS):** Önerimiz iyzico. Başvuru için sitenin kendi alan adıyla yayında olması, fiyatlı paket sayfaları ve yasal sayfaların hazır olması gerekiyor (bkz. Bölüm 5). Belgelerinizi şimdiden hazırlayın; başvuruyu site hazır olunca yapın.
- **PayTR'den karşılaştırma teklifi isteyin** (hazır metin Bölüm 5'te). PayTR komisyonunu sitesinde yayınlamıyor, teklif usulü çalışıyor.
- **ETBİS kaydı:** Ticaret Bakanlığı sayfasına göre e-ticaret hizmet sağlayıcıları faaliyete başlamadan önce e-Devlet üzerinden ETBİS'e kayıt olmalı ve alan adını bildirmeli. Sizin durumunuzun kapsama girip girmediğini mali müşavir/hukukçuya sorun. Kayıt ücretli değil gibi görünüyor ama sayfa ücretten bahsetmiyor; kontrol edin.
- **KEP adresi:** iyzico, site ana sayfasında KEP adresi istiyor. Şahıs işletmesi için KEP zorunlu mu, mali müşavire sorun.

### Yayından önce al veya etkinleştir

Sırasıyla:

1. **Alan adı** (kayıt kuruluşundan, 1 adet). İlk ödeme bu olacak.
2. **Google Workspace Business Starter**, 2 kullanıcı (sahibi + İlknur). Kurumsal e-posta ve süre sınırsıza yakın Google Meet birlikte gelir.
3. **Vercel Pro** (1 geliştirici koltuğu). Ücretsiz Hobby planı ticari kullanıma kapalı.
4. **Supabase Pro** (1 proje). Ücretsiz plan yedek almıyor, kullanılmazsa projeyi duraklatıyor ve sızdırılmış parola koruması sadece Pro'da var.
5. **Resend Free** (sistem e-postaları için; alan adı doğrulaması ile). Ücretsiz başlar.
6. **UptimeRobot Free** (site kapanırsa haber verir). Ücretsiz.
7. **iyzico başvurusu** (alan adı + yasal sayfalar yayında olduktan sonra).

### Şimdilik alma

- Zoom Pro (Google Workspace Meet ile karşılanıyor; yalnızca Meet sorun çıkarırsa yedek).
- Supabase PITR (anlık geri dönüş) eklentisi: Ayda yaklaşık 100 USD. Bu ölçekte günlük yedek yeterli.
- Supabase gelişmiş telefon MFA eklentisi (75 USD/ay): Gerekmiyor.
- Vercel ek ürünleri: Şifre koruması (20 USD/ay), Web Analytics Plus, Speed Insights Plus, Observability Plus vb.
- Vercel fiyat sayfasındaki "Holiday Bundle" / "Token Pass" paketi (yapay zekâ kredisi içerir, siteniz için gerekmez).
- Sentry Team, UptimeRobot Solo, GitHub Team, Bitwarden Teams: Bu ölçekte ücretsiz planlar yeterli.
- Google Workspace Business Standard: Starter yetmezse düşünülür.
- Resend Pro: Günlük 100 e-posta sınırı aşılınca (bkz. Bölüm 3).
- iyzico "Multi Currency" (yıllık 99 TL) ve "Kart Saklama" eklentileri: Sadece TL ile satış yapılacaksa gerekmez.

---

## 2. Mevcut hizmet durumu

| Hizmet | Durum | Açıklama |
|---|---|---|
| Alan adı | **Kontrol gerekiyor** | Site şu an `*.vercel.app` adresinde. Kayıtlı bir alan adınız olup olmadığı bilinmiyor. Yoksa: **eksik**. |
| DNS | **Kontrol gerekiyor** | Alan adı yoksa DNS de yok. Alan adını aldığınız firma DNS'i de yönetir. |
| Hosting (site) | **Kontrol gerekiyor** | Vercel'de yayında, ama planı bilinmiyor. Hobby ise ticari kullanım için **yeterli değil**. |
| Veritabanı / giriş | **Kontrol gerekiyor** | Supabase, Frankfurt bölgesi (eu-central-1). "Leaked password protection" kapalı görünüyor; bu özellik Pro planda var, yani büyük olasılıkla ücretsiz plandasınız. |
| Kurumsal e-posta | **Kontrol gerekiyor** (büyük olasılıkla eksik) | `ilknur@alanadi` türü bir adres bilinmiyor. |
| Sistem e-postası (şifre sıfırlama, hatırlatma) | **Kontrol gerekiyor** | Kodda Resend geçiyor; hesap/abonelik bilinmiyor. Supabase'in kendi e-posta servisi canlı kullanım için uygun değil (saatte 2 e-posta ve sadece ekip üyelerine gönderiyor). |
| Görüşme hesabı | **Kontrol gerekiyor** | Meet/Zoom bağlantıları elle giriliyor; hangi lisans olduğu bilinmiyor. |
| Ödeme sağlayıcısı | **Eksik** | iyzico kodu yazılı ama işletmenin iyzico hesabı yok. |
| Muhasebe / e-fatura | **Kontrol gerekiyor** | Mali müşavir ve e-arşiv durumu bilinmiyor. |
| Banka hesabı (işletme IBAN'ı) | **Kontrol gerekiyor** | Ödeme sağlayıcısı başvurusunda işletme adına IBAN istenir. |
| Kod deposu | **Mevcut ve yeterli** (sahiplik kontrolü gerekiyor) | GitHub'da. Ücretsiz plan özel (gizli) depoya izin veriyor. Deponun kimin hesabında olduğunu kontrol edin. |
| Geliştirme araçları | **Mevcut ve yeterli** | Ücretsiz araçlarla çalışıyor. Yapay zekâ/geliştirme araçları site giderine eklenmedi (Bölüm 7). |

---

## 3. Kalem kalem öneriler

Karşılaştırma ölçütleri her kalemde kısa not olarak verildi: kullanıcı/limit, ticari kullanım, Türkiye'den erişim ve ödeme, veri konumu, dışa aktarma, destek, yedekten dönme, iptal, başka sağlayıcıya geçiş.

### 3.1 Alan adı, DNS, yenileme, HTTPS, alan adı koruması

**Öneri:** Türkiye'de TRABİS'e bağlı bir kayıt kuruluşundan **`.com.tr`** alan adı, 1 adet. İsterseniz aynı ismin **`.com`** hâlini de alıp `.com.tr`'ye yönlendirin (taklit sitelere karşı koruma).
**Yedek:** Yalnızca `.com` (herhangi bir tanınmış kayıt firmasından).

- **`.com.tr` kuralları (TRABİS SSS sayfasından):**
  - Gerçek veya tüzel kişiler alabilir. `com.tr` artık **belgesiz**, "ilk gelen alır" usulüyle veriliyor.
  - Marka veya ticaret unvanı belgesi kayıt şartı değil; ancak başkasının markasıyla çakışırsa uyuşmazlık süreci işleyebilir.
  - Kayıt süresi 1 ile 5 yıl arasında. Kayıt kuruluşu, süre dolmadan en az 3 ay önce e-postayla haber veriyor. Yenileme sonrası toplam süre 5 yılı aşamaz.
  - Alan adı devredilebilir ve kayıt kuruluşu değiştirilebilir.
  - Ücretler kayıt kuruluşuna ödenir; TRABİS fiyat listesi yayınlamıyor. **Fiyat: kontrol edilemedi, seçtiğiniz kayıt kuruluşunun sayfasından kontrol edin.**
- **DNS:** Alan adını aldığınız firmanın DNS paneli yeterli. Vercel'e bağlamak için ana alan adı (ör. `isletme.com.tr`) **A kaydı**, `www` için **CNAME kaydı** girilir; değerler Vercel panelinde gösterilir. Ad sunucularını tümüyle Vercel'e taşımak da mümkün; ama o zaman e-posta (MX) kayıtları da taşınmalı. **Öneri: Ad sunucularını kayıt firmasında bırakın, sadece A/CNAME kaydı girin.**
- **HTTPS:** Vercel özel alan adları için sertifikayı kendisi verir ve yeniler; ayrıca SSL satın almayın (kayıt firmalarının SSL ek satışı gereksiz).
- **Alan adı koruması:** Otomatik yenilemeyi açın, kayıt bilgisindeki e-postanın kurumsal e-posta değil, **kişisel ve kalıcı bir e-posta** olmasına dikkat edin (kurumsal e-posta alan adına bağlı olduğu için alan adı düşerse o e-posta da çalışmaz). Kayıt firması "transfer kilidi" sunuyorsa açın.
- **Atlanabilecek ek satışlar:** SSL sertifikası, hosting paketi, e-posta paketi, "site oluşturucu", "SEO paketi".
- **Geçiş:** Alan adı kayıt firması değiştirilebilir; DNS kayıtları sadece birkaç satırdır.

### 3.2 Site (ön yüz + sunucu), veritabanı/giriş/yedek, kod deposu

#### Hosting: Vercel

**Öneri:** **Vercel Pro**, 1 geliştirici koltuğu. **Yedek:** yok (site Vercel'e göre kurulmuş; başka bir yere taşımak geliştirici işi gerektirir).

- **Ticari kullanım yasağı (doğrulandı):** Vercel Hizmet Şartları, Bölüm 4: *"You shall only use the Services under a Hobby plan for your personal or non-commercial use."* (Hobby planı yalnızca kişisel veya ticari olmayan kullanım içindir.) Ücretli koçluk satan bir işletme sitesi ticari kullanımdır. **Satışa ve tanıtıma başlamadan önce Pro'ya geçilmeli.**
- **Fiyat:** Vercel'in Pro plan belgesine göre **aylık 20 USD platform ücreti**; içinde 1 dağıtım yapabilen koltuk ve aylık 20 USD kullanım kredisi var. Ek geliştirici koltuğu 20 USD/ay; sadece görüntüleme (Viewer) koltukları ücretsiz. Fiyatlar KDV hariç.
  - Not: 22.12.2026'da fiyat sayfası bir yılbaşı kampanyası gösteriyor ("Holiday Bundle": 20 USD, ilk ay 10 USD, sonra **25 USD/ay**'dan yenilenir, içinde yapay zekâ "Token Pass" var). Bu paket siteniz için gerekli değil. Belge ile kampanya sayfası arasında fark olduğu için **satın alırken ödeme ekranındaki tutarı kontrol edin**; bütçede 20 USD/ay kullanıldı.
- **Koçlar için koltuk gerekmez.** Koçlar Vercel'e girmez; sadece geliştirici (veya sahibi) girer. İkinci kişi gerekiyorsa ücretsiz Viewer koltuğu verin.
- **Dikkat (ücret tuzağı):** Vercel belgesine göre, özel depoya commit atan biri Vercel hesabı bağlıysa otomatik olarak 20 USD/ay'lık geliştirici koltuğu olarak eklenebilir. Ayar: **Settings > Members** altında **"Automatically add private repository committers as Developers"** → **Off**.
- **Harcama limiti:** Pro'da harcama yönetimi var. Varsayılan uyarı eşiği 200 USD; düşürün (öneri: 30 USD'de uyarı, 50 USD'de projeyi durdurma seçeneği). Aylık kredinin %75'i kullanıldığında Vercel otomatik e-posta atar.
- **Üst pakete geçiş:** Bu ölçekte Pro yeterli. Aylık kredi (20 USD) her ay aşılıyorsa geliştiriciyle hangi kalemin büyüdüğüne bakın.
- **Bedava alan adı:** Pro'da ilk yıl bir alan adı bedava, ama sadece `.app, .co, .dev, .online, .site, .store` gibi 16 uzantıda; **`.com.tr` ve `.com` listede yok**. Bu yüzden alan adını ayrı almanızı öneriyoruz.
- **Veri konumu:** Supabase Frankfurt'ta. Vercel sunucu fonksiyonlarının çalıştığı bölge **kontrol gerekiyor** (geliştirici, Supabase'e yakın bir Avrupa bölgesi seçili mi bakmalı).
- **İptal:** Settings > Billing > **Cancel Pro** ile Hobby'ye dönülebilir (o zaman ticari kullanım yine yasak olur).
- Ödeme: Kredi kartı ile, USD.

#### Veritabanı ve giriş: Supabase

**Öneri:** **Supabase Pro**, 1 proje (mevcut Frankfurt projesi yükseltilir). **Yedek:** yok (veri yapısı Supabase'e göre kurulu).

| Özellik | Free (0 USD) | Pro (25 USD/ay'dan) |
|---|---|---|
| Duraklatma | 1 hafta hareketsizlikte proje duraklatılır | Duraklatılmaz |
| Otomatik yedek | **Yok** (Supabase, kendi yedeğinizi almanızı öneriyor) | Günlük, son 7 gün |
| Anlık geri dönüş (PITR) | Yok | Ek ücretli, 7 gün için yaklaşık 100 USD/ay |
| Sızdırılmış parola koruması | **Yok** | Var (belge: "Pro Plan and above") |
| MFA (kullanıcı girişinde) | Temel MFA var | Temel MFA var; telefonla MFA ek 75 USD/ay |
| Aylık aktif kullanıcı | 50.000 | 100.000 |
| Veritabanı boyutu | 500 MB | 8 GB (sonrası 0,125 USD/GB) |
| Veri çıkışı | 5 GB | 250 GB (sonrası 0,09 USD/GB) |
| Destek | Topluluk | E-posta |
| Harcama sınırı | Yok (limitte durur) | "Spend cap" varsayılan **açık** |

- **Neden Pro:** Öğrenci ve veli verisi tutan bir sistemde yedek olmaması ve projenin duraklayabilmesi kabul edilebilir değil. Ayrıca Supabase güvenlik uyarısındaki "leaked password protection" sadece Pro'da açılabiliyor (doğrulandı).
- **Ücret:** 25 USD/ay. Pro, aylık 10 USD'lik işlem gücü kredisi içeriyor ve bu en küçük (Micro) sunucuyu karşılıyor; yani ilk proje için ek işlem gücü ücreti beklenmez. İkinci proje açılırsa ek ücret başlar (10 USD/ay'dan).
- **Harcama sınırı:** "Spend cap" açık kalsın. Böylece plan limitleri aşılırsa fatura büyümez (servis yavaşlayabilir/kısıtlanabilir). Kapatmayın.
- **Üst pakete geçiş:** Veritabanı 8 GB'a, aktif kullanıcı 100.000'e veya çıkış 250 GB'a yaklaşırsa. 2 koç ve 100 öğrenci ölçeğinde bu sınırlara yaklaşılması beklenmez.
- **Veri konumu:** eu-central-1 (Frankfurt, Almanya). Türkiye dışına aktarım sayılır; KVKK açısından hukukçuya sorun (Bölüm 6).
- **Yedekten dönme:** Panelde **Database > Backups** bölümünden yedek seçilip onaylanır; geri yükleme sırasında proje kısa süre erişilemez. Geliştirici yılda en az bir kez deneme amaçlı geri dönüş provası yapmalı.
- **Dışa aktarma / geçiş:** Standart PostgreSQL; `db dump` ile tam dışa aktarma alınabilir. Pro'da bile ayda bir kez dışa aktarımı ayrı bir yerde saklamanız önerilir.

#### Kod deposu: GitHub

**Öneri:** **GitHub Free** (mevcut). Ücretsiz plan sınırsız özel depoya izin veriyor. GitHub Team (4 USD/kullanıcı/ay) gerekmez.
- Kontrol: Depo kimin hesabında? İşletme sahibinin hesabında veya sahibinin yönettiği bir "organization" altında olmalı. MFA açık olmalı.

### 3.3 Kurumsal e-posta ile otomatik sistem e-postası (iki ayrı ihtiyaç)

Bunlar farklı şeylerdir:
- **Kurumsal e-posta:** İnsanların yazıştığı kutu (`ilknur@alanadi.com.tr`).
- **Sistem e-postası:** Sitenin otomatik gönderdiği şifre sıfırlama, kayıt onayı, seans hatırlatma e-postaları.

#### Kurumsal e-posta

**Öneri:** **Google Workspace Business Starter**, **2 kullanıcı** (sahibi + İlknur). Aynı abonelik görüntülü görüşmeyi de (Google Meet) çözüyor.
**Yedek:** **Zoho Mail Lite (5 GB)**, 2 kullanıcı (yalnızca e-posta; görüşme için ayrı çözüm gerekir).

- **Google Workspace Business Starter:** Esnek (aylık) planda kullanıcı başına **7 USD/ay** (KDV hariç). Sayfada 9 Kasım 2026 – 9 Şubat 2027 arası için 3 aylık tanıtım fiyatı (3,50 USD) görünüyor; kampanya koşulunu satın alırken kontrol edin. Yıllık taahhütte %16 indirim var ama yıllık tutar sayfada okunamadı. Kullanıcı başına 30 GB alan, Meet'te 100 katılımcı, 24 saate kadar toplantı.
  - **Türkiye'de TL fiyatı ve fatura para birimi: kontrol edilemedi.** Türkçe fiyat sayfası "Tüm fiyatlar $ cinsindendir" diyor ama tutarı göstermedi. Ayrıca okunan İngilizce sayfa kopyası 26.10.2026 tarihli. Satın alırken https://workspace.google.com/intl/tr/pricing sayfasını açın.
- **Zoho Mail Lite 5 GB:** Yıllık ödemede kullanıcı başına **1 USD/ay**; aylık ödeme seçeneği yok. (Bölgesel fiyatlar farklı olabilir; Türkiye için gösterilen tutarı kontrol edin.) Zoho'nun ücretsiz planı 5 kullanıcıya kadar var ama IMAP/POP (telefon e-posta uygulaması bağlantısı) yok ve ticari kullanım hakkında açık bilgi yok → işletme için önerilmez.
- **Veri konumu:** Google ve Zoho için veri merkezi seçimi **kontrol gerekiyor**.
- **Dışa aktarma / geçiş:** Her iki sağlayıcıda da e-postalar dışa aktarılabilir; alan adı sizde olduğu sürece sağlayıcı değiştirilebilir (MX kayıtları değişir).

#### Sistem e-postası

**Öneri:** **Resend Free** (kodda zaten Resend adı geçiyor; hesap durumu **kontrol gerekiyor**). **Yedek:** Resend Pro.

- **Resend Free:** Ayda 3.000, **günde 100 e-posta**, 3 alan adı, 0 USD. Ticari kullanım izni fiyat sayfasında yazmıyor → **kontrol edilemedi**, Resend'in kullanım koşullarından kontrol edin.
- **Resend Pro:** 20 USD/ay; ayda 50.000 e-posta, günlük sınır yok, 10 alan adı.
- **Üst pakete geçiş:** Günde 100'e veya ayda 3.000'e yaklaşınca Pro'ya geçin. Kaba hesap: 100 aktif öğrenci × ayda 4 seans × (hatırlatma + iptal/değişiklik) bu sınıra yaklaşabilir; 100 öğrenci senaryosunda bütçeye Pro konuldu.
- **Supabase'in kendi e-posta servisi** canlı kullanım için uygun değil: Supabase belgesine göre saatte **2 e-posta** sınırı var ve proje ekibi dışındaki adreslere hiç göndermiyor. Bu yüzden Supabase giriş e-postaları da Resend üzerinden (özel SMTP olarak) gönderilmeli. Geliştirici yapar.
- **Veri konumu:** Resend'in AB bölgesi seçeneği fiyat sayfasında net değil → **kontrol gerekiyor**.

#### SPF / DKIM / DMARC (e-postaların spam'e düşmemesi için)

Alan adını aldıktan sonra DNS'e şu kayıtlar eklenir (değerleri ilgili panel verir, kendiniz uydurmayın):
- **SPF:** Hangi servislerin sizin adınıza e-posta gönderebileceğini söyler. Google Workspace ve Resend ikisi de eklenmeli; **tek bir SPF kaydı** olmalı.
- **DKIM:** Her servis (Google, Resend) kendi DKIM kaydını verir.
- **DMARC:** Tek kayıt. Başlangıçta yalnızca rapor alan yumuşak bir ayarla başlanması yaygındır; geliştirici ayarlasın.
- Supabase belgesi de canlı kullanımda SPF, DKIM, DMARC ve özel alan adı kullanılmasını öneriyor.

### 3.4 Görüntülü görüşme

**Öneri:** **Google Meet**, Google Workspace Business Starter içinde (yukarıdaki 2 kullanıcılık abonelik; ek ücret yok).
**Yedek:** **Zoom Pro**, koç başına 1 lisans.

- **İki koç aynı anda:** Her koç kendi Workspace hesabından kendi görüşmesini açar; her biri ayrı lisans olduğu için aynı anda iki görüşme sorunsuzdur.
- **Ücretsiz kişisel Google hesabı ile Meet (Google yardım sayfası):** Bire bir görüşme 24 saate kadar; **3 veya daha fazla katılımcıda 60 dakika** sınırı var. Davranış eğitiminde veli + çocuk + koç = 3 kişi olursa 60 dakikada kesilir. Workspace Business Starter'da 24 saate kadar.
- **Ücretsiz kişisel hesabın ticari kullanımı:** Google'ın koşullarında net bir ifade bulunamadı → **kontrol edilemedi**. İşletme hesabı kullanmak daha güvenli.
- **Zoom Basic (ücretsiz):** Görüşme başına **40 dakika** sınırı → seanslar için yetersiz.
- **Zoom Pro:** Aylık ödemede kullanıcı başına **16,99 USD/ay**, yıllık ödemede **14,16 USD/ay** (KDV hariç), 30 saate kadar, 100 katılımcı. Zoom'a göre görüşme planlayan her kişi kendi lisansına ihtiyaç duyar → 2 koç için 2 lisans.
- **Not:** Bağlantılar elle giriliyor; bu çalışan bir yöntem. Her koç için sabit bir toplantı bağlantısı kullanmak yerine her seans için ayrı bağlantı oluşturmak gizlilik açısından daha iyidir.

### 3.5 Sanal POS (online kart ile ödeme alma)

**Öneri:** **iyzico** (kod zaten iyzico Checkout Form'a göre yazılı). **Yedek:** **PayTR** (teklif alınarak). Banka sanal POS'u bu aşamada önerilmez (aşağıda neden).

#### TCMB izin durumu (doğrulandı)

TCMB'nin **Elektronik Para Kuruluşları** sayfasında (tablonun kopyası 12.12.2026 tarihli; başvurudan önce tekrar bakın):
- **İyzi Ödeme ve Elektronik Para Hizmetleri A.Ş.** — faaliyette olanlar listesinde (sıra 19).
- **Paytr Ödeme ve Elektronik Para Kuruluşu A.Ş.** — faaliyette olanlar listesinde (sıra 33).
- Ödeme Kuruluşları sayfasında iyzi, PayU ve Paynet'i birleşme yoluyla devralan şirket olarak geçiyor.
- Bankalar bu listelerde yer almaz (banka oldukları için ayrı düzenlemeye tabidir).

Sayfalar:
- https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB%20TR/Main%20Menu/Temel%20Faaliyetler/Odeme%20Hizmetleri/Elektronik%20Para%20Kuruluslari
- https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB%20TR/Main%20Menu/Temel%20Faaliyetler/Odeme%20Hizmetleri/Odeme%20Kuruluslari

#### Karşılaştırma

| Ölçüt | iyzico (öneri) | PayTR (yedek) | Banka sanal POS |
|---|---|---|---|
| Şahıs işletmesi | Evet: iyzico sayfasına göre şahıs şirketi dahil vergi mükellefi şirketler kurumsal hesap açabiliyor | Belgeler işletme türüne göre değişiyor; vergi levhası istendiği için vergi mükellefi işletme uygun görünüyor (temsilciye doğrulatın) | Bankaya göre değişir, **kontrol edilemedi** |
| Online hizmet satışı | Fiziksel ürün yoksa hizmet için iade politikası yeterli; koçluk için özel belge şartı sayfada yok | Sayfada bilgi yok, sorulacak | Sorulacak |
| Komisyon | **%4,29 + 0,25 TL** başarılı işlem başına (aylık 20.000 TL üzeri satış için; altı için özel teklif). Taksit SSS'sinde "BSMV dahil" ifadesi var; KDV durumu yazmıyor | **Yayınlanmıyor**, işlem hacmine göre teklif | Teklif |
| Kurulum / aylık / yıllık ücret | Yok (sayfaya göre) | Yok (sayfaya göre; kurulum, entegrasyon, aylık, yıllık, işlem başı sabit ücret yok, sadece komisyon) | Teklif |
| Ödeme vadesi | Pazartesi–Pazar satışlar Pazar 23:59'da kesilir, 2 günlük blokajdan sonra ilk Çarşamba aktarılır; ilerleyen dönemde paneldeki vadeye göre. Fiyat sayfasında "genelde 3 hafta sonra" ifadesi de var → **ilk anlaşmada netleştirin** | Mağazaya tanımlanan vade sonunda; hafta sonu/tatilde ödeme yok | Teklif |
| İade maliyeti | Sayfaya göre iadeden ücret kesilmiyor | Sayfada yok, sorulacak | Sorulacak |
| Ters ibraz (itiraz) maliyeti | **Ücret yazmıyor → bilinmiyor.** İtiraz belgesi yetersizse tutar işyerinden tahsil ediliyor | Sorulacak | Sorulacak |
| Test ortamı | Var: iyzico sandbox (geliştirici açar) | Belgelerde test kartları ve canlıya geçiş bölümü var; ayrıntı sorulacak | Bankaya göre |
| Mevcut kodla uyum | **Hazır** | Yeni geliştirme gerekir | Yeni geliştirme gerekir |

**Neden iyzico:** Kod hazır, şahıs işletmesi kabul ediliyor, ücretler yayınlanmış, test ortamı belgeli. **Neden yedek PayTR:** TCMB izinli, sabit ücret yok ve teklif usulüyle daha düşük oran çıkabilir; ama geçiş geliştirme maliyeti getirir. **Neden banka değil:** Ücretleri yayınlanmıyor, entegrasyon yeniden yazılmalı ve başvuru süreci bilinmiyor.

#### Başvuru belgelerinin isimleri

- **iyzico** (iyzico sayfalarından): İmza sirküleri (şahıs işletmesinde imza beyannamesi olabilir, mali müşavire sorun), vergi levhası, işletme sahibinin kimlik fotokopisi, başvuruda doğrulanan IBAN (doğrulanamazsa hesap sahibini ve IBAN'ı gösteren banka belgesi), Findeks Risk Raporu (yardım sayfasında geçiyor).
- **PayTR** (sitesinden): Vergi levhası, imza sirküleri, kimlik kartı, ikametgâh belgesi, işletme banka hesabı bilgisi. Kesin liste müşteri temsilcisi tarafından e-postayla gönderiliyor.

#### Başvuru için sitede yayında olması gerekenler (iyzico sanal POS sayfasından)

Başvuru sırasında gerçek satış kapalı olabilir, ama şu sayfalar **kendi alan adınızla** yayında olmalı:
1. Hizmetler ve **fiyatları** görünen paket sayfaları (öğrenci koçluğu aylık 15.000 TL; davranış eğitimi 4 görüşme 15.000 TL, 8 görüşme 25.000 TL).
2. **Gizlilik politikası** (KVKK aydınlatma metni ile birlikte).
3. **Mesafeli satış sözleşmesi** (ve ön bilgilendirme formu).
4. **Teslimat / iade (cayma) politikası** — hizmet satışında hizmete özel iade politikası.
5. **Hakkımızda** sayfası.
6. Ana sayfada **iletişim bölümü:** ticari unvan, MERSİS numarası, adres, KEP adresi, e-posta, telefon, (varsa) meslek odası bilgisi. Şahıs işletmesinde MERSİS/KEP karşılığı ne olacak, mali müşavire sorun.
7. Ödeme sayfasında **SSL** (Vercel otomatik sağlar).
8. **"iyzico ile Öde", Visa ve Mastercard logoları.**

Ödeme düğmesinin başvuru incelemesi sırasında nasıl görünmesi gerektiğini (kapalı mı, "yakında" mı) başvuruda temsilciye sorun. Yasal metinlerin içeriği hukukçu tarafından kontrol edilmeli (Bölüm 3.6).

#### e-Fatura / e-Arşiv ve vergi: Mali müşavire sorulacaklar

1. Her öğrenci satışı için fatura (e-arşiv) kesmemiz gerekiyor mu, hangi programla? iyzico, her müşteriye toplam tutar üzerinden fatura kesilmesini istiyor.
2. iyzico'nun bize kestiği komisyon faturalarını nasıl işleyeceğiz? Komisyona KDV ekleniyor mu?
3. Vercel, Supabase, Google, Resend gibi yurt dışı hizmetler için "sorumlu sıfatıyla KDV" beyanı gerekiyor mu? Faturaları nereden indireceğiz?
4. ETBİS kaydı bizim için zorunlu mu?
5. Şahıs işletmesi için KEP adresi ve sitede MERSİS yerine hangi numara yazılmalı?
6. İmza sirküleri yerine imza beyannamesi yeterli mi?
7. İki koç gelir paylaşımı nasıl kayda geçecek (İlknur'un işletmedeki statüsü)?

#### Teklif talep metni (PayTR veya banka için; kopyalayıp gönderin)

> Konu: Sanal POS teklif talebi – online koçluk hizmeti
>
> Merhaba,
>
> Şahıs işletmesi olarak online öğrenci koçluğu ve davranış eğitimi hizmeti veriyoruz (canlı görüntülü seanslar; fiziksel ürün yok). Kendi web sitemiz üzerinden kartla tahsilat yapmak istiyoruz. Paket fiyatlarımız 15.000 TL ile 25.000 TL arasında; başlangıçta aylık tahmini 10–80 işlem, aylık tahmini ciro 128.000 TL ile 1.280.000 TL arası.
>
> Aşağıdaki konularda yazılı teklif rica ederiz:
> 1. Tek çekim komisyon oranı ve varsa işlem başı sabit ücret (KDV/BSMV dahil mi?)
> 2. Ödeme vadesi (paranın hesaba geçme süresi) ve ilk aylardaki blokaj süresi
> 3. Kurulum, yıllık veya aylık sabit ücret
> 4. İade ve ters ibraz (chargeback) ücretleri
> 5. Şahıs işletmesi ve online hizmet satışı için uygunluk, istenen belgelerin listesi
> 6. Başvuru incelemesinde sitede bulunması gereken sayfalar
> 7. Test ortamı ve entegrasyon belgeleri
>
> Teşekkürler.

(Gönderirken işletme adı ve iletişim bilgisi sizin tarafınızdan eklenecek.)

### 3.6 Hata bildirimi, kesinti takibi, parola yöneticisi, MFA, bakım, uzman hizmetleri

#### Sürekli yazılım gideri (ücretsiz seçenekler yeterli)

| İhtiyaç | Öneri | Yedek | Not |
|---|---|---|---|
| Kesinti takibi | **UptimeRobot Free**: 50 izleme, 5 dakikada bir kontrol; sayfada "kişisel ve ticari projeler için uygun" yazıyor | UptimeRobot Solo (yıllık ödemede 12 USD/ay) | Site kapanırsa e-posta gelir |
| Hata bildirimi | **Sentry Developer (ücretsiz)**: 1 kullanıcı, ayda 5.000 hata | Vercel'in kendi kayıtları (Hobby'de 1 saat, Pro'da 1 gün saklanır) | Sentry ücretsiz planın ticari kullanım koşulu fiyat sayfasında yazmıyor → **kontrol edilemedi**. Kurulum geliştirici işidir; "şimdilik isteğe bağlı" |
| Parola yöneticisi | **Bitwarden ücretsiz kişisel hesap** (her koç kendi hesabı) | Bitwarden Teams: kullanıcı başına 4 USD/ay (yıllık) — ortak kasa gerekirse | Ücretsiz 2 kişilik paylaşım seçeneği sayfada görünmedi → kontrol edilemedi |
| MFA | GitHub, Vercel, Supabase, Google, iyzico, alan adı firması hesaplarında açın | — | Ücretsiz |

#### Bakım (aylık, yaklaşık 30 dakika; geliştirici veya sahibi)

- Supabase yedeklerinin alındığını panelde kontrol etmek; ayda bir dışa aktarımı ayrı yerde saklamak.
- Vercel ve Supabase kullanım/fatura ekranına bakmak.
- UptimeRobot ve Sentry uyarılarını gözden geçirmek.
- Alan adı ve abonelik yenileme tarihlerini takvimde tutmak.
- Ayrılan çalışan/geliştirici olursa erişimlerini kapatmak.

#### Bir defalık uzman hizmetleri (yazılım gideri değil)

| Hizmet | Ne zaman | Ücret |
|---|---|---|
| Bağımsız güvenlik incelemesi (sızma testi değil, kod ve ayar incelemesi de olabilir) | Satışa açılmadan önce | **Teklif alınacak** |
| Hukuk danışmanlığı: mesafeli satış sözleşmesi, ön bilgilendirme, cayma/iade politikası, KVKK aydınlatma ve açık rıza metinleri, çocuk verisi, yurt dışına veri aktarımı (Supabase Frankfurt, Google, Vercel) | Satışa açılmadan önce | **Teklif alınacak** |
| Mali müşavir: kuruluş/vergi düzeni, e-arşiv | Hemen | **Teklif alınacak** (aylık sürekli ücret olabilir) |

### 3.7 Geliştirme ve yapay zekâ maliyeti

- Yapay zekâ kodlama araçları, geliştirici abonelikleri ve geliştirici saat ücreti **sitenin çalışması için gerekmez**; bu yüzden aylık site giderine **eklenmedi**.
- Bütçede ayrı bir "geliştirme" satırı olarak "bilinmiyor / kullanıcıya bağlı" gösterildi. Geliştiriciyle ayrıca konuşun.
- Vercel'in kampanya paketindeki "Token Pass" gibi yapay zekâ kredileri de siteniz için gerekmez.

---

## 4. Satın alma tablosu

USD fiyatlar KDV hariç. Kur: 1 USD = 51,4406 TL (TCMB, 21.12.2026 döviz satış).

| Öncelik | İhtiyaç | Mevcut çözüm yeterli mi? | Önerilen sağlayıcı ve tam plan adı | Kaç adet? | Bugün ödenecek | Yenileme ve kullanım maliyeti | Ne zaman gerekli? | Resmî bağlantı ve kontrol tarihi (bugün 22.12.2026) |
|---|---|---|---|---|---|---|---|---|
| 1 | Alan adı + DNS | Kontrol gerekiyor (büyük olasılıkla yok) | TRABİS'e bağlı bir kayıt kuruluşu, `.com.tr` (isteğe bağlı ek `.com`) | 1 (veya 2) | 0 TL | Yıllık; **fiyat kontrol edilemedi**, kayıt kuruluşunun sayfasından | Yayından önce (ilk alınacak) | https://www.trabis.gov.tr/FAQ/1 — 22.12.2026 |
| 2 | Kurumsal e-posta + görüşme | Kontrol gerekiyor | Google Workspace **Business Starter** (Esnek plan) | 2 kullanıcı | 0 TL | 7 USD × 2 = 14 USD/ay (≈720 TL); tanıtım fiyatı varsa ilk 3 ay daha düşük; TL fiyatı kontrol edilemedi | Yayından önce | https://workspace.google.com/intl/tr/pricing — 22.12.2026 |
| 3 | Hosting | Hayır (Hobby ticari kullanıma kapalı) | Vercel **Pro** (kampanya paketi değil) | 1 geliştirici koltuğu | 0 TL | 20 USD/ay (≈1.029 TL) + 20 USD krediyi aşan kullanım; harcama limiti tanımlanabilir | Yayından/tanıtımdan önce | https://vercel.com/docs/plans/pro-plan, https://vercel.com/legal/terms — 22.12.2026 |
| 4 | Veritabanı, giriş, yedek | Hayır (Free: yedek yok, duraklama, sızdırılmış parola koruması yok) | Supabase **Pro** | 1 proje | 0 TL | 25 USD/ay (≈1.286 TL); spend cap açık kalsın | Yayından önce | https://supabase.com/pricing — 22.12.2026 |
| 5 | Sistem e-postası | Kontrol gerekiyor | Resend **Free** | 1 hesap, 1 alan adı | 0 TL | 0 USD; günde 100 / ayda 3.000 aşılırsa Resend Pro 20 USD/ay | Yayından önce | https://resend.com/pricing — 22.12.2026 |
| 6 | Sanal POS | Hayır (hesap yok) | **iyzico** sanal POS / Checkout Form (kurumsal hesap) | 1 | 0 TL | %4,29 + 0,25 TL başarılı işlem başına; ters ibraz ücreti bilinmiyor | Başvuru: site + yasal sayfalar yayında olunca; satıştan önce onaylı olmalı | https://www.iyzico.com/isim-icin/sanal-pos, https://www.iyzico.com/fiyatlandirma — 22.12.2026 |
| 7 | Kesinti takibi | Eksik | UptimeRobot **Free** | 1 hesap | 0 TL | 0 TL | Yayından önce | https://uptimerobot.com/pricing/ — 22.12.2026 |
| 8 | Parola yöneticisi | Kontrol gerekiyor | Bitwarden **Free** (kişisel) | 2 hesap | 0 TL | 0 TL | Bugün | https://bitwarden.com/pricing/business/ — 22.12.2026 |
| 9 | Kod deposu | Evet (sahiplik kontrolüyle) | GitHub **Free** | Mevcut | 0 TL | 0 TL | Mevcut | https://github.com/pricing — 22.12.2026 |
| 10 | Hata bildirimi | Eksik (isteğe bağlı) | Sentry **Developer** | 1 kullanıcı | 0 TL | 0 TL (5.000 hata/ay) | Yayından sonra, isteğe bağlı | https://sentry.io/pricing/ — 22.12.2026 |
| 11 | Görüşme yedeği | — | Zoom **Pro** (sadece Meet sorun çıkarırsa) | 2 lisans | 0 TL | 16,99 USD/ay/lisans (aylık) veya 14,16 USD/ay/lisans (yıllık) | Şimdilik alma | https://zoom.us/pricing — 22.12.2026 |
| 12 | Hukuk, güvenlik incelemesi, mali müşavir | Kontrol gerekiyor | Uzman hizmeti | — | 0 TL | **Teklif alınacak** | Satıştan önce (mali müşavir hemen) | — |

---

## 5. Talimat kartları

Panelde gördüğünüz düğme adları zamanla değişebilir. Aşağıda yalnızca sağlayıcının kendi belgesinde geçen adlar yazıldı; diğer adımlar genel ifade edildi.

### Kart 1 — Alan adı
- **Kim açar:** İşletme sahibi (alan adı işletme sahibi adına kayıtlı olmalı).
- **Resmî sayfa:** TRABİS bilgi sayfası https://www.trabis.gov.tr ; satın alma TRABİS'e bağlı bir kayıt kuruluşundan.
- **Doğru seçim:** `.com.tr`, 1 yıl (veya daha uzun), otomatik yenileme açık.
- **Atlanabilecek ek satışlar:** SSL, hosting, e-posta paketi, site oluşturucu, SEO.
- **Ücret ne zaman başlar:** Satın alırken peşin; yıllık yenilenir.
- **Hangi ayar:** Otomatik yenileme açık, kayıt e-postası kalıcı kişisel e-posta, varsa transfer kilidi açık, hesapta MFA açık.
- **Başarı nasıl anlaşılır:** Alan adı panelinizde "aktif" görünür ve WHOIS sorgusunda kayıtlıdır.
- **Ekip ardından ne yapar:** Geliştirici Vercel'de **Settings > Domains > Add Existing** ile alan adını ekler, Vercel'in gösterdiği A/CNAME kaydını sizin DNS panelinize girer.

### Kart 2 — Google Workspace Business Starter
- **Kim açar:** İşletme sahibi (yönetici olarak). İlknur ikinci kullanıcı olarak eklenir.
- **Resmî sayfa:** https://workspace.google.com/intl/tr/pricing
- **Doğru plan:** Business Starter, 2 kullanıcı. Esnek (aylık) plan; ileride yıllık taahhüde geçilebilir.
- **Atlanabilecek ek satışlar:** Google üzerinden alan adı satın alma (alan adını zaten aldınız), daha üst planlar, ek depolama, yapay zekâ eklentileri.
- **Ücret ne zaman başlar:** Deneme süresi ve fatura başlangıcı kayıt ekranında gösterilir; **kontrol edin**.
- **Hangi ayar:** Her iki kullanıcıda iki aşamalı doğrulama; alan adı doğrulaması için Google'ın verdiği kayıt DNS'e girilir; e-posta (MX), SPF, DKIM kayıtları eklenir.
- **Başarı nasıl anlaşılır:** `ilknur@alanadiniz` adresine dışarıdan gönderilen e-posta gelir; giden e-posta spam'e düşmez; Meet'te 3 kişilik test görüşmesi 60 dakikayı aşar.
- **Ekip ardından ne yapar:** Geliştirici SPF'yi Resend'i de kapsayacak şekilde birleştirir, DMARC ekler. Koçlar seans bağlantılarını kendi Workspace hesaplarından oluşturur.

### Kart 3 — Vercel Pro
- **Kim açar:** İşletme sahibi (kart sahibinin hesabı); geliştirici ekip üyesi olur.
- **Resmî sayfa:** https://vercel.com/docs/plans/pro-plan
- **Doğru plan:** Pro, 1 koltuk. Vercel belgesindeki adımlar: Dashboard → **Settings** → **Billing** → **Upgrade** → kart bilgisi → **Confirm and Upgrade**.
- **Atlanabilecek ek satışlar:** "Holiday Bundle"/"Token Pass", ek geliştirici koltuğu, Password Protection, Web Analytics Plus, Speed Insights Plus, Observability Plus, SAML, Static IPs.
- **Ücret ne zaman başlar:** Yükseltmede; aylık faturalanır. Pro deneme süresinde bedava alan adı hakkı yok (zaten `.com.tr` için geçerli değil).
- **Hangi ayar:** Harcama yönetiminde uyarı eşiğini 200 USD'den düşürün; **Settings > Members** altında "Automatically add private repository committers as Developers" ayarını **Off** yapın.
- **Başarı nasıl anlaşılır:** Billing sayfasında plan "Pro" görünür; site aynı adreste çalışmaya devam eder.
- **Ekip ardından ne yapar:** Fonksiyon bölgesini (Avrupa) kontrol eder, alan adını bağlar.

### Kart 4 — Supabase Pro
- **Kim açar:** İşletme sahibi (organizasyon sahibi olmalı).
- **Resmî sayfa:** https://supabase.com/pricing
- **Doğru plan:** Pro, mevcut Frankfurt projesi yükseltilir; **yeni proje açılmaz**.
- **Atlanabilecek ek satışlar:** PITR, daha büyük işlem gücü (compute), gelişmiş telefon MFA, IPv4, özel alan adı eklentisi, Team planı.
- **Ücret ne zaman başlar:** Yükseltmede; aylık.
- **Hangi ayar:** Spend cap **açık kalsın**. Ardından sızdırılmış parola koruması açılır (geliştirici).
- **Başarı nasıl anlaşılır:** Plan "Pro" görünür; **Database > Backups** altında günlük yedekler listelenmeye başlar; Supabase güvenlik uyarısındaki "leaked password protection" uyarısı kalkar.
- **Ekip ardından ne yapar:** Özel SMTP olarak Resend'i bağlar; ilk yedeğin oluştuğunu doğrular; ayda bir dışa aktarım planlar.

### Kart 5 — Resend (sistem e-postası)
- **Kim açar:** İşletme sahibi açar, geliştirici ekip üyesi olur (veya sahibi geliştiriciye API anahtarını parola yöneticisiyle iletir; e-postayla göndermeyin).
- **Resmî sayfa:** https://resend.com/pricing
- **Doğru plan:** Free.
- **Atlanabilecek ek satışlar:** Pro (sınır aşılana kadar), ek alan adları.
- **Ücret ne zaman başlar:** Free'de yok.
- **Hangi ayar:** Alan adı doğrulaması; Resend panelinin verdiği DNS kayıtları girilir.
- **Başarı nasıl anlaşılır:** Panelde alan adı doğrulanmış görünür; şifre sıfırlama e-postası gerçek bir adrese gelir ve spam'e düşmez.
- **Ekip ardından ne yapar:** Supabase'e özel SMTP olarak tanımlar, günlük gönderim sayısını izler.

### Kart 6 — iyzico başvurusu
- **Kim açar:** İşletme sahibi (vergi levhası ve IBAN sahibi).
- **Resmî sayfa:** https://www.iyzico.com/isim-icin/sanal-pos ve belgeler için https://www.iyzico.com/en/help-center/application/required-documents/
- **Doğru seçim:** **Kurumsal (şirket sahibi) hesap**, sanal POS / site üzerinden ödeme. "Link ile ödeme" ve bireysel hesap değil.
- **Atlanabilecek ek satışlar:** Multi Currency (yıllık 99 TL), Kart Saklama.
- **Ücret ne zaman başlar:** Sabit ücret yok; komisyon sadece başarılı satışta kesilir.
- **Ön koşul:** Alan adıyla yayında site, fiyatlı paketler, yasal sayfalar, iletişim bilgileri, logolar (Bölüm 3.5), işletme adına IBAN.
- **Hangi ayar:** Panelde MFA (varsa), ödeme vadesinin ve blokaj süresinin kontrolü (iyzico'ya göre ayarlar bölümünde görünür).
- **Başarı nasıl anlaşılır:** Başvuru onay e-postası gelir; panelde canlı API anahtarları görünür.
- **Ekip ardından ne yapar:** Önce iyzico test ortamında (sandbox) uçtan uca deneme yapar, sonra canlı anahtarları Vercel'e gizli değişken olarak girer, 1 adet küçük gerçek ödeme + iade testi yapar.

### Kart 7 — UptimeRobot
- **Kim açar:** İşletme sahibi veya geliştirici.
- **Resmî sayfa:** https://uptimerobot.com/pricing/
- **Doğru plan:** Free.
- **Atlanabilecek ek satışlar:** Solo ve üstü planlar.
- **Ücret ne zaman başlar:** Yok.
- **Hangi ayar:** Ana sayfa ve giriş sayfası için izleme; uyarı e-postası her iki koça.
- **Başarı nasıl anlaşılır:** Panelde izleme "up" görünür.
- **Ekip ardından ne yapar:** Kesinti uyarısı gelirse kime haber verileceğini yazılı belirler.

### Kart 8 — Bitwarden
- **Kim açar:** Her koç kendi hesabını.
- **Resmî sayfa:** https://bitwarden.com
- **Doğru plan:** Ücretsiz kişisel hesap.
- **Atlanabilecek ek satışlar:** Premium, Families, Teams (ortak kasa gerekmedikçe).
- **Hangi ayar:** Güçlü ana parola, MFA.
- **Başarı nasıl anlaşılır:** Tüm servis şifreleri kasada; başka yerde (not defteri, e-posta) şifre yok.
- **Ekip ardından ne yapar:** Ortak hesaplara ait kurtarma kodlarını işletme sahibinin kasasında saklar.

---

## 6. Bilinmeyenler ve sahibinin vermesi gereken kararlar

**Kontrol edilemeyen rakamlar (uydurulmadı):**
- `.com.tr` / `.com` alan adı fiyatı → seçtiğiniz kayıt kuruluşunun sayfası.
- Google Workspace'in Türkiye'deki TL fiyatı, yıllık taahhüt tutarı ve tanıtım fiyatının koşulları → https://workspace.google.com/intl/tr/pricing
- PayTR komisyon oranı ve vadesi → teklif.
- Banka sanal POS ücretleri → teklif.
- iyzico ters ibraz ücreti, iyzico komisyonuna KDV eklenip eklenmediği → iyzico'ya sorun.
- Yabancı servislere Türkiye'de eklenecek vergi (KDV / sorumlu sıfatıyla KDV) → mali müşavir.
- KEP adresi ücreti (gerekirse) → KEP hizmet sağlayıcısı.
- Mali müşavir, hukuk ve güvenlik incelemesi ücretleri → teklif.
- Resend, Sentry ücretsiz planlarında ticari kullanım koşulu; ücretsiz Google hesabının ticari kullanımı → ilgili sağlayıcının kullanım koşulları.
- Vercel fiyat sayfasındaki kampanya (25 USD/ay yenileme) ile belgedeki 20 USD arasındaki fark → ödeme ekranında kontrol.

**Sahibinin kararları:**
1. Alan adı: `.com.tr` mi, `.com` mu, ikisi birden mi? İsim ne olacak?
2. Kurumsal e-posta + görüşme için Google Workspace (önerilen) mi, ucuz e-posta (Zoho) + ayrı görüşme mi?
3. Ödeme sağlayıcısı: iyzico (kod hazır) mı, PayTR teklifi daha iyi gelirse geliştirme maliyetini göze alarak geçiş mi?
4. Abonelikler hangi kartla ve kimin adına ödenecek (faturaların işletme adına kesilmesi için)?
5. Hukuk, güvenlik incelemesi ve mali müşavir için kimden teklif alınacak?
6. Hesapların sahibi kim olacak (önerimiz: hepsi işletme sahibinde, geliştirici ve İlknur ekip üyesi)?
