"use client";
import { useTransition } from "react";
/** Sunucu işlemini çağıran küçük buton; isteğe bağlı onay sorusu sorar. */
export function ActButton({ run, children, confirmText, className = "btn-ghost text-sm" }: { run: () => Promise<unknown>; children: React.ReactNode; confirmText?: string; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className={className}
      onClick={() => { if (confirmText && !window.confirm(confirmText)) return; start(async () => { await run(); }); }}>
      {pending ? "…" : children}
    </button>
  );
}
