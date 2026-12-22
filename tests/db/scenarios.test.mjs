// Değerİz yetki ve ödeme senaryoları (01–07 ve eski açıkların kapatıldığının kontrolü).
// Tüm kişiler ve kayıtlar kurgusaldır. Yerel test veritabanında çalışır.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { su, as, asAal1, anon, service, err, user, linkGuardian, trialPackage, pay, later } from "./helpers.mjs";

const W = {};
before(async () => {
  await su("update public.app_config set sales_open = true");
  W.admin = await user("yonetici");
  W.coach1 = await user("koc");
  W.coach2 = await user("koc");
  // Aile A: veli G1, öğrenci S1 ve kardeşi S3
  W.g1 = await user("veli"); W.s1 = await user("ogrenci", { birth: "2011-05-01" }); W.s3 = await user("ogrenci", { birth: "2014-02-01" });
  // Aile B: veli G2, öğrenci S2
  W.g2 = await user("veli"); W.s2 = await user("ogrenci", { birth: "2010-09-01" });
  // Reşit öğrenci A1 ve velisi GA
  W.a1 = await user("ogrenci", { birth: "2000-01-01" }); W.ga = await user("veli");
  W.linkA1 = await linkGuardian(W.admin, W.s1, W.g1);
  W.linkA3 = await linkGuardian(W.admin, W.s3, W.g1);
  W.linkB = await linkGuardian(W.admin, W.s2, W.g2);
  W.linkAdult = await linkGuardian(W.admin, W.a1, W.ga);
  W.version = await trialPackage(W.admin);
  W.asg1 = (await as(W.admin.id, "select public.admin_assign_coach($1,$2) as a", [W.coach1.id, W.s1.id]))[0].a;
  await as(W.admin.id, "select public.admin_assign_coach($1,$2)", [W.coach1.id, W.s3.id]);
  await as(W.admin.id, "select public.admin_assign_coach($1,$2)", [W.coach2.id, W.s2.id]);
});

test("01 Dört seanslık akış baştan sona çalışır; veliye yalnızca paylaşılan özet gider", async () => {
  const [{ o }] = await as(W.g1.id, "select public.create_order($1,$2) as o", [W.version, W.s1.id]);
  const [order] = await as(W.g1.id, "select amount_kurus, credits, student_id, status from public.orders where id = $1", [o]);
  assert.deepEqual(order, { amount_kurus: 100000, credits: 4, student_id: W.s1.id, status: "bekliyor" });
  assert.equal(await pay(o), "odendi");
  let [sum] = await as(W.g1.id, "select sum(remaining)::int r from public.credit_summary($1)", [W.s1.id]);
  assert.equal(sum.r, 4, "ödeme doğrulanınca tam dört hak");

  const [{ s }] = await as(W.coach1.id, "select public.schedule_session($1,$2,50,'ogrenci','https://meet.ornek.test/abc') as s", [W.s1.id, later(48)]);
  assert.match(await err(as(W.coach1.id, "select public.complete_session($1)", [s])), /seans_baslamadi/, "başlamadan tamamlanamaz");
  await su("update public.sessions set starts_at = now() - interval '60 minutes', ends_at = now() - interval '10 minutes' where id = $1", [s]); // seans saati geldi
  await as(W.coach1.id, "select public.complete_session($1)", [s]);
  [sum] = await as(W.s1.id, "select sum(remaining)::int r from public.credit_summary($1)", [W.s1.id]);
  assert.equal(sum.r, 3, "seans tamamlanınca üç hak kalır");

  await as(W.coach1.id, "insert into public.tasks (student_id, coach_id, title) values ($1, $2, 'Paragraf: 30 soru')", [W.s1.id, W.coach1.id]);
  const [{ id: nS }] = await as(W.coach1.id, "insert into public.notes (student_id, coach_id, audience, body) values ($1,$2,'ogrenci','Öğrenciye geri bildirim') returning id", [W.s1.id, W.coach1.id]);
  const [{ id: nV }] = await as(W.coach1.id, "insert into public.notes (student_id, coach_id, audience, body) values ($1,$2,'veli','Veliye ilerleme özeti') returning id", [W.s1.id, W.coach1.id]);
  await as(W.coach1.id, "insert into public.notes (student_id, coach_id, audience, body) values ($1,$2,'veli','KOÇ TASLAĞI - paylaşılmadı')", [W.s1.id, W.coach1.id]);

  assert.equal((await as(W.g1.id, "select * from public.notes where student_id = $1", [W.s1.id])).length, 0, "taslaklar veliye görünmez");
  await as(W.coach1.id, "select public.share_note($1)", [nV]);
  await as(W.coach1.id, "select public.share_note($1)", [nS]);
  const gNotes = await as(W.g1.id, "select body from public.notes where student_id = $1", [W.s1.id]);
  assert.deepEqual(gNotes.map((n) => n.body), ["Veliye ilerleme özeti"], "veli yalnızca kendisine paylaşılan özeti görür");
  const sNotes = await as(W.s1.id, "select body from public.notes");
  assert.deepEqual(sNotes.map((n) => n.body), ["Öğrenciye geri bildirim"]);
  assert.equal((await as(W.s1.id, "select * from public.tasks")).length, 1, "öğrenci görevini görür");
  assert.equal((await as(W.g1.id, "select * from public.tasks")).length, 0, "veli görevleri görmez");
  await as(W.s1.id, "select public.complete_task(id) from public.tasks where student_id = $1", [W.s1.id]);
  assert.ok((await as(W.s1.id, "select done_at from public.tasks"))[0].done_at, "öğrenci görevi tamamlandı işaretler");
  assert.equal((await as(W.g1.id, "select * from public.sessions where student_id = $1", [W.s1.id])).length, 1, "veli takvimi görür");
  assert.equal((await as(W.g1.id, "select * from public.session_links")).length, 0, "veli görüşme bağlantısını görmez");
  assert.equal((await as(W.s1.id, "select * from public.session_links")).length, 1, "öğrenci görüşme bağlantısını görür");
  W.s1Order = o;
});

test("02 Aileler birbirinin kaydını göremez; kardeşler ve reşit öğrenci ayrı tutulur", async () => {
  for (const [t, col] of [["notes", "student_id"], ["tasks", "student_id"], ["sessions", "student_id"], ["entitlements", "student_id"], ["credit_ledger", "student_id"], ["orders", "student_id"]]) {
    const rows = await as(W.g2.id, `select * from public.${t} where ${col} = $1`, [W.s1.id]);
    assert.equal(rows.length, 0, `B ailesi A'nın ${t} kayıtlarını göremez`);
    const rows2 = await as(W.s2.id, `select * from public.${t} where ${col} = $1`, [W.s1.id]);
    assert.equal(rows2.length, 0, `B öğrencisi A'nın ${t} kayıtlarını göremez`);
  }
  assert.match(await err(as(W.g2.id, "select public.credit_summary($1)", [W.s1.id])), /yetki_yok/);
  assert.match(await err(as(W.g2.id, "select public.create_order($1,$2)", [W.version, W.s1.id])), /yetki_yok/, "başka ailenin öğrencisine paket alınamaz");
  assert.equal((await as(W.g2.id, "update public.notes set body = 'x' where student_id = $1 returning id", [W.s1.id]).catch(() => [])).length, 0, "başka ailenin notu değiştirilemez");
  assert.equal((await as(W.g2.id, "select id from public.profiles where id = $1", [W.s1.id])).length, 0, "başka ailenin öğrenci profili görünmez");
  // Kardeş: S3, S1'in görevlerini görmez
  assert.equal((await as(W.s3.id, "select * from public.tasks where student_id = $1", [W.s1.id])).length, 0);
  // Reşit öğrenci: velisi, öğrenci onay vermeden göremez
  assert.equal(await as(W.ga.id, "select public.is_active_guardian($1) as x", [W.a1.id]).then((r) => r[0].x), false, "reşit öğrencinin bilgisi izinsiz açılmaz");
  assert.match(await err(as(W.ga.id, "select public.create_order($1,$2)", [W.version, W.a1.id])), /yetki_yok/);
  await as(W.a1.id, "select public.student_set_guardian_consent($1, true)", [W.linkAdult]);
  assert.equal(await as(W.ga.id, "select public.is_active_guardian($1) as x", [W.a1.id]).then((r) => r[0].x), true, "onaydan sonra açılır");
  await as(W.a1.id, "select public.student_set_guardian_consent($1, false)", [W.linkAdult]);
  assert.equal(await as(W.ga.id, "select public.is_active_guardian($1) as x", [W.a1.id]).then((r) => r[0].x), false, "onay geri alınınca kapanır");
  // Reşit öğrenci kendi adına alabilir; reşit olmayan alamaz
  assert.ok((await as(W.a1.id, "select public.create_order($1,$2) as o", [W.version, W.a1.id]))[0].o);
  assert.match(await err(as(W.s2.id, "select public.create_order($1,$2)", [W.version, W.s2.id])), /yetki_yok/);
});

test("03 Geçersiz davetler erişim vermez; kayıtla ya da profil düzenlemeyle yetki alınamaz", async () => {
  const st = await user("ogrenci", { birth: "2012-01-01" });
  const gv = await user("veli");
  const other = await user("veli");
  const unconfirmed = await user("veli", { confirmed: false });
  const mk = async (email) => (await as(W.admin.id, "select public.admin_create_guardian_invite($1,$2) as t", [st.id, email]))[0].t;

  // Bekleyen (kabul edilmemiş) davet erişim vermez
  const tPending = await mk(gv.email);
  assert.equal((await as(gv.id, "select public.is_active_guardian($1) as x", [st.id]))[0].x, false);
  // Yanlış hesap
  assert.equal((await as(other.id, "select public.accept_guardian_invite($1) as l", [tPending]))[0].l, null);
  // E-postası doğrulanmamış hesap
  const tUnc = await mk(unconfirmed.email);
  assert.equal((await as(unconfirmed.id, "select public.accept_guardian_invite($1) as l", [tUnc]))[0].l, null);
  // Süresi geçmiş
  const tExp = await mk(gv.email);
  await su("update public.guardian_invites set expires_at = now() - interval '1 minute' where email = $1 and used_at is null and expires_at > now() - interval '1 day' and token_hash = encode(extensions.digest($2, 'sha256'), 'hex')", [gv.email, tExp]);
  assert.equal((await as(gv.id, "select public.accept_guardian_invite($1) as l", [tExp]))[0].l, null);
  // İptal edilmiş
  const tRev = await mk(gv.email);
  const [{ link_id }] = await su("select link_id from public.guardian_invites where token_hash = encode(extensions.digest($1, 'sha256'), 'hex')", [tRev]);
  await as(W.admin.id, "select public.admin_revoke_guardian_link($1)", [link_id]);
  assert.equal((await as(gv.id, "select public.accept_guardian_invite($1) as l", [tRev]))[0].l, null);
  // Rastgele anahtar
  assert.equal((await as(gv.id, "select public.accept_guardian_invite('deadbeef') as l"))[0].l, null);
  // Geçerli davet bir kez kullanılır
  await as(gv.id, "select public.accept_guardian_invite($1)", [tPending]);
  assert.equal((await as(gv.id, "select public.accept_guardian_invite($1) as l", [tPending]))[0].l, null, "kullanılmış davet tekrar çalışmaz");
  // Davet oluşturmak yalnızca yöneticinin işi
  assert.match(await err(as(gv.id, "select public.admin_create_guardian_invite($1,$2)", [st.id, gv.email])), /yetki_yok/);

  // Kayıtla ayrıcalıklı rol alınamaz
  const [{ id: hack }] = await su("insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ('hack-'||md5(random()::text)||'@ornek.test', now(), '{\"role\":\"yonetim\"}') returning id");
  assert.equal((await su("select role from public.profiles where id = $1", [hack]))[0].role, "veli");
  assert.equal((await su("select count(*)::int n from public.user_roles where user_id = $1", [hack]))[0].n, 0);
  // Profil düzenleyerek ya da tabloya yazarak yetki alınamaz
  assert.match(await err(as(hack, "update public.profiles set role = 'yonetim' where id = $1", [hack])), /permission denied/);
  assert.match(await err(as(hack, "insert into public.user_roles (user_id, role) values ($1, 'admin')", [hack])), /permission denied/);
  assert.match(await err(as(hack, "select public.admin_grant_role($1, 'admin')", [hack])), /yetki_yok/);
  assert.match(await err(as(hack, "select public.bootstrap_first_admin('x@y.z')")), /permission denied/);
  // Eski e-postayla otomatik veli eşleşmesi kapalı
  assert.equal((await as(hack, "select public.link_parent($1) as r", [gv.email]))[0].r, "kapali");
});

test("04 Koç ataması ya da veli bağlantısı kalkınca erişim hemen kesilir; yönetici koç taslağını göremez", async () => {
  const st = await user("ogrenci", { birth: "2012-03-03" });
  const gv = await user("veli");
  const link = await linkGuardian(W.admin, st, gv);
  const [{ a }] = await as(W.admin.id, "select public.admin_assign_coach($1,$2) as a", [W.coach2.id, st.id]);
  const [{ o }] = await as(gv.id, "select public.create_order($1,$2) as o", [W.version, st.id]);
  await pay(o);
  await as(W.coach2.id, "select public.schedule_session($1,$2,50,'ogrenci',null)", [st.id, later(72)]);
  await as(W.coach2.id, "insert into public.notes (student_id, coach_id, audience, body) values ($1,$2,'veli','özel taslak')", [st.id, W.coach2.id]);
  await as(W.coach2.id, "insert into public.tasks (student_id, coach_id, title) values ($1,$2,'görev')", [st.id, W.coach2.id]);
  assert.equal((await as(W.coach2.id, "select * from public.notes where student_id = $1", [st.id])).length, 1);
  // Yönetici (koç olmadan) taslağı göremez
  assert.equal((await as(W.admin.id, "select * from public.notes where student_id = $1", [st.id])).length, 0);
  await as(W.admin.id, "select public.admin_end_assignment($1)", [a]);
  for (const t of ["notes", "tasks", "sessions", "entitlements"]) {
    assert.equal((await as(W.coach2.id, `select * from public.${t} where student_id = $1`, [st.id])).length, 0, `atama bitince koç ${t} göremez`);
  }
  assert.match(await err(as(W.coach2.id, "select public.schedule_session($1,$2,50,'ogrenci',null)", [st.id, later(96)])), /yetki_yok/);
  assert.equal((await as(gv.id, "select * from public.sessions where student_id = $1", [st.id])).length, 1);
  await as(W.admin.id, "select public.admin_revoke_guardian_link($1)", [link]);
  for (const t of ["sessions", "entitlements", "orders"]) {
    const where = t === "orders" ? "student_id = $1 and user_id <> auth.uid()" : "student_id = $1";
    assert.equal((await as(gv.id, `select * from public.${t} where ${where}`, [st.id])).length, 0, `bağlantı kalkınca veli ${t} göremez`);
  }
  assert.equal((await as(gv.id, "select * from public.orders where student_id = $1", [st.id])).length, 1, "veli kendi ödeme geçmişini görmeye devam eder");
  assert.match(await err(as(gv.id, "select public.create_order($1,$2)", [W.version, st.id])), /yetki_yok/);
});

test("05 Doğrulanmamış, yanlış tutarlı, yanlış ortamlı ya da başarısız ödeme paket açmaz", async () => {
  const mk = async () => (await as(W.g2.id, "select public.create_order($1,$2) as o", [W.version, W.s2.id]))[0].o;
  const ents = async () => (await su("select count(*)::int n from public.entitlements where student_id = $1", [W.s2.id]))[0].n;
  const o1 = await mk();
  assert.equal(await pay(o1, { success: false }), "basarisiz");
  const o2 = await mk();
  assert.equal(await pay(o2, { amount: 99999 }), "tutar_uyusmuyor");
  assert.equal(await pay(o2, { env: "live" }), "ortam_uyusmuyor");
  assert.equal(await pay(o2, { provider: "iyzico" }), "ortam_uyusmuyor");
  // Ödeme onayını tarayıcıdaki kullanıcı çağıramaz (yalnızca sunucu)
  assert.match(await err(as(W.g2.id, "select public.confirm_payment($1,'simulasyon','X',100000,'TRY','simulation',true)", [o2])), /permission denied/);
  // Kullanıcı siparişi doğrudan "ödendi" yapamaz
  assert.match(await err(as(W.g2.id, "update public.orders set status = 'odendi' where id = $1", [o2])), /permission denied/);
  assert.match(await err(as(W.g2.id, "insert into public.entitlements (order_id, student_id, total, expires_at) values ($1,$2,99,now()+interval '1 day')", [o2, W.s2.id])), /permission denied/);
  assert.equal(await ents(), 0, "hiçbiri hak açmadı");
  // Canlı ortama geçildikten sonra simülasyon siparişi ödenemez
  await su("update public.app_config set payment_env = 'live'");
  try {
    assert.equal(await pay(o2), "ortam_uyusmuyor", "test ödemesi canlı ortamda paket açamaz");
  } finally {
    await su("update public.app_config set payment_env = 'simulation'");
  }
  assert.equal(await ents(), 0);
});

test("06 Aynı ödemenin eşzamanlı ya da tekrarlı bildirimleri en fazla bir paket açar", async () => {
  const [{ o }] = await as(W.g2.id, "select public.create_order($1,$2) as o", [W.version, W.s2.id]);
  const before = (await su("select count(*)::int n from public.entitlements where student_id = $1", [W.s2.id]))[0].n;
  const results = await Promise.all(Array.from({ length: 8 }, () => pay(o, { paymentId: "SIM-CONC-1" })));
  assert.equal(results.filter((r) => r === "odendi").length, 1, "yalnızca bir bildirim paketi açar");
  assert.ok(results.every((r) => r === "odendi" || r === "zaten_odendi"));
  assert.equal(await pay(o, { paymentId: "SIM-CONC-1" }), "zaten_odendi", "gecikmiş bildirim tekrar paket açmaz");
  const after = (await su("select count(*)::int n from public.entitlements where student_id = $1", [W.s2.id]))[0].n;
  assert.equal(after - before, 1);
  const [{ n }] = await su("select count(*)::int n from public.credit_ledger l join public.entitlements e on e.id = l.entitlement_id where e.order_id = $1 and reason = 'kazanim'", [o]);
  assert.equal(n, 1);
  // Aynı sağlayıcı ödeme numarası başka siparişe ikinci kez kullanılamaz
  const [{ o: o3 }] = await as(W.g2.id, "select public.create_order($1,$2) as o", [W.version, W.s2.id]);
  assert.match(await err(pay(o3, { paymentId: "SIM-CONC-1" })), /orders_provider_payment_unique/);
  assert.equal((await su("select status from public.orders where id = $1", [o3]))[0].status, "bekliyor", "doğrulanamayan ödeme beklemede kalır");
});

test("07 Son hak için eşzamanlı iki rezervasyondan biri kabul edilir; seans bir kez tamamlanır; iptal kuralları tutarlı", async () => {
  const st = await user("ogrenci", { birth: "2013-01-01" });
  const gv = await user("veli");
  await linkGuardian(W.admin, st, gv);
  await as(W.admin.id, "select public.admin_assign_coach($1,$2)", [W.coach1.id, st.id]);
  const [{ v1 }] = await as(W.admin.id, "select public.admin_publish_package_version('test-tek-hak', 'Tek hak (test)', 'ogrenci', 25000, 1, 30, '', '') as v1");
  const [{ o }] = await as(gv.id, "select public.create_order($1,$2) as o", [v1, st.id]);
  await pay(o, { amount: 25000 });
  const tries = await Promise.allSettled([
    as(W.coach1.id, "select public.schedule_session($1,$2,50,'ogrenci',null) as s", [st.id, later(100)]),
    as(W.coach1.id, "select public.schedule_session($1,$2,50,'ogrenci',null) as s", [st.id, later(120)]),
  ]);
  assert.equal(tries.filter((t) => t.status === "fulfilled").length, 1, "yalnızca biri kabul edilir");
  assert.match(tries.find((t) => t.status === "rejected").reason.message, /hak_yok/);
  const [{ r }] = await as(st.id, "select sum(remaining)::int r from public.credit_summary($1)", [st.id]);
  assert.equal(r, 0, "kalan hak eksiye düşmez");
  const sid = tries.find((t) => t.status === "fulfilled").value[0].s;
  await su("update public.sessions set starts_at = now() - interval '3 days', ends_at = now() - interval '3 days' + interval '50 minutes' where id = $1", [sid]);
  await as(W.coach1.id, "select public.complete_session($1)", [sid]);
  assert.match(await err(as(W.coach1.id, "select public.complete_session($1)", [sid])), /seans_zaten_kapali/, "aynı seans iki kez tamamlanamaz");

  // Çifte rezervasyon: aynı koç aynı saatte iki öğrenciye, aynı öğrenci aynı saatte iki seansa giremez
  const [{ o: o3 }] = await as(W.g1.id, "select public.create_order($1,$2) as o", [W.version, W.s3.id]);
  await pay(o3);
  const t0 = later(200);
  await as(W.coach1.id, "select public.schedule_session($1,$2,50,'ogrenci',null)", [W.s1.id, t0]);
  assert.match(await err(as(W.coach1.id, "select public.schedule_session($1,$2,50,'ogrenci',null)", [W.s3.id, later(200.5)])), /saat_dolu/, "koç için çakışma");
  assert.match(await err(as(W.coach1.id, "select public.schedule_session($1,$2,30,'veli',null)", [W.s1.id, later(200.2)])), /saat_dolu/, "öğrenci için çakışma");
  const [{ r: s3r }] = await as(W.s3.id, "select sum(remaining)::int r from public.credit_summary($1)", [W.s3.id]);
  assert.equal(s3r, 4, "reddedilen rezervasyon hak düşürmez");

  // İptal: 24 saatten önce hak geri döner; geç iptalde düşer
  const rem = async () => (await as(W.s1.id, "select sum(remaining)::int r from public.credit_summary($1)", [W.s1.id]))[0].r;
  const r0 = await rem();
  const [{ s: early }] = await as(W.coach1.id, "select public.schedule_session($1,$2,50,'ogrenci',null) as s", [W.s1.id, later(300)]);
  assert.equal(await rem(), r0 - 1);
  assert.equal((await as(W.coach1.id, "select public.cancel_session($1) as r", [early]))[0].r, "hak_iade_edildi");
  assert.equal(await rem(), r0);
  assert.match(await err(as(W.coach1.id, "select public.cancel_session($1)", [early])), /seans_zaten_kapali/, "iki kez iptal/iade olmaz");
  const [{ s: late }] = await as(W.coach1.id, "select public.schedule_session($1,$2,50,'ogrenci',null) as s", [W.s1.id, later(5)]);
  assert.equal((await as(W.coach1.id, "select public.cancel_session($1) as r", [late]))[0].r, "gec_iptal_hak_dustu");
  assert.equal(await rem(), r0 - 1);
  // Öğrenci ya da veli seans planlayamaz / iptal edemez
  assert.match(await err(as(W.s1.id, "select public.schedule_session($1,$2,50,'ogrenci',null)", [W.s1.id, later(400)])), /yetki_yok/);
  assert.match(await err(as(W.g1.id, "select public.cancel_session($1)", [early])), /yetki_yok/);
});

test("Ziyaretçi yalnızca yayındaki paketleri görür; kişisel tablolara erişemez", async () => {
  assert.ok((await anon("select * from public.package_versions where active")).length > 0);
  for (const t of ["orders", "entitlements", "sessions", "notes", "tasks", "guardian_links", "audit_log"]) {
    assert.match(await err(anon(`select * from public.${t}`)), /permission denied/, `ziyaretçi ${t} okuyamaz`);
  }
});

test("Denetim kaydı önemli işlemleri tutar, öğrenci notu içeriği yazmaz", async () => {
  const rows = await su("select action, meta::text m from public.audit_log");
  const actions = new Set(rows.map((r) => r.action));
  for (const a of ["veli_dogrulandi_davet_olusturuldu", "veli_baglantisi_aktif", "koc_atandi", "siparis_olusturuldu", "odeme_dogrulandi_hak_tanimlandi", "seans_planlandi", "seans_tamamlandi", "not_paylasildi", "veli_baglantisi_kaldirildi", "gorev_eklendi"]) {
    assert.ok(actions.has(a), `denetim kaydında ${a} var`);
  }
  assert.ok(!rows.some((r) => /özet|geri bildirim|taslak/i.test(r.m)), "not metinleri denetim kaydına yazılmaz");
  assert.equal((await as(W.g1.id, "select * from public.audit_log")).length, 0, "veli denetim kaydını göremez");
});

test("08 İki adımlı doğrulaması olmayan koç ve yönetici oturumu yetki kullanamaz", async () => {
  const adm = await user("yonetici"), koc = await user("koc"), ogr = await user("ogrenci"), veli = await user("veli");
  await as(adm.id, "select public.admin_assign_coach($1, $2)", [koc.id, ogr.id]);
  await linkGuardian(adm, ogr, veli);
  // Parolayla girmiş ama ikinci adımı yapmamış yönetici
  assert.match(await err(asAal1(adm.id, "select public.admin_create_guardian_invite($1, 'x@ornek.test')", [ogr.id])), /yetki_yok/);
  assert.match(await err(asAal1(adm.id, "select public.admin_grant_role($1, 'admin')", [veli.id])), /yetki_yok/);
  assert.equal((await asAal1(adm.id, "select count(*)::int n from public.audit_log"))[0].n, 0);
  assert.equal((await asAal1(adm.id, "select count(*)::int n from public.profiles where id <> $1", [adm.id]))[0].n, 0);
  // Aynı durumdaki koç
  assert.equal((await asAal1(koc.id, "select count(*)::int n from public.profiles where id = $1", [ogr.id]))[0].n, 0);
  assert.match(await err(asAal1(koc.id, "select public.schedule_session($1, now() + interval '3 days', 50, 'ogrenci', null)", [ogr.id])), /yetki_yok|hak_yok/);
  // İkinci adım tamamlanınca çalışır
  assert.equal((await as(koc.id, "select count(*)::int n from public.profiles where id = $1", [ogr.id]))[0].n, 1);
  // Veli ve öğrenci için iki adımlı doğrulama zorunlu değildir
  assert.equal((await asAal1(veli.id, "select count(*)::int n from public.profiles where id = $1", [ogr.id]))[0].n, 1);
});

test("Ödeme ortamı canlıdayken test paketi için sipariş açılamaz", async () => {
  const adm = await user("yonetici"), ogr = await user("ogrenci", { birth: "2012-01-01" }), veli = await user("veli");
  await linkGuardian(adm, ogr, veli);
  await su("update public.app_config set payment_env = 'live'");
  try {
    assert.match(await err(as(veli.id, "select public.create_order($1, $2)", [W.version, ogr.id])), /paket_bulunamadi/);
  } finally {
    await su("update public.app_config set payment_env = 'simulation'");
  }
  assert.ok((await as(veli.id, "select public.create_order($1, $2) as o", [W.version, ogr.id]))[0].o, "simülasyonda test paketi satın alınabilir");
});

test("Doğum tarihini yalnızca yönetici girer; reşit olunca veli erişimi öğrencinin iznine bağlanır", async () => {
  const adm = await user("yonetici"), ogr = await user("ogrenci"), veli = await user("veli"), koc = await user("koc");
  await linkGuardian(adm, ogr, veli);
  const seen = async () => (await as(veli.id, "select count(*)::int n from public.profiles where id = $1", [ogr.id]))[0].n;
  assert.equal(await seen(), 1, "doğum tarihi yokken reşit sayılmaz, veli görür");
  assert.ok(await err(as(ogr.id, "update public.profiles set birth_date = '1990-01-01' where id = $1", [ogr.id])), "öğrenci kendi doğum tarihini değiştiremez");
  assert.match(await err(as(koc.id, "select public.admin_set_birth_date($1, '1990-01-01')", [ogr.id])), /yetki_yok/);
  assert.match(await err(asAal1(adm.id, "select public.admin_set_birth_date($1, '1990-01-01')", [ogr.id])), /yetki_yok/);
  await as(adm.id, "select public.admin_set_birth_date($1, '2000-01-01')", [ogr.id]);
  assert.equal(await seen(), 0, "reşit olunca izinsiz veli göremez");
  const [{ id: link }] = await su("select id from public.guardian_links where student_id = $1 and status = 'active'", [ogr.id]);
  await as(ogr.id, "select public.student_set_guardian_consent($1, true)", [link]);
  assert.equal(await seen(), 1, "izin verince görür");
});

test("Davet denemesi saatte 10 ile sınırlı; geçerli davet de sınırdan sonra reddedilir", async () => {
  const adm = await user("yonetici"), ogr = await user("ogrenci"), veli = await user("veli");
  for (let i = 0; i < 10; i++) assert.equal((await as(veli.id, "select public.accept_guardian_invite($1) as l", [`yanlis-${i}`]))[0].l, null);
  const [{ t }] = await as(adm.id, "select public.admin_create_guardian_invite($1, $2) as t", [ogr.id, veli.email]);
  assert.match(await err(as(veli.id, "select public.accept_guardian_invite($1)", [t])), /cok_fazla_deneme/);
  assert.match(await err(as(veli.id, "select count(*) from public.invite_attempts")), /permission denied/, "deneme kayıtları kullanıcıya kapalı");
});

test("06 ek: Tutarı tutmayan ödemenin numarası incelemeye saklanır, hak açılmaz", async () => {
  const adm = await user("yonetici"), ogr = await user("ogrenci", { birth: "2012-01-01" }), veli = await user("veli");
  await linkGuardian(adm, ogr, veli);
  const [{ o }] = await as(veli.id, "select public.create_order($1, $2) as o", [W.version, ogr.id]);
  assert.equal(await pay(o, { amount: 99999, paymentId: "SIM-INCELE-1" }), "tutar_uyusmuyor");
  const [row] = await su("select status, failure_code, review_payment_id from public.orders where id = $1", [o]);
  assert.deepEqual(row, { status: "bekliyor", failure_code: "tutar_uyusmuyor", review_payment_id: "SIM-INCELE-1" });
  assert.equal((await su("select count(*)::int n from public.entitlements where order_id = $1", [o]))[0].n, 0);
});

test("İade talebi: yalnızca alan kişi açar; yönetici onaylayınca kalan haklar kapanır, para hareketi başlatılmaz", async () => {
  const adm = await user("yonetici"), koc = await user("koc"), ogr = await user("ogrenci", { birth: "2012-01-01" });
  const veli = await user("veli"), yabanci = await user("veli");
  await linkGuardian(adm, ogr, veli);
  await as(adm.id, "select public.admin_assign_coach($1, $2)", [koc.id, ogr.id]);
  const [{ o }] = await as(veli.id, "select public.create_order($1, $2) as o", [W.version, ogr.id]);
  await as(veli.id, "select public.accept_legal($1, array['on-bilgilendirme','mesafeli-satis'])", [o]);
  assert.equal((await as(veli.id, "select count(*)::int n from public.legal_acceptances where order_id = $1", [o]))[0].n, 2, "sözleşme sürümleri kaydedildi");
  assert.match(await err(as(yabanci.id, "select public.accept_legal($1, array['kvkk'])", [o])), /yetki_yok/);
  assert.match(await err(as(veli.id, "select public.request_refund($1, 'ödenmedi')", [o])), /yetki_yok/, "ödenmemiş siparişe iade talebi açılmaz");
  assert.equal(await pay(o), "odendi");
  const [{ s }] = await as(koc.id, "select public.schedule_session($1, $2, 50, 'ogrenci', null) as s", [ogr.id, later(72)]);
  assert.match(await err(as(yabanci.id, "select public.request_refund($1, 'x')", [o])), /yetki_yok/);
  const [{ r }] = await as(veli.id, "select public.request_refund($1, 'Programımız değişti') as r", [o]);
  assert.match(await err(as(veli.id, "select public.request_refund($1, 'tekrar')", [o])), /talep_zaten_var/);
  assert.equal((await as(yabanci.id, "select count(*)::int n from public.refund_requests"))[0].n, 0);
  assert.match(await err(as(veli.id, "select public.admin_resolve_refund($1, true, null)", [r])), /yetki_yok/);
  assert.match(await err(as(adm.id, "select public.admin_resolve_refund($1, true, null)", [r])), /planli_seans_var/);
  await as(koc.id, "select public.cancel_session($1)", [s]);
  assert.equal((await as(adm.id, "select public.admin_resolve_refund($1, true, 'iyzico panelinden iade edildi') as n", [r]))[0].n, 4);
  const [{ rem }] = await as(veli.id, "select coalesce(sum(remaining),0)::int rem from public.credit_summary($1)", [ogr.id]);
  assert.equal(rem, 0, "iade sonrası hak kalmaz");
  assert.match(await err(as(koc.id, "select public.schedule_session($1, $2, 50, 'ogrenci', null)", [ogr.id, later(96)])), /hak_yok/);
});

test("Kişisel veri talebi: kişi yalnızca kendi adına açar ve görür; yönetici kapatır", async () => {
  const adm = await user("yonetici"), a = await user("veli"), b = await user("veli");
  await as(a.id, "insert into public.data_requests (user_id, kind, note) values ($1, 'erisim', 'verilerimi istiyorum')", [a.id]);
  assert.ok(await err(as(a.id, "insert into public.data_requests (user_id, kind) values ($1, 'silme')", [b.id])), "başkası adına talep açılamaz");
  assert.ok(await err(as(a.id, "insert into public.data_requests (user_id, kind, status) values ($1, 'silme', 'kapandi')", [a.id])));
  assert.equal((await as(b.id, "select count(*)::int n from public.data_requests"))[0].n, 0);
  const [{ id }] = await as(adm.id, "select id from public.data_requests where user_id = $1", [a.id]);
  assert.match(await err(as(a.id, "select public.admin_close_data_request($1)", [id])), /yetki_yok/);
  await as(adm.id, "select public.admin_close_data_request($1)", [id]);
  assert.equal((await as(a.id, "select status from public.data_requests"))[0].status, "kapandi");
});

test("Güvenlik düzeltmeleri: başarısızdan sonra gelen doğrulanmış ödeme kaybolmaz", async () => {
  const adm = await user("yonetici"), ogr = await user("ogrenci", { birth: "2012-01-01" }), veli = await user("veli");
  await linkGuardian(adm, ogr, veli);
  const [{ o }] = await as(veli.id, "select public.create_order($1, $2) as o", [W.version, ogr.id]);
  assert.equal(await pay(o, { success: false }), "basarisiz");
  assert.equal(await pay(o, { success: false }), "basarisiz", "ikinci başarısız bildirim durumu değiştirmez");
  assert.equal(await pay(o, { paymentId: "SIM-GEC-1" }), "odendi", "sonradan doğrulanan ödeme kabul edilir");
  assert.equal(await pay(o, { paymentId: "SIM-GEC-1" }), "zaten_odendi");
  assert.equal((await su("select count(*)::int n from public.entitlements where order_id = $1", [o]))[0].n, 1);
});

test("Güvenlik düzeltmeleri: seans başlamadan tamamlanamaz; koç kaynaklı geç iptal hakkı yakmaz", async () => {
  const adm = await user("yonetici"), koc = await user("koc"), ogr = await user("ogrenci", { birth: "2012-01-01" }), veli = await user("veli");
  await linkGuardian(adm, ogr, veli);
  await as(adm.id, "select public.admin_assign_coach($1, $2)", [koc.id, ogr.id]);
  const [{ o }] = await as(veli.id, "select public.create_order($1, $2) as o", [W.version, ogr.id]);
  await pay(o);
  const rem = async () => (await as(veli.id, "select coalesce(sum(remaining),0)::int r from public.credit_summary($1)", [ogr.id]))[0].r;
  const [{ s }] = await as(koc.id, "select public.schedule_session($1, $2, 50, 'ogrenci', null) as s", [ogr.id, later(2)]);
  assert.match(await err(as(koc.id, "select public.complete_session($1, true)", [s])), /seans_baslamadi/);
  assert.equal(await rem(), 3);
  assert.equal((await as(koc.id, "select public.cancel_session($1, true) as r", [s]))[0].r, "hak_iade_edildi", "koç kaynaklı geç iptal");
  assert.equal(await rem(), 4);
});

test("Güvenlik düzeltmeleri: reşit olmadan verilen izin 18 yaşından sonra geçmez; doğum tarihi koç ve veliye kapalı", async () => {
  const adm = await user("yonetici"), koc = await user("koc"), ogr = await user("ogrenci", { birth: "2012-01-01" }), veli = await user("veli");
  const link = await linkGuardian(adm, ogr, veli);
  await as(adm.id, "select public.admin_assign_coach($1, $2)", [koc.id, ogr.id]);
  assert.match(await err(as(ogr.id, "select public.student_set_guardian_consent($1, true)", [link])), /yetki_yok/, "reşit olmayan izin veremez");
  await su("update public.guardian_links set adult_consent_at = now() - interval '1 year' where id = $1", [link]);
  await su("update public.profiles set birth_date = current_date - interval '18 years' - interval '30 days' where id = $1", [ogr.id]);
  assert.equal((await as(veli.id, "select count(*)::int n from public.profiles where id = $1", [ogr.id]))[0].n, 0, "eski izin geçersiz");
  await as(ogr.id, "select public.student_set_guardian_consent($1, true)", [link]);
  assert.equal((await as(veli.id, "select count(*)::int n from public.profiles where id = $1", [ogr.id]))[0].n, 1);
  for (const who of [koc, veli]) assert.match(await err(as(who.id, "select birth_date from public.profiles where id = $1", [ogr.id])), /permission denied/);
  assert.match(await err(as(koc.id, "select * from public.admin_birth_dates()")), /yetki_yok/);
  assert.ok((await as(adm.id, "select * from public.admin_birth_dates()")).length > 0);
});

test("Güvenlik düzeltmeleri: eski koç notları ve görüşmeler iki adımlı doğrulama ve doğrulanmış bağ ister", async () => {
  const old = await user("veli"), ogr = await user("ogrenci"), eskiVeli = await user("veli");
  await su("update public.profiles set role = 'yonetim' where id = $1", [old.id]);
  await su("update public.profiles set parent_id = $1 where id = $2", [eskiVeli.id, ogr.id]);
  await su("insert into public.koc_notlari (student_id, audience, body) values ($1, 'veli', 'Kurgusal not')", [ogr.id]);
  await su("insert into public.gorusmeler (student_id, kind) values ($1, 'ogrenci')", [ogr.id]);
  assert.equal((await asAal1(old.id, "select count(*)::int n from public.koc_notlari"))[0].n, 0, "MFA'sız eski yönetim notları göremez");
  assert.ok(await err(asAal1(old.id, "insert into public.koc_notlari (student_id, audience, body) values ($1, 'veli', 'x')", [ogr.id])));
  assert.ok((await as(old.id, "select count(*)::int n from public.koc_notlari"))[0].n >= 1, "MFA ile görür");
  assert.equal((await as(eskiVeli.id, "select count(*)::int n from public.koc_notlari"))[0].n, 0, "eski parent_id bağı yetki vermez");
  assert.equal((await as(eskiVeli.id, "select count(*)::int n from public.gorusmeler"))[0].n, 0);
});

test("Satış anahtarı kapalıyken sipariş açılmaz; yalnızca MFA'lı yönetici açıp kapatır", async () => {
  const adm = await user("yonetici"), ogr = await user("ogrenci", { birth: "2012-01-01" }), veli = await user("veli"), koc = await user("koc");
  await linkGuardian(adm, ogr, veli);
  assert.match(await err(as(koc.id, "select public.admin_set_sales(false)")), /yetki_yok/);
  assert.match(await err(asAal1(adm.id, "select public.admin_set_sales(false)")), /yetki_yok/);
  await as(adm.id, "select public.admin_set_sales(false)");
  try {
    assert.match(await err(as(veli.id, "select public.create_order($1, $2)", [W.version, ogr.id])), /satis_kapali/);
  } finally { await as(adm.id, "select public.admin_set_sales(true)"); }
  assert.ok((await as(veli.id, "select public.create_order($1, $2) as o", [W.version, ogr.id]))[0].o);
});

test("Paylaşılmış not geri çekilince alıcı göremez; başka koç geri çekemez", async () => {
  const adm = await user("yonetici"), koc = await user("koc"), koc2 = await user("koc"), ogr = await user("ogrenci"), veli = await user("veli");
  await linkGuardian(adm, ogr, veli);
  await as(adm.id, "select public.admin_assign_coach($1, $2)", [koc.id, ogr.id]);
  const [{ id }] = await as(koc.id, "insert into public.notes (student_id, coach_id, audience, body) values ($1, $2, 'veli', 'Kurgusal özet') returning id", [ogr.id, koc.id]);
  assert.match(await err(as(koc.id, "select public.retract_note($1)", [id])), /paylasilmamis/);
  await as(koc.id, "select public.share_note($1)", [id]);
  assert.equal((await as(veli.id, "select count(*)::int n from public.notes"))[0].n, 1);
  assert.match(await err(as(koc2.id, "select public.retract_note($1)", [id])), /yetki_yok/);
  assert.match(await err(as(veli.id, "select public.retract_note($1)", [id])), /yetki_yok/);
  await as(koc.id, "select public.retract_note($1)", [id]);
  assert.equal((await as(veli.id, "select count(*)::int n from public.notes"))[0].n, 0, "geri çekilen not görünmez");
});

test("Yeni tablolarda varsayılan yetkiler kapalı; iade talebinde yönetici notu talep sahibine görünmez", async () => {
  const adm = await user("yonetici"), ogr = await user("ogrenci", { birth: "2012-01-01" }), veli = await user("veli");
  await linkGuardian(adm, ogr, veli);
  for (const t of ["invite_attempts", "payment_attempts"]) {
    assert.match(await err(as(veli.id, `select * from public.${t}`)), /permission denied/, t);
    assert.match(await err(anon(`select * from public.${t}`)), /permission denied/, t);
  }
  assert.ok(await err(as(veli.id, "insert into public.legal_acceptances (user_id, doc_key, doc_version) values ($1, 'kvkk', 'sahte')", [veli.id])), "onay kaydı elle yazılamaz");
  assert.ok(await err(as(veli.id, "insert into public.data_requests (id, user_id, kind, created_at) values (gen_random_uuid(), $1, 'erisim', '2000-01-01')", [veli.id])), "id/created_at yazılamaz");
  const [{ o }] = await as(veli.id, "select public.create_order($1, $2) as o", [W.version, ogr.id]);
  await pay(o);
  const [{ r }] = await as(veli.id, "select public.request_refund($1, 'neden') as r", [o]);
  await as(adm.id, "select public.admin_resolve_refund($1, false, 'iç not')", [r]);
  assert.match(await err(as(veli.id, "select admin_note from public.refund_requests")), /permission denied/);
  assert.equal((await as(veli.id, "select status from public.refund_requests where id = $1", [r]))[0].status, "reddedildi");
  assert.equal((await as(adm.id, "select admin_note from public.admin_refund_notes() where id = $1", [r]))[0].admin_note, "iç not");
});
