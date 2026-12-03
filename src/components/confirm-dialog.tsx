"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export type ConfirmOptions = {
  title: string;
  text?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Необратимое действие: кнопка подтверждения тёмная, фокус сначала на «Отмена». */
  danger?: boolean;
};

type Ask = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<Ask>(async () => false);

/** Вместо window.confirm: диалог в стиле сайта. Вызов: const confirm = useConfirm(); if (await confirm({...})) … */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);

  const ask = useCallback<Ask>((next) => new Promise<boolean>((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOptions(next);
  }), []);

  useEffect(() => {
    if (options && ref.current && !ref.current.open) ref.current.showModal();
  }, [options]);

  function finish(ok: boolean) {
    resolver.current?.(ok);
    resolver.current = null;
    ref.current?.close();
    setOptions(null);
    opener.current?.focus();
  }

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="confirm-title"
        aria-describedby="confirm-text"
        onCancel={(e) => { e.preventDefault(); finish(false); }}
        onClick={(e) => { if (e.target === ref.current) finish(false); }}
        className="confirm-dialog m-auto w-[min(92vw,24rem)] rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl"
      >
        {options && (
          <div className="flex flex-col gap-4 p-5">
            <h2 id="confirm-title" className="text-lg font-bold leading-snug">{options.title}</h2>
            {options.text && <p id="confirm-text" className="text-body leading-relaxed text-muted">{options.text}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" autoFocus={!!options.danger} onClick={() => finish(false)} className="btn-outline h-11 px-5">{options.cancelLabel}</button>
              <button type="button" autoFocus={!options.danger} onClick={() => finish(true)} className={`${options.danger ? "rounded-xl bg-ink font-bold text-cream" : "btn-accent"} h-11 px-5`}>{options.confirmLabel}</button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}
