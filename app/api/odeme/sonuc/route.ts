import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { retrieveCheckout } from "@/lib/iyzico";
import { paymentEnv, toKurus, resultToQuery } from "@/lib/payments";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

// iyzico ödeme sonrası bu adrese POST eder (callbackUrl). Başarı ekranının açılması hak tanımlamaz:
// hak yalnızca ödeme iyzico sunucusundan teyit edilip veritabanındaki confirm_payment kontrollerinden geçerse açılır.
export async function POST(request: Request) {
  const back = (q: string) => NextResponse.redirect(new URL(`/panel/odeme?durum=${q}`, SITE.url), 303);
  let token = "";
  try { token = String((await request.formData()).get("token") || ""); } catch { return back("hata"); }
  const admin = createServiceClient();
  if (!token || !admin) return back("hata");

  const { data: order } = await admin.from("orders").select("id,status,amount,amount_kurus,package_version_id,env").eq("iyzico_token", token).maybeSingle();
  if (!order) return back("hata");
  if (order.status === "odendi") return back("tamam");

  let res: Awaited<ReturnType<typeof retrieveCheckout>>;
  try { res = await retrieveCheckout(token); } catch { return back("beklemede"); }
  const success = res.status === "success" && res.paymentStatus === "SUCCESS" && res.basketId === order.id;
  const paid = toKurus(res.paidPrice);

  if (order.package_version_id) {
    // Yeni paket siparişi: tutar, para birimi, ortam ve tekrar kontrolleri veritabanında, kilitli olarak yapılır.
    const { data, error } = await admin.rpc("confirm_payment", {
      p_order: order.id, p_provider: "iyzico", p_payment_id: res.paymentId ?? "", p_paid_kurus: paid ?? -1,
      p_currency: res.currency ?? "", p_env: paymentEnv(), p_success: success,
    });
    if (error) return back("beklemede");
    return back(resultToQuery(data as string));
  }

  // Eski tek seferlik ürünler (testler): tam tutar eşitliği ve tek seferlik güncelleme.
  const ok = success && paid !== null && paid === Math.round(Number(order.amount) * 100);
  await admin.from("orders").update(ok ? { status: "odendi", payment_id: res.paymentId, paid_at: new Date().toISOString(), provider: "iyzico" } : { status: "basarisiz" })
    .eq("id", order.id).eq("status", "bekliyor");
  return back(ok ? "tamam" : "basarisiz");
}
