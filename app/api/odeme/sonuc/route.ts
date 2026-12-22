import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { retrieveCheckout } from "@/lib/iyzico";
import { toKurus } from "@/lib/payments";
import { reconcileOrder, resultToDurum } from "@/lib/reconcile";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

// iyzico ödeme sonrası bu adrese POST eder. Gelen içeriğe güvenilmez: yalnızca token alınır,
// sonuç iyzico'dan yeniden sorgulanır ve veritabanındaki kontrollerden geçerse hak açılır.
export async function POST(request: Request) {
  const back = (q: string, id?: string) => NextResponse.redirect(new URL(`/panel/odeme?durum=${q}${id ? `&siparis=${id}` : ""}`, SITE.url), 303);
  let token = "";
  try { token = String((await request.formData()).get("token") || ""); } catch { return back("hata"); }
  const admin = createServiceClient();
  if (!token || token.length > 200 || !admin) return back("hata");

  const { data: attempt } = await admin.from("payment_attempts").select("order_id").eq("token", token).maybeSingle();
  if (attempt) return back(resultToDurum(await reconcileOrder(attempt.order_id, token)), attempt.order_id);
  const { data: order } = await admin.from("orders").select("id,amount,package_version_id,status").eq("iyzico_token", token).maybeSingle();
  if (!order) return back("hata");
  if (order.package_version_id) return back(resultToDurum(await reconcileOrder(order.id, token)), order.id);

  // Eski tek seferlik ürünler (testler): tam tutar eşitliği ve tek seferlik güncelleme.
  if (order.status === "odendi") return back("tamam");
  let res: Awaited<ReturnType<typeof retrieveCheckout>>;
  try { res = await retrieveCheckout(token); } catch { return back("beklemede"); }
  const paid = toKurus(res.paidPrice);
  const ok = res.status === "success" && res.paymentStatus === "SUCCESS" && res.basketId === order.id && res.currency === "TRY"
    && paid !== null && paid === Math.round(Number(order.amount) * 100);
  await admin.from("orders").update(ok ? { status: "odendi", payment_id: res.paymentId, paid_at: new Date().toISOString(), provider: "iyzico" } : { status: "basarisiz" })
    .eq("id", order.id).eq("status", "bekliyor");
  return back(ok ? "tamam" : "basarisiz");
}
