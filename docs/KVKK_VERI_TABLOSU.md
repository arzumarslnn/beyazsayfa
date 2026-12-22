# KVKK veri tablosu (TASLAK: hukukçu incelemesi gerekir)

Köşeli parantezli alanlar işletme ve hukukçu tarafından doldurulmalıdır. Hukuki sebepler bilinçli olarak boş bırakıldı.

| Veri | Kimden | Amaç | Hukuki sebep | Nerede | Kim görür | Saklama |
|---|---|---|---|---|---|---|
| Ad, e-posta, telefon | öğrenci, veli | hesap, iletişim | [ ] | Supabase [bölge] | kendisi, bağlı veli/öğrenci, atanmış koç, yönetici | [ ] |
| Doğum tarihi | öğrenci | 18 yaş kontrolü | [ ] | Supabase | kendisi, yönetici | [ ] |
| Sınıf | öğrenci | koçluk planı | [ ] | Supabase | kendisi, veli, koç, yönetici | [ ] |
| Veli doğrulama notu | yönetici | temsil yetkisini kanıtlama | [ ] | Supabase | yönetici | [ ] |
| Seans tarih/saat, katılım | koç | hizmetin ifası | [ ] | Supabase | öğrenci, veli (takvim izni), koç, yönetici | [ ] |
| Görüşme bağlantısı | koç | görüşmeye katılım | [ ] | Supabase | öğrenci, koç | seans bitince silinebilir [ ] |
| Görevler | koç | koçluk | [ ] | Supabase | öğrenci, koç | [ ] |
| Geri bildirim ve özet metinleri | koç | koçluk, veli bilgilendirme | [ ] | Supabase | ilgili alıcı ve koç | [ ] |
| Sipariş ve ödeme sonucu | sistem | satış, muhasebe | [ ] | Supabase | alan kişi, yönetici | [mevzuat süresi] |
| Fatura bilgisi (ad, T.C. no, adres) | alan kişi | fatura | [ ] | yalnızca iyzico'ya iletilir, bizde saklanmaz | iyzico | iyzico'nun süresi |
| Kart bilgisi | alan kişi | ödeme | — | yalnızca iyzico | iyzico | bizde hiç yok |
| İşlem kaydı (kim, ne zaman, ne) | sistem | güvenlik | [ ] | Supabase | yönetici | [ ] |
| Test, deneme, davranış kayıtları (mevcut site) | öğrenci, veli | koçluk | [ ] | Supabase | mevcut kurallara göre | [ ] |

**Toplanmayan veriler:** sağlık, tanı, ilaç, terapi, psikolojik değerlendirme. Formlarda bunlar için alan yoktur ve koç ekranında yazılmaması için uyarı vardır.

**Dışarıya aktarım:** Supabase, Vercel, iyzico ve [e-posta sağlayıcısı]. Öğrenci bilgileri yapay zekâ hizmetlerine gönderilmez.

**Açık kalan hukuki konular:**
- Yurt dışı aktarım mekanizması.
- VERBİS yükümlülüğü.
- Veli rızası metni.
- Reşit öğrenci izin metni.
- Saklama ve imha politikası.
