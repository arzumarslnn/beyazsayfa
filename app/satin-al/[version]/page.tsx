import { notFound, redirect } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import { Input, Check } from "@/components/Fields";
import { createClient, getMe } from "@/lib/supabase/server";
import { kurusToTl } from "@/lib/platform";
import { paymentEnv } from "@/lib/payments";
import { startPackageCheckout } from "@/app/platform-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Satın al", robots: { index: false } };

export default async function SatinAl({ params, searchParams }: { params: Promise<{ version: string }>; searchParams: Promise<{ ogrenci?: string }> }) {
  const { version } = await params; const { ogrenci } = await searchParams;
  const me = await getMe();
  if (!me) redirect(`/giris?sonra=${encodeURIComponent(`/satin-al/${version}${ogrenci ? `?ogrenci=${ogrenci}` : ""}`)}`);
  const supabase = await createClient();
  const { data: v } = await supabase.from("package_versions").select("id,price_kurus,session_count,validity_days,summary,terms,packages!inner(title,kind)").eq("id", version).eq("active", true).maybeSingle();
  // Öğrenci açıkça seçilmemişse: veli seçim ekranına döner; yalnızca reşit öğrenci kendisi için alabilir.
  if (!ogrenci && me.role !== "ogrenci") redirect("/panel/ailem");
  const studentId = ogrenci || me.id;
  const { data: st } = await supabase.from("profiles").select("id,full_name").eq("id", studentId).maybeSingle();
  if (!v || !st) notFound();
  const pkg = (v as any).packages;
  const { data: canBuy } = studentId === me.id
    ? await supabase.rpc("is_adult", { p_student: me.id })
    : await supabase.rpc("guardian_can", { p_student: studentId, p_what: "purchase" });
  const env = paymentEnv();
  return (
    <section className="wrap grid max-w-3xl gap-8 py-14">
      <div>
        <span className="eyebrow">Satın alma</span>
        <h1 className="mt-2 text-3xl md:text-4xl">{pkg.title}</h1>
        {env !== "live" && <p className="mt-4 rounded-2xl bg-butter px-4 py-3 font-semibold">{env === "simulation" ? "Simülasyon ortamı: gerçek ödeme alınmaz, kart bilgisi istenmez." : "Test ortamı (iyzico sandbox): yalnızca test kartları çalışır, gerçek para çekilmez."}</p>}
      </div>
      <div className="grid gap-2 rounded-3xl bg-paper p-6">
        <p className="text-lg"><b>Öğrenci:</b> {st.full_name || "İsimsiz öğrenci"}</p>
        <p className="text-lg"><b>İçerik:</b> {v.session_count} seans · satın alma tarihinden itibaren {v.validity_days} gün geçerli</p>
        {v.summary && <p className="text-muted">{v.summary}</p>}
        <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{kurusToTl(v.price_kurus)}</p>
        <p className="text-sm text-muted">Fiyat sunucuda kayıtlı paket sürümünden alınır; ödeme sayfasında da aynı tutar görünür.</p>
      </div>
      {v.terms && <section className="rounded-3xl border border-line p-5"><h2 className="text-xl">Paket koşulları</h2><p className="mt-3 whitespace-pre-line">{v.terms}</p></section>}
      {!canBuy && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-semibold">Bu öğrenci için satın alma yetkiniz görünmüyor. Bilgileriniz doğrulandıktan sonra satın alabilirsiniz; lütfen bizimle iletişime geçin.</p>}
      {canBuy && (
      <ActionForm action={startPackageCheckout} submit={env === "simulation" ? "Simülasyonla devam et" : "Güvenli ödeme sayfasına geç"}>
        <input type="hidden" name="version" value={v.id} />
        <input type="hidden" name="student" value={st.id} />
        {env !== "simulation" && <>
          <p className="font-semibold">Fatura bilgileri (iyzico tarafından istenir)</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="name" label="Ad" required autoComplete="given-name" />
            <Input name="surname" label="Soyad" required autoComplete="family-name" />
            <Input name="tckn" label="T.C. kimlik no" required inputMode="numeric" pattern="\d{11}" maxLength={11} autoComplete="off" hint="Fatura için ödeme kuruluşu iyzico istiyor; yalnızca iyzico'ya iletilir, bizim veritabanımızda saklanmaz." />
            <Input name="phone" label="Telefon" type="tel" autoComplete="tel" />
            <Input name="city" label="Şehir" required autoComplete="address-level1" />
          </div>
          <Input name="address" label="Adres" required autoComplete="street-address" />
          <p className="text-sm text-muted">Kart bilgileriniz bu sitede değil, iyzico'nun güvenli ödeme sayfasında girilir. Kart numarası bize ulaşmaz.</p>
        </>}
        <Check name="onbilgi" required>Ön bilgilendirme formunu okudum (<a className="underline" href="/yasal/on-bilgilendirme" target="_blank">oku</a>).</Check>
        <Check name="sozlesme" required>Mesafeli satış sözleşmesini ve iptal/iade koşullarını kabul ediyorum (<a className="underline" href="/yasal/mesafeli-satis" target="_blank">sözleşme</a>, <a className="underline" href="/yasal/iade" target="_blank">iade</a>).</Check>
      </ActionForm>
      )}
    </section>
  );
}
