// Ödeme ortamı ve doğrulama yardımcıları (yalnızca sunucuda kullanılır).
import "server-only";

export type PaymentEnv = "simulation" | "sandbox" | "live";

/** Ortam: PAYMENT_ENV ayarı. Canlı yayında (Vercel production) simülasyon asla etkin olmaz. */
export function paymentEnv(): PaymentEnv {
  const v = process.env.PAYMENT_ENV;
  const env: PaymentEnv = v === "live" || v === "sandbox" ? v : "simulation";
  if (env === "simulation" && process.env.VERCEL_ENV === "production") return "live";
  return env;
}
export const simulationAllowed = () =>
  paymentEnv() === "simulation" && process.env.VERCEL_ENV !== "production" && process.env.ALLOW_PAYMENT_SIMULATION === "1";

/** iyzico adresinden ortam: canlı ve test adresi dışında bir değer (ya da boş) ödeme başlatmaz. */
export function iyzicoEnv(): "sandbox" | "live" | null {
  const u = (process.env.IYZICO_BASE_URL || "").replace(/\/+$/, "");
  if (u === "https://api.iyzipay.com") return "live";
  if (u === "https://sandbox-api.iyzipay.com") return "sandbox";
  return null;
}

/** iyzico ondalık tutarını kuruşa çevirir ("1500.0" -> 150000). Hatalı biçimde null döner. */
export function toKurus(v: unknown): number | null {
  const s = String(v ?? "").trim();
  if (!/^\d+(\.\d{1,8})?$/.test(s)) return null;
  const [i, f = ""] = s.split(".");
  return Number(i) * 100 + Number((f + "00").slice(0, 2));
}

/** confirm_payment sonucunu kullanıcıya gösterilecek kısa duruma çevirir. */
export function resultToQuery(r: string | null | undefined) {
  if (r === "odendi" || r === "zaten_odendi") return "tamam";
  if (r === "basarisiz") return "basarisiz";
  return "beklemede";
}
