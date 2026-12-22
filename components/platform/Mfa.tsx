"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { safePath } from "@/lib/safe-path";

/** İki adımlı doğrulama: ilk kez kurulum (QR kod) ya da mevcut uygulamayla 6 haneli kod girişi. */
export default function Mfa({ next }: { next?: string }) {
  const router = useRouter();
  const [state, setState] = useState<{ factorId?: string; qr?: string; secret?: string; mode?: "kur" | "dogrula" }>({});
  const [code, setCode] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = createClient();
    (async () => {
      const { data } = await sb.auth.mfa.listFactors();
      const verified = data?.totp?.find((f) => f.status === "verified");
      if (verified) return setState({ factorId: verified.id, mode: "dogrula" });
      // Yarım kalmış kurulumları temizle, yenisini başlat
      for (const f of data?.all ?? []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
      const { data: en, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Değerİz" });
      if (error || !en) return setErr("İki adımlı doğrulama başlatılamadı. Sayfayı yenileyin.");
      setState({ factorId: en.id, qr: en.totp.qr_code, secret: en.totp.secret, mode: "kur" });
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!state.factorId) return;
    setBusy(true); setErr("");
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: state.factorId, code: code.trim() });
    setBusy(false);
    if (error) return setErr("Kod doğru değil ya da süresi geçti. Uygulamadaki güncel kodu yazın.");
    router.push(safePath(next)); router.refresh();
  }

  if (!state.mode) return err ? <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-semibold">{err}</p> : <p role="status" aria-live="polite" className="text-muted">Hazırlanıyor…</p>;
  return (
    <form onSubmit={submit} className="grid max-w-md gap-4">
      {state.mode === "kur" && (
        <div className="grid gap-3 rounded-3xl bg-paper p-5">
          <p className="font-semibold">1. Telefonunuza Google Authenticator, Microsoft Authenticator ya da benzeri bir doğrulama uygulaması kurun.</p>
          <p className="font-semibold">2. Uygulamada “QR kod okut” deyip aşağıdaki kodu okutun.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.qr} alt="İki adımlı doğrulama QR kodu" className="h-48 w-48 rounded-xl bg-white p-2" />
          <p className="text-sm text-muted">Okutamıyorsanız bu anahtarı elle girin: <span className="break-all font-mono">{state.secret}</span></p>
          <p className="font-semibold">3. Uygulamada görünen 6 haneli kodu yazın.</p>
        </div>
      )}
      <label className="field" htmlFor="mfa-code"><span>Doğrulama kodu</span>
        <input id="mfa-code" className="input tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required aria-describedby={err ? "mfa-err" : undefined} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
      </label>
      {err && <p id="mfa-err" role="alert" className="rounded-2xl bg-blush px-4 py-3 font-semibold">{err}</p>}
      <div><button className="btn-primary" disabled={busy}>{busy ? "Kontrol ediliyor…" : "Doğrula"}</button></div>
    </form>
  );
}
