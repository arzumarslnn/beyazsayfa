import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { simulationAllowed, resultToQuery } from "@/lib/payments";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

// YALNIZCA YEREL/TEST: gerçek para hareketi olmadan ödemeyi taklit eder.
// Canlı yayında ve ALLOW_PAYMENT_SIMULATION=1 olmadan kapalıdır; veritabanı da yalnızca
// payment_env = 'simulation' iken simülasyon siparişini kabul eder.
export async function POST(request: Request) {
  if (!simulationAllowed()) return new NextResponse("Bulunamadı", { status: 404 });
  // Başka bir siteden gönderilen formları reddet
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin && origin !== new URL(SITE.url).origin) return new NextResponse("Yetkisiz", { status: 403 });
  const f = await request.formData();
  const orderId = String(f.get("order") || "");
  const outcome = String(f.get("sonuc") || "basarili");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createServiceClient();
  if (!user || !admin) return new NextResponse("Yetkisiz", { status: 401 });
  const { data: order } = await supabase.from("orders").select("id,user_id,amount_kurus,currency").eq("id", orderId).maybeSingle();
  if (!order || order.user_id !== user.id) return new NextResponse("Bulunamadı", { status: 404 });
  const { data } = await admin.rpc("confirm_payment", {
    p_order: order.id, p_provider: "simulasyon", p_payment_id: `SIM-${order.id}`, p_paid_kurus: order.amount_kurus,
    p_currency: order.currency, p_env: "simulation", p_success: outcome === "basarili",
  });
  return NextResponse.redirect(new URL(`/panel/odeme?durum=${resultToQuery(data as string)}`, SITE.url), 303);
}
