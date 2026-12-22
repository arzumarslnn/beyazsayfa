// Senaryo 09 (giriş gerektirmeyen kısım): herkese açık sayfalar, konsol/CSP hataları, klavye erişimi.
// Çalıştırma (derlenmiş uygulama BASE_URL'de açık olmalı):
//   BASE_URL=http://localhost:3200 npx playwright test tests/e2e/public.spec.ts --reporter=list
// Notlar:
// - Supabase adresi sahte (https://example.supabase.co). Tarayıcıdan Supabase'e giden tüm istekler
//   burada kesilir (route.abort); hiçbir dış sisteme form verisi gönderilmez. Bu yüzden veri çeken
//   bölümler boş olabilir ve kesilen istekler konsolda "Failed to load resource" olarak görünebilir;
//   bunlar ayrı sınıflandırılır.
// - Çıktılar: test-artifacts/screens/*.png, test-artifacts/focus/*.png, test-artifacts/e2e-*.json
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3200";
const OUT = join(process.cwd(), "test-artifacts");
mkdirSync(join(OUT, "screens"), { recursive: true });
mkdirSync(join(OUT, "focus"), { recursive: true });

test.use({ channel: "chrome", baseURL: BASE, locale: "tr-TR" });

const PAGES = ["/", "/paketler", "/ogrenci-koclugu", "/davranis-egitimi", "/hakkimizda", "/giris", "/kayit", "/yasal/on-bilgilendirme"];
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
const slug = (p: string) => (p === "/" ? "anasayfa" : p.slice(1).replace(/\//g, "_"));

type Logged = { kind: string; text: string; url?: string };

/** Konsol hatalarını, sayfa hatalarını, CSP ihlallerini ve kesilen Supabase isteklerini toplar. */
async function instrument(page: Page) {
  const log: Logged[] = [];
  const blocked: string[] = [];
  await page.route(/https:\/\/[^/]*supabase\.co\//, (r) => { blocked.push(`${r.request().method()} ${r.request().url()}`); return r.abort("blockedbyclient"); });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      // @ts-ignore
      (window.__csp ||= []).push({ directive: e.violatedDirective, blocked: e.blockedURI, source: e.sourceFile, line: e.lineNumber, sample: e.sample });
    });
  });
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") log.push({ kind: `console.${m.type()}`, text: m.text(), url: m.location()?.url }); });
  page.on("pageerror", (e) => log.push({ kind: "pageerror", text: String(e) }));
  page.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) log.push({ kind: `http.${r.status()}`, text: r.url() }); });
  page.on("requestfailed", (r) => { if (!/supabase\.co/.test(r.url())) log.push({ kind: "requestfailed", text: `${r.url()} ${r.failure()?.errorText}` }); });
  return { log, blocked, csp: async () => page.evaluate(() => (window as any).__csp || []) };
}

const results: any[] = [];

for (const vp of VIEWPORTS) {
  test.describe(`${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp });
    for (const path of PAGES) {
      test(`sayfa ${path}`, async ({ page }) => {
        const ins = await instrument(page);
        const res = await page.goto(path, { waitUntil: "load", timeout: 60_000 });
        await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
        await page.waitForTimeout(800);
        const file = `screens/${slug(path)}-${vp.width}x${vp.height}.png`;
        await page.screenshot({ path: join(OUT, file), fullPage: true });
        const csp = await ins.csp();
        const hScroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const cspHeader = res?.headers()["content-security-policy"] ?? null;
        const r = { path, viewport: `${vp.width}x${vp.height}`, status: res?.status(), screenshot: file, title: await page.title(),
          horizontalOverflowPx: hScroll, cspHeaderPresent: !!cspHeader, cspViolations: csp,
          consoleAndErrors: ins.log, blockedSupabaseRequests: ins.blocked };
        results.push(r);
        writeFileSync(join(OUT, `e2e-sayfa-${slug(path)}-${vp.width}x${vp.height}.json`), JSON.stringify(r, null, 2));
        expect(res?.status(), "HTTP durumu").toBe(200);
        expect.soft(cspHeader, "CSP başlığı").toBeTruthy();
        expect.soft(csp, "CSP ihlali olmamalı").toEqual([]);
        expect.soft(ins.log.filter((l) => l.kind === "pageerror"), "yakalanmamış JS hatası olmamalı").toEqual([]);
        expect.soft(hScroll, "yatay taşma olmamalı").toBeLessThanOrEqual(0);
      });
    }
  });
}

const STYLE_OF = (e: Element | null) => {
  if (!e) return null;
  const s = getComputedStyle(e);
  return { outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, boxShadow: s.boxShadow, border: s.borderColor, bg: s.backgroundColor };
};

/** Odaksız hâldeki stiller (karşılaştırma tabanı). CSS geçişleri (transition) bitince ölçülür. */
async function baseline(page: Page, selector: string) {
  return page.evaluate(([sel, fn]) => {
    const pick = new Function(`return (${fn})`)();
    const el = document.querySelector(sel);
    return { self: pick(el), label: pick(el?.closest("label") ?? null) };
  }, [selector, STYLE_OF.toString()] as const);
}

/** Odaktaki öğenin tanımı ve görünür odak göstergesi olup olmadığı (geçiş bitince ölçülür). */
async function focusInfo(page: Page, base?: any) {
  await page.waitForTimeout(350); // .input sınıfındaki 150 ms'lik transition bitsin
  return page.evaluate(([fn, base]) => {
    const pick = new Function(`return (${fn})`)();
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const label = el.closest("label") as HTMLElement | null;
    const rect = el.getBoundingClientRect();
    const focused = { self: pick(el), label: pick(label) };
    const s = getComputedStyle(el);
    const outlineVisible = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 && !/rgba\(.*,\s*0\)$/.test(s.outlineColor);
    const changed = base ? JSON.stringify(focused.self) !== JSON.stringify(base.self) : null;
    const labelChanged = base ? JSON.stringify(focused.label) !== JSON.stringify(base.label) : null;
    const tiny = rect.width < 4 || rect.height < 4; // sr-only gibi görünmez öğe
    return {
      tag: el.tagName.toLowerCase(), type: (el as HTMLInputElement).type || null, name: (el as HTMLInputElement).name || null,
      text: (el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 60), id: el.id || null,
      rect: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
      outlineVisible, styleChangedOnFocus: changed, tiny, labelChangedOnFocus: labelChanged,
      // Görünür gösterge: öğe görünür boyuttaysa görünür outline ya da odakta değişen stil; görünmez (sr-only) öğede etiket değişmeli.
      visibleIndicator: tiny ? !!labelChanged : (outlineVisible || !!changed),
      focused, blurred: base ?? null,
    };
  }, [STYLE_OF.toString(), base] as const);
}

type Target = { key: string; selector: string };

async function keyboardWalk(page: Page, path: string, targets: Target[]) {
  const ins = await instrument(page);
  await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  // Sayfanın en başından başla
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0); });
  await page.locator("body").focus().catch(() => {});
  const bases: Record<string, any> = {};
  for (const t of targets) bases[t.key] = await baseline(page, t.selector);
  const order: any[] = [];
  const reached: Record<string, any> = {};
  for (let i = 0; i < 80 && Object.keys(reached).length < targets.length; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => { const a = document.activeElement as HTMLInputElement; return a && a !== document.body ? { tag: a.tagName.toLowerCase(), type: a.type || null, name: a.name || null, text: (a.innerText || "").trim().slice(0, 60) } : null; });
    order.push(info && { step: i + 1, ...info });
    for (const t of targets) {
      if (reached[t.key]) continue;
      const isIt = await page.evaluate((sel) => document.activeElement === document.querySelector(sel), t.selector);
      if (isIt) {
        const fi = await focusInfo(page, bases[t.key]);
        const shot = `focus/${slug(path)}-${String(i + 1).padStart(2, "0")}-${t.key}.png`;
        const box = await page.locator(t.selector).evaluate((e) => {
          const r = (e.closest("label") ?? e).getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        });
        await page.screenshot({ path: join(OUT, shot), clip: { x: Math.max(0, box.x - 24), y: Math.max(0, box.y - 24), width: Math.min(box.width + 48, 1400), height: box.height + 48 } });
        reached[t.key] = { step: i + 1, screenshot: shot, ...fi };
      }
    }
  }
  return { ins, order, reached };
}

test.describe("klavye erişimi 1440x900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("/giris: Tab ile e-posta, şifre ve gönder düğmesine ulaşılır; Shift+Tab geri döner; Enter gönderir", async ({ page }) => {
    const targets = [
      { key: "email", selector: "form input[name=email]" },
      { key: "password", selector: "form input[name=password]" },
      { key: "submit", selector: "form button:not([type=button])" },
    ];
    const { ins, order, reached } = await keyboardWalk(page, "/giris", targets);
    // Shift+Tab: gönder düğmesinden şifreye geri
    await page.locator("form button:not([type=button])").focus();
    await page.keyboard.press("Shift+Tab");
    const backToPassword = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name);
    // Enter: alanlar doldurulup şifre alanında Enter -> form gönderilir (Supabase isteği kesilir)
    await page.locator("form input[name=email]").focus();
    await page.keyboard.type("kurgusal-veli@ornek.test");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Kurgusal-Sifre-123");
    const before = ins.blocked.length;
    await page.keyboard.press("Enter");
    await page.locator("form [role=alert]").waitFor({ timeout: 15_000 }).catch(() => {});
    const alert = await page.locator("form [role=alert]").textContent().catch(() => null);
    await page.screenshot({ path: join(OUT, "focus/giris-enter-sonrasi.png"), fullPage: false });
    const submitRequests = ins.blocked.slice(before);
    const r = { page: "/giris", tabOrder: order, reached, shiftTabFromSubmit: backToPassword, enterSubmitRequests: submitRequests, alertAfterEnter: alert, cspViolations: await ins.csp(), consoleAndErrors: ins.log };
    writeFileSync(join(OUT, "e2e-klavye-giris.json"), JSON.stringify(r, null, 2));
    for (const t of targets) expect(reached[t.key], `${t.key} klavyeyle ulaşılabilir`).toBeTruthy();
    for (const t of targets) expect.soft(reached[t.key]?.visibleIndicator, `${t.key} görünür odak göstergesi`).toBe(true);
    expect(backToPassword).toBe("password");
    expect(submitRequests.some((u) => /auth\/v1\/token/.test(u)), "Enter giriş isteğini tetikler").toBe(true);
  });

  test("/kayit: Tab ile tüm alanlara, onay kutusuna ve gönder düğmesine ulaşılır; Enter gönderir", async ({ page }) => {
    const targets = [
      { key: "role-radio", selector: "input[name=role]:checked" },
      { key: "full_name", selector: "form input[name=full_name]" },
      { key: "email", selector: "form input[name=email]" },
      { key: "password", selector: "form input[name=password]" },
      { key: "phone", selector: "form input[name=phone]" },
      { key: "kvkk", selector: "input[name=kvkk]" },
      { key: "submit", selector: "form button:not([type=button])" },
    ];
    const { ins, order, reached } = await keyboardWalk(page, "/kayit", targets);
    // Ok tuşuyla "Öğrenciyim" seçilince "Sınıfın" alanı çıkar; ona da Tab ile ulaşılmalı.
    await page.locator("input[name=role]:checked").focus();
    await page.keyboard.press("ArrowRight");
    const roleAfterArrow = await page.evaluate(() => (document.querySelector("input[name=role]:checked") as HTMLInputElement)?.value);
    const roleFocus = await focusInfo(page);
    await page.screenshot({ path: join(OUT, "focus/kayit-rol-ok-tusu.png"), clip: { x: 700, y: 0, width: 740, height: 400 } });
    let gradeReached = false;
    for (let i = 0; i < 12 && !gradeReached; i++) {
      await page.keyboard.press("Tab");
      gradeReached = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name === "grade");
    }
    // Shift+Tab: gönder düğmesinden geri -> önceki odaklanabilir öğe
    await page.locator("form button:not([type=button])").focus();
    await page.keyboard.press("Shift+Tab");
    const backFromSubmit = await page.evaluate(() => { const a = document.activeElement as HTMLInputElement; return a?.name || a?.tagName; });
    // Enter ile gönderim: alanları klavyeyle doldur, KVKK'yı Space ile işaretle, düğmede Enter
    await page.locator("form input[name=full_name]").focus(); await page.keyboard.type("Kurgusal Öğrenci");
    await page.keyboard.press("Tab"); await page.keyboard.type("kurgusal-ogrenci@ornek.test");
    await page.keyboard.press("Tab"); await page.keyboard.type("Kurgusal-Sifre-123");
    await page.locator("input[name=kvkk]").focus(); await page.keyboard.press("Space");
    await page.locator("form button:not([type=button])").focus();
    const before = ins.blocked.length;
    await page.keyboard.press("Enter");
    await page.locator("form [role=alert]").waitFor({ timeout: 15_000 }).catch(() => {});
    const alert = await page.locator("form [role=alert]").textContent().catch(() => null);
    await page.screenshot({ path: join(OUT, "focus/kayit-enter-sonrasi.png") });
    const submitRequests = ins.blocked.slice(before);
    const r = { page: "/kayit", tabOrder: order, reached, roleAfterArrow, roleFocus, gradeReached, shiftTabFromSubmit: backFromSubmit,
      enterSubmitRequests: submitRequests, alertAfterEnter: alert, cspViolations: await ins.csp(), consoleAndErrors: ins.log };
    writeFileSync(join(OUT, "e2e-klavye-kayit.json"), JSON.stringify(r, null, 2));
    for (const t of targets) expect(reached[t.key], `${t.key} klavyeyle ulaşılabilir`).toBeTruthy();
    expect(roleAfterArrow).toBe("ogrenci");
    expect(gradeReached, "öğrenci seçilince Sınıf alanına ulaşılır").toBe(true);
    expect(submitRequests.some((u) => /auth\/v1\/signup/.test(u)), "Enter kayıt isteğini tetikler").toBe(true);
    for (const t of targets) expect.soft(reached[t.key]?.visibleIndicator, `${t.key} görünür odak göstergesi`).toBe(true);
  });
});
