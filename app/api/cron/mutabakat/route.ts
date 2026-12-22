import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { reconcileOrder } from "@/lib/reconcile";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Zamanlanmış mutabakat: tarayıcı kapanıp iyzico dönüşü kaybolsa bile, son 3 gündeki bekleyen ya da
// başarısız iyzico siparişleri iyzico'dan yeniden sorgulanır. Vercel Cron, CRON_SECRET ayarlıysa
// isteği "Authorization: Bearer <CRON_SECRET>" başlığıyla gönderir; başlık yoksa istek reddedilir.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Yetkisiz", { status: 401 });
  const admin = createServiceClient();
  if (!admin) return NextResponse.json({ ok: false }, { status: 503 });
  const since = new Date(Date.now() - 3 * 864e5).toISOString();
  const { data: orders, error } = await admin.from("orders").select("id").eq("provider", "iyzico").in("status", ["bekliyor", "basarisiz"])
    .not("package_version_id", "is", null).gte("created_at", since).order("created_at").limit(50);
  // Veritabanına ulaşılamazsa başarılı görünmesin: Vercel Cron kaydında hata olarak görünür.
  if (error) return NextResponse.json({ ok: false, hata: "veritabani" }, { status: 503 });
  const counts: Record<string, number> = {};
  for (const o of orders ?? []) { const r = await reconcileOrder(o.id); counts[r] = (counts[r] ?? 0) + 1; }
  // Yalnızca sayılar döner; sipariş ya da kişi bilgisi yazılmaz.
  return NextResponse.json({ ok: true, sorgulanan: (orders ?? []).length, sonuc: counts });
}
