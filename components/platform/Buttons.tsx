"use client";
import { useState, useTransition } from "react";

type Result = void | { error?: string } | undefined;
/** Sunucu işlemini çağıran düğme. Onay gerekiyorsa satır içinde sorar (tarayıcı açılır penceresi kullanmaz); hatayı gösterir. */
export function ActButton({ run, children, confirmText, className = "btn-ghost btn-sm" }: { run: () => Promise<Result>; children: React.ReactNode; confirmText?: string; className?: string }) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const [err, setErr] = useState("");
  const go = () => start(async () => { setErr(""); const r = await run(); if (r && r.error) setErr(r.error); setAsking(false); });
  return (
    <span className="inline-flex flex-col items-start gap-1">
      {asking ? (
        <span role="group" aria-label="Onay" className="flex flex-wrap items-center gap-2 rounded-2xl bg-butter px-3 py-2">
          <span className="text-sm font-semibold">{confirmText}</span>
          <button type="button" autoFocus disabled={pending} className="btn-primary btn-sm" onClick={go}>{pending ? "İşleniyor…" : "Evet"}</button>
          <button type="button" disabled={pending} className="btn-ghost btn-sm" onClick={() => setAsking(false)}>Vazgeç</button>
        </span>
      ) : (
        <button type="button" disabled={pending} aria-busy={pending} className={className} onClick={() => (confirmText ? setAsking(true) : go())}>{pending ? "İşleniyor…" : children}</button>
      )}
      {err && <span role="alert" className="rounded-xl bg-blush px-3 py-1 text-sm font-semibold">{err}</span>}
    </span>
  );
}
