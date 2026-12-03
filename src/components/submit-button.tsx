"use client";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";

/** Кнопка отправки формы: пока действие выполняется, показывает кольцо и подпись («Удаляем…»). */
export function SubmitButton({ children, pendingLabel, className = "" }: {
  children: React.ReactNode; pendingLabel: string; className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={`${className} inline-flex items-center justify-center gap-2`}>
      {pending && <Spinner size={16} />}
      <span role={pending ? "status" : undefined}>{pending ? pendingLabel : children}</span>
    </button>
  );
}
