// Bir siparişin ödeme durumunu sağlayıcıdan yeniden sorgular ve veritabanında doğrular.
// Hem iyzico dönüşü, hem "durumu yeniden kontrol et", hem de yöneticinin mutabakat düğmesi bunu kullanır.
import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { retrieveCheckout } from "@/lib/iyzico";
import { iyzicoEnv, toKurus } from "@/lib/payments";

export type ReconcileResult = "odendi" | "zaten_odendi" | "basarisiz" | "beklemede" | "inceleme" | "yok";

export async function reconcileOrder(orderId: string, onlyToken?: string): Promise<ReconcileResult> {
  const admin = createServiceClient();
  if (!admin) return "beklemede";
  const { data: o } = await admin.from("orders").select("id,status,provider,iyzico_token,package_version_id").eq("id", orderId).maybeSingle();
  if (!o) return "yok";
  if (o.status === "odendi") return "zaten_odendi";
  if (o.status !== "bekliyor" && o.status !== "basarisiz") return "basarisiz";
  if (o.provider !== "iyzico" || !o.package_version_id) return "beklemede";

  // Siparişin bütün ödeme sayfası denemeleri (yenisi önce) sorgulanır; biri doğrulanırsa hak açılır.
  const { data: tries } = await admin.from("payment_attempts").select("token").eq("order_id", o.id).order("created_at", { ascending: false });
  const tokens = onlyToken ? [onlyToken] : Array.from(new Set([...(tries ?? []).map((t) => t.token), ...(o.iyzico_token ? [o.iyzico_token] : [])]));
  let last: ReconcileResult = o.status === "basarisiz" ? "basarisiz" : "beklemede";
  for (const token of tokens) {
    let res: Awaited<ReturnType<typeof retrieveCheckout>>;
    try { res = await retrieveCheckout(token); } catch { last = "beklemede"; continue; }
    // Kullanıcı ödeme sayfasında henüz işlem yapmadıysa sonuç kesin değildir; siparişi kapatma.
    if (res.status !== "success" || !res.paymentStatus) continue;
    const success = res.paymentStatus === "SUCCESS" && res.basketId === o.id;
    const { data, error } = await admin.rpc("confirm_payment", {
      p_order: o.id, p_provider: "iyzico", p_payment_id: res.paymentId ?? "", p_paid_kurus: toKurus(res.paidPrice) ?? -1,
      p_currency: res.currency ?? "", p_env: iyzicoEnv() ?? "yok", p_success: success,
    });
    if (error) { last = "beklemede"; continue; }
    if (data === "odendi" || data === "zaten_odendi") return data;
    if (data === "tutar_uyusmuyor" || data === "ortam_uyusmuyor") return "inceleme";
    if (data === "basarisiz") last = "basarisiz";
  }
  return last;
}

export const resultToDurum = (r: ReconcileResult) =>
  r === "odendi" || r === "zaten_odendi" ? "tamam" : r === "basarisiz" ? "basarisiz" : r === "yok" ? "hata" : "beklemede";
