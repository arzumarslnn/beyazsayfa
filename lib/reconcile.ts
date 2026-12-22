// Bir siparişin ödeme durumunu sağlayıcıdan yeniden sorgular ve veritabanında doğrular.
// Hem iyzico dönüşü, hem "durumu yeniden kontrol et", hem de yöneticinin mutabakat düğmesi bunu kullanır.
import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { retrieveCheckout } from "@/lib/iyzico";
import { paymentEnv, toKurus } from "@/lib/payments";

export type ReconcileResult = "odendi" | "zaten_odendi" | "basarisiz" | "beklemede" | "inceleme" | "yok";

export async function reconcileOrder(orderId: string): Promise<ReconcileResult> {
  const admin = createServiceClient();
  if (!admin) return "beklemede";
  const { data: o } = await admin.from("orders").select("id,status,provider,iyzico_token,package_version_id").eq("id", orderId).maybeSingle();
  if (!o) return "yok";
  if (o.status === "odendi") return "zaten_odendi";
  if (o.status !== "bekliyor") return "basarisiz";
  if (o.provider !== "iyzico" || !o.iyzico_token || !o.package_version_id) return "beklemede";

  let res: Awaited<ReturnType<typeof retrieveCheckout>>;
  try { res = await retrieveCheckout(o.iyzico_token); } catch { return "beklemede"; }
  // Kullanıcı ödeme sayfasında henüz işlem yapmadıysa iyzico başarısız döner; bu durumda siparişi kapatma.
  if (res.status !== "success" || !res.paymentStatus) return "beklemede";
  const success = res.paymentStatus === "SUCCESS" && res.basketId === o.id;
  const { data, error } = await admin.rpc("confirm_payment", {
    p_order: o.id, p_provider: "iyzico", p_payment_id: res.paymentId ?? "", p_paid_kurus: toKurus(res.paidPrice) ?? -1,
    p_currency: res.currency ?? "", p_env: paymentEnv(), p_success: success,
  });
  if (error) return "beklemede";
  if (data === "odendi" || data === "zaten_odendi" || data === "basarisiz") return data;
  if (data === "tutar_uyusmuyor" || data === "ortam_uyusmuyor") return "inceleme";
  return "beklemede";
}

export const resultToDurum = (r: ReconcileResult) =>
  r === "odendi" || r === "zaten_odendi" ? "tamam" : r === "basarisiz" ? "basarisiz" : r === "yok" ? "hata" : "beklemede";
