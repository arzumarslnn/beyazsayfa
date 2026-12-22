"use client";
import { useActionState, useEffect, useRef, startTransition } from "react";
import type { ActionState } from "@/app/actions";

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submit: string;
  className?: string;
  resetOnOk?: boolean;
  submitClass?: string;
  okView?: React.ReactNode;
};

export default function ActionForm({ action, children, submit, className = "grid gap-4", resetOnOk = false, submitClass = "btn-primary", okView }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && resetOnOk) ref.current?.reset(); }, [state, resetOnOk]);
  if (state?.ok && okView) return <>{okView}</>;
  return (
    <form ref={ref} className={className} aria-busy={pending}
      onSubmit={(e) => { e.preventDefault(); if (pending) return; const fd = new FormData(e.currentTarget); startTransition(() => formAction(fd)); }}>
      {children}
      {state?.error && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-semibold">{state.error}</p>}
      {state?.ok && state.msg && <p role="status" className="rounded-2xl bg-sage px-4 py-3 font-semibold">{state.msg}</p>}
      {state?.ok && typeof state.data === "string" && (
        <div className="grid gap-2 rounded-2xl border border-line bg-paper p-3">
          <input readOnly value={state.data} aria-label="Oluşturulan bağlantı" className="input font-mono text-sm" onFocus={(e) => e.currentTarget.select()} />
          <div><button type="button" className="btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(state.data)}>Bağlantıyı kopyala</button></div>
        </div>
      )}
      <div><button type="submit" disabled={pending} className={submitClass}>{pending ? "İşleniyor…" : submit}</button></div>
    </form>
  );
}
