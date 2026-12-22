// Yerel test veritabanı yardımcıları. Tüm kayıtlar kurgusaldır.
import pg from "pg";
import crypto from "node:crypto";

const conn = () => new pg.Client({ host: process.env.PGHOST || "/tmp", port: Number(process.env.PGPORT || 54329), user: "postgres", database: "postgres" });

async function run(setup, sql, params) {
  const c = conn();
  await c.connect();
  try {
    await c.query("begin");
    for (const s of setup) await c.query(s[0], s[1]);
    const r = await c.query(sql, params);
    await c.query("commit");
    return r.rows;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    await c.end();
  }
}

/** Süper kullanıcı (yalnızca test verisi hazırlamak için). */
export const su = (sql, params) => run([], sql, params);
/** Giriş yapmış bir kullanıcı gibi (RLS etkin). */
const session = (uid, aal) => [["set local role authenticated"],
  ["select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)", [uid, JSON.stringify({ sub: uid, role: "authenticated", aal })]]];
/** Giriş yapmış ve iki adımlı doğrulamayı tamamlamış kullanıcı gibi (RLS etkin). */
export const as = (uid, sql, params) => run(session(uid, "aal2"), sql, params);
/** Yalnızca parolayla giriş yapmış (iki adımlı doğrulama yapılmamış) kullanıcı gibi. */
export const asAal1 = (uid, sql, params) => run(session(uid, "aal1"), sql, params);
/** Ziyaretçi (giriş yapmamış). */
export const anon = (sql, params) => run([["set local role anon"]], sql, params);
/** Sunucu anahtarı (ödeme onayı gibi işler). */
export const service = (sql, params) => run([["set local role service_role"]], sql, params);

/** Hata mesajını yakalar; hata yoksa null döner. */
export async function err(p) {
  try { await p; return null; } catch (e) { return e.message; }
}

const tag = () => crypto.randomBytes(4).toString("hex");

/** Kurgusal kullanıcı oluşturur (kayıt formundaki gibi). */
export async function user(role, { confirmed = true, birth, name } = {}) {
  const email = `${role}-${tag()}@ornek.test`;
  const [u] = await su(
    "insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ($1, $2, $3) returning id",
    [email, confirmed ? new Date() : null, { role: role === "koc" || role === "yonetici" ? "veli" : role, full_name: name || `Kurgusal ${role}` }]
  );
  if (birth) await su("update public.profiles set birth_date = $1 where id = $2", [birth, u.id]);
  if (role === "koc") await su("insert into public.user_roles (user_id, role) values ($1, 'coach')", [u.id]);
  if (role === "yonetici") await su("insert into public.user_roles (user_id, role) values ($1, 'admin')", [u.id]);
  return { id: u.id, email };
}

/** Yönetici veliyi doğrular, veli daveti kabul eder. Bağlantı kimliğini döndürür. */
export async function linkGuardian(admin, student, guardian) {
  const [{ t }] = await as(admin.id, "select public.admin_create_guardian_invite($1, $2) as t", [student.id, guardian.email]);
  const [{ l }] = await as(guardian.id, "select public.accept_guardian_invite($1) as l", [t]);
  return l;
}

/** Kurgusal "4 seanslık deneme paketi" (test içindir; gerçek paketler değişmez). */
export async function trialPackage(admin) {
  const [{ v }] = await as(admin.id,
    "select public.admin_publish_package_version($1, 'Deneme paketi (test)', 'test', 100000, 4, 35, 'Test', 'Test koşulları') as v",
    [`test-${tag()}`]);
  return v;
}

/** Ödeme sağlayıcısının onayını taklit eder (yalnızca simülasyon ortamı). */
export async function pay(orderId, { amount = 100000, success = true, env = "simulation", provider = "simulasyon", paymentId } = {}) {
  const [{ r }] = await service("select public.confirm_payment($1, $2, $3, $4, 'TRY', $5, $6) as r",
    [orderId, provider, paymentId ?? `SIM-${tag()}`, amount, env, success]);
  return r;
}

export const later = (hours) => new Date(Date.now() + hours * 3600e3).toISOString();
