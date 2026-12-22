// Ödeme tutarı ve yönlendirme yardımcılarının birim testleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { safePath } from "../../lib/safe-path.ts";

// lib/payments.ts "server-only" içe aktardığı için toKurus buraya aynen kopyalanmaz; dosyadan okunup sınanır.
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../../lib/payments.ts", import.meta.url), "utf8");
const body = src.slice(src.indexOf("export function toKurus"), src.indexOf("/** confirm_payment"));
const toKurus = new Function(`${body.replace("export function", "function").replace(/: unknown/g, "").replace(/: number \| null/g, "")}; return toKurus;`)();

test("toKurus iyzico tutarlarını kuruşa doğru çevirir", () => {
  assert.equal(toKurus("1500.0"), 150000);
  assert.equal(toKurus("1000"), 100000);
  assert.equal(toKurus("0.1"), 10);
  assert.equal(toKurus("19.99"), 1999);
  assert.equal(toKurus(1500.5), 150050);
  assert.equal(toKurus("1500.009"), 150000, "fazla basamak yuvarlanmaz, kesilir; eşleşmezse hak açılmaz");
  for (const bad of ["", "abc", "-5", "1e3", "1,5", null, undefined, "15 00"]) assert.equal(toKurus(bad), null, String(bad));
});

test("safePath yalnızca site içi yollara izin verir", () => {
  assert.equal(safePath("/panel/ailem"), "/panel/ailem");
  assert.equal(safePath("/davet/abc?x=1"), "/davet/abc?x=1");
  for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "evil", "", null, "/\u0000x"]) assert.equal(safePath(bad as any), "/panel", String(bad));
});
