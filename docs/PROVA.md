# 10 dakikalık prova (kurgusal aile)

> Bu prova, yeni sistem **test ortamına** kurulduktan sonra yapılır: ayrı Supabase test projesi ve ödeme ortamı "simülasyon". Canlı sitede yapılmaz. Kurgusal adlar kullanın, gerçek öğrenci bilgisi girmeyin.

Hazırlık için dört ayrı tarayıcı penceresi açın; birinden en az biri gizli pencere olsun. Her kişi kendi penceresinde girer.

| Kişi | Örnek e-posta | Rol |
|---|---|---|
| Siz | (kendi test adresiniz) | Yönetici + Koç |
| Kurgusal veli | veli.deneme@… | Veli |
| Kurgusal öğrenci | ogrenci.deneme@… | Öğrenci |
| İkinci kurgusal veli | baska.veli@… | Veli (başka aile) |

| Dakika | Kim | Ekran | Ne yapın | Beklenen sonuç |
|---|---|---|---|---|
| 0–1 | Siz | Giriş → İki adımlı doğrulama | Telefonla QR kodu okutup 6 haneli kodu girin | "Yönetici" ve "Koç: öğrencilerim" menüleri görünür |
| 1–2 | Öğrenci, Veli | Kayıt ol | Öğrenci "öğrenci", veli "veli" olarak üye olur | Veli panelinde "Henüz bağlı öğrenci yok" yazar |
| 2–3 | Siz | Yönetici → Veli doğrulama ve davet | Öğrenciyi seçin, velinin e-postasını yazın, "Doğruladım" kutusunu işaretleyin | Tek kullanımlık bir bağlantı çıkar |
| 3 | Siz | Yönetici → Koç atama | Kendinizi öğrenciye koç olarak atayın | Atama listede görünür |
| 3–4 | Siz | Yönetici → Paketler | "deneme-4" anahtarıyla, türü "Test paketi", 4 seans, 35 gün olan bir paket oluşturun | Listede "TEST" etiketiyle görünür |
| 4–5 | Veli | Davet bağlantısı | Bağlantıyı açıp "Daveti kabul et" deyin | "Çocuğum ve paketler" sayfasında öğrencinin adı görünür |
| 5–6 | Veli | Çocuğum ve paketler → test paketi | Ekranda **öğrencinin adı** yazıyor mu, bakın. Onay kutularını işaretleyin → "Başarılı ödeme" | "Ödemeniz alındı"; kalan hak **4** |
| 6–7 | Siz | Koç → öğrenci | 5 dakika sonrası için seans planlayın | Kalan hak **3** (bir hak ayrıldı). Öğrenci panelinde seans ve bağlantı görünür |
| 7–8 | Siz | Koç → öğrenci | Bir görev ekleyin. "Veliye özet" taslağı yazın, önizleyin, "Veliyle paylaş" deyin | Görev öğrencide görünür. Özet velide görünür, **öğrencide görünmez** |
| 8–9 | İkinci veli | Panel | Kendi panelinize bakın | Kurgusal ailenin hiçbir bilgisi görünmez |
| 9–10 | Siz | Yönetici → İşlem kaydı | Son işlemleri okuyun | Davet, atama, sipariş, ödeme, seans, paylaşım kayıtlı. Not metni kayıtta yok |

Prova sonunda yönetici ekranından veli bağlantısını **kaldırın**. Velinin açık sayfasını yenileyin: öğrencinin bilgileri artık görünmemeli.

## İlknur'un yetkisi

- **Yeni öğrenciye koç atamak** ve **veli doğrulamak** için İlknur'a **Yönetici** rolü verilmeli. Rolü Yönetici → Roller bölümünden verirsiniz.
- Kendisi de seans yapacaksa ayrıca **Koç** rolü verilmeli.
- Yönetici rolü siparişleri, iade taleplerini ve işlem kaydını da görür. Koçların paylaşılmamış taslaklarını **göremez**.
- Şu an yalnızca "koç ata" yetkisi veren daha dar bir rol yok. Gerekirse eklenebilir.
- Her iki rol de iki adımlı doğrulama ister.

## Bir şey ters giderse ilk yapılacaklar

| Durum | İlk adımlar |
|---|---|
| Yanlış öğrenciye paylaşım | 1) Yönetici → yanlış veli bağlantısını ya da koç atamasını hemen kaldırın; erişim anında kapanır. 2) İşlem kaydından neyin, ne zaman paylaşıldığını not edin. 3) Hukuk danışmanınıza KVKK ihlal bildirimi gerekip gerekmediğini sorun. Kurula bildirim süresi kısadır. |
| Kişi hesabına giremiyor | 1) "Şifremi unuttum" bağlantısını kullanmasını söyleyin. 2) Koç ya da yöneticinin telefonu kaybolduysa iki adımlı doğrulama Supabase panelinden sıfırlanır. Bu adımı teknik destek yapar. 3) Kişinin şifresini ya da kodunu asla sohbete veya e-postaya yazdırmayın. |
| Para çekildi ama paket açılmadı | 1) Yönetici → Ödeme mutabakatı → "Yeniden sorgula". 2) "Tutar uyuşmuyor" yazıyorsa iyzico panelinde ödemeyi bulun (ekrandaki iyzico numarasıyla). 3) Hak elle açılmaz: ya iade edin ya da teknik destekle inceleyin. Aileye "ikinci kez ödemeyin" deyin. |
| Site açılmıyor | 1) Vercel ve Supabase durum sayfalarına bakın. 2) Son yayından sonra başladıysa Vercel'de önceki sürüme dönün (bkz. docs/OPERASYON.md). 3) Ailelere seans bağlantısını WhatsApp'tan iletin. |
