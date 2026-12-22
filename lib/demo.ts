// Demo hesaplar: yalnızca ayrı bir TEST projesinde, DEMO_MODE=on iken açılır. Canlıda kapalıdır.
// Şifreler kodda tutulmaz; DEMO_PASSWORD_OGRENCI / _VELI / _YONETIM ortam değişkenlerinden okunur.
import "server-only";
export const DEMO_DOMAIN = "demo.beyazsayfa.com";
export const demoEnabled = () =>
  process.env.DEMO_MODE === "on" && process.env.VERCEL_ENV !== "production" &&
  !!process.env.DEMO_PASSWORD_OGRENCI && !!process.env.DEMO_PASSWORD_VELI && !!process.env.DEMO_PASSWORD_YONETIM;

export const DEMO_ACCOUNTS = {
  ogrenci: { email: `ogrenci@${DEMO_DOMAIN}`, password: process.env.DEMO_PASSWORD_OGRENCI ?? "" },
  veli: { email: `veli@${DEMO_DOMAIN}`, password: process.env.DEMO_PASSWORD_VELI ?? "" },
  yonetim: { email: `yonetim@${DEMO_DOMAIN}`, password: process.env.DEMO_PASSWORD_YONETIM ?? "" },
} as const;

export const isDemoEmail = (email?: string | null) => !!email && email.endsWith(`@${DEMO_DOMAIN}`);
