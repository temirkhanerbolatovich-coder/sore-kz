"use client";
import { useRef, useState, useTransition } from "react";
import { FocusAlert } from "@/components/focus-alert";
import { useConfirm, type ConfirmOptions } from "@/components/confirm-dialog";

/** Small mutations retain their errors beside the triggering control. */
/** С параметром confirm перед выполнением открывается диалог подтверждения в стиле сайта. */
export function ActionForm({ action, children, className, confirm }: {
  action: (data: FormData) => Promise<void>; children: React.ReactNode; className?: string; confirm?: ConfirmOptions;
}) {
  const [pending, start] = useTransition();
  const ask = useConfirm();
  const confirmed = useRef(false);
  const [error, setError] = useState("");
  return <form className={className} onSubmit={confirm ? async (e) => {
    if (confirmed.current) { confirmed.current = false; return; }
    e.preventDefault();
    const form = e.currentTarget;
    if (await ask(confirm)) { confirmed.current = true; form.requestSubmit(); }
  } : undefined} action={(data) => start(async () => {
    setError("");
    try { await action(data); } catch { setError("Не удалось сохранить изменение. Попробуйте ещё раз."); }
  })}>
    <fieldset disabled={pending} className="min-w-0 disabled:opacity-60">{children}</fieldset>
    {error && <FocusAlert className="text-sm text-accent-dark" message={error} />}
  </form>;
}
