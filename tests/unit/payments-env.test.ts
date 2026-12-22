// Senaryo 10: üretimde (VERCEL_ENV=production) sahte ödeme yolu açılamaz.
// lib/payments.ts "server-only" içe aktardığı için doğrudan içe aktarılamaz (Node'da hata fırlatır).
// Bu yüzden kaynak dosyadan okunur, yalnızca bu satır çıkarılıp geçici bir .ts dosyasına yazılır
// ve içe aktarılır; sınanan kod depodaki kodun birebir aynısıdır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const src = readFileSync(new URL("../../lib/payments.ts", import.meta.url), "utf8");
assert.match(src, /^import "server-only";$/m, "lib/payments.ts beklenen server-only içe aktarmasını içermiyor");
const dir = mkdtempSync(join(tmpdir(), "payments-env-"));
const file = join(dir, "payments.ts");
writeFileSync(file, src.replace(/^import "server-only";$/m, ""));
const mod = await import(pathToFileURL(file).href);
rmSync(dir, { recursive: true, force: true });
const { paymentEnv, simulationAllowed } = mod as { paymentEnv: () => string; simulationAllowed: () => boolean };

const VERCEL = ["production", "preview", undefined] as const;
const PAYMENT = ["simulation", "sandbox", "live", undefined] as const;
const ALLOW = ["1", undefined] as const;
const KEYS = ["VERCEL_ENV", "PAYMENT_ENV", "ALLOW_PAYMENT_SIMULATION"] as const;

function withEnv<T>(vals: Record<(typeof KEYS)[number], string | undefined>, fn: () => T): T {
  const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  try {
    for (const k of KEYS) vals[k] === undefined ? delete process.env[k] : (process.env[k] = vals[k]);
    return fn();
  } finally {
    for (const k of KEYS) saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]);
  }
}

const show = (x: string | undefined) => x ?? "(yok)";

/** Beklenen sonuç tablosu (elle yazıldı; koddan türetilmez). Anahtar: VERCEL_ENV|PAYMENT_ENV|ALLOW */
const T = true, F = false;
const TABLE: Record<string, [string, boolean]> = {
  "production|simulation|1": ["live", F], "production|simulation|(yok)": ["live", F],
  "production|sandbox|1": ["sandbox", F], "production|sandbox|(yok)": ["sandbox", F],
  "production|live|1": ["live", F], "production|live|(yok)": ["live", F],
  "production|(yok)|1": ["live", F], "production|(yok)|(yok)": ["live", F],
  "preview|simulation|1": ["simulation", T], "preview|simulation|(yok)": ["simulation", F],
  "preview|sandbox|1": ["sandbox", F], "preview|sandbox|(yok)": ["sandbox", F],
  "preview|live|1": ["live", F], "preview|live|(yok)": ["live", F],
  "preview|(yok)|1": ["simulation", T], "preview|(yok)|(yok)": ["simulation", F],
  "(yok)|simulation|1": ["simulation", T], "(yok)|simulation|(yok)": ["simulation", F],
  "(yok)|sandbox|1": ["sandbox", F], "(yok)|sandbox|(yok)": ["sandbox", F],
  "(yok)|live|1": ["live", F], "(yok)|live|(yok)": ["live", F],
  "(yok)|(yok)|1": ["simulation", T], "(yok)|(yok)|(yok)": ["simulation", F],
};
function expected(v: string | undefined, p: string | undefined, a: string | undefined) {
  const row = TABLE[`${show(v)}|${show(p)}|${show(a)}`];
  assert.ok(row, "tabloda satır yok");
  return { env: row[0], allowed: row[1] };
}

test("beklenti tablosu 3 x 4 x 2 = 24 kombinasyonun tümünü kapsar", () => assert.equal(Object.keys(TABLE).length, 24));

for (const v of VERCEL) for (const p of PAYMENT) for (const a of ALLOW) {
  const name = `VERCEL_ENV=${show(v)} PAYMENT_ENV=${show(p)} ALLOW_PAYMENT_SIMULATION=${show(a)}`;
  test(name, () => {
    const got = withEnv({ VERCEL_ENV: v, PAYMENT_ENV: p, ALLOW_PAYMENT_SIMULATION: a }, () => ({ env: paymentEnv(), allowed: simulationAllowed() }));
    assert.deepEqual(got, expected(v, p, a));
    if (v === "production") {
      assert.equal(got.allowed, false, "üretimde simülasyon asla açılmamalı");
      assert.notEqual(got.env, "simulation", "üretimde ödeme ortamı simülasyon olmamalı");
    }
    if (a !== "1") assert.equal(got.allowed, false, "ALLOW_PAYMENT_SIMULATION=1 olmadan simülasyon kapalı olmalı");
  });
}

test("ALLOW_PAYMENT_SIMULATION yalnızca tam olarak '1' ise etkili", () => {
  for (const a of ["true", "yes", "01", " 1", "1 ", "0", ""]) {
    const r = withEnv({ VERCEL_ENV: undefined, PAYMENT_ENV: "simulation", ALLOW_PAYMENT_SIMULATION: a }, simulationAllowed);
    assert.equal(r, false, JSON.stringify(a));
  }
});

test("Bilinmeyen/yanlış yazılmış PAYMENT_ENV üretimde canlıya, değilse simülasyona düşer; simülasyon üretimde yine kapalı", () => {
  for (const p of ["LIVE", "Simulation", "test", ""]) {
    withEnv({ VERCEL_ENV: "production", PAYMENT_ENV: p, ALLOW_PAYMENT_SIMULATION: "1" }, () => {
      assert.equal(paymentEnv(), "live", p);
      assert.equal(simulationAllowed(), false, p);
    });
    withEnv({ VERCEL_ENV: "preview", PAYMENT_ENV: p, ALLOW_PAYMENT_SIMULATION: undefined }, () => {
      assert.equal(paymentEnv(), "simulation", p);
      assert.equal(simulationAllowed(), false, p);
    });
  }
});
