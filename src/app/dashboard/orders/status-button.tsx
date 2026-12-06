"use client";

import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { useTr } from "@/components/ui-lang";
import { setOrderStatus } from "./actions";

/** Кнопка смены статуса заказа; для необратимо выглядящих действий спрашивает подтверждение. */
export function StatusButton({
  id,
  status,
  muted,
  confirmText,
  children,
}: {
  id: string;
  status: "new" | "confirmed" | "done" | "cancelled";
  muted?: boolean;
  confirmText?: string;
  children: React.ReactNode;
}) {
  const tr = useTr();
  return (
    <ActionForm
      action={setOrderStatus}
      className="flex-1"
      confirm={confirmText ? { title: confirmText, confirmLabel: tr("Да", "Иә"), cancelLabel: tr("Отмена", "Бас тарту") } : undefined}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton
        pendingLabel={tr("Сохраняем…", "Сақталуда…")}
        className={`min-h-11 w-full rounded-[10px] text-sm font-bold ${muted ? "border-[1.5px] border-field text-muted" : "bg-ink text-cream"}`}
      >
        {children}
      </SubmitButton>
    </ActionForm>
  );
}
