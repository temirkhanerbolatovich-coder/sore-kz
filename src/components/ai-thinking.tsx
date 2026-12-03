"use client";
import { useEffect, useState } from "react";
import { AiIcon } from "@/components/icons";

/** Строка «ИИ думает» с мерцающей иконкой и сменой подписей, чтобы ожидание не выглядело зависанием. */
export function AiThinking({ phrases }: { phrases: readonly string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (phrases.length < 2) return;
    const t = setInterval(() => setI((n) => Math.min(n + 1, phrases.length - 1)), 2200);
    return () => clearInterval(t);
  }, [phrases]);
  return (
    <p role="status" className="ai-thinking flex items-center gap-2.5 rounded-xl border border-line bg-accent-soft px-3.5 py-3 text-sm font-semibold text-accent-dark">
      <span className="ai-thinking-icon" aria-hidden="true"><AiIcon size={18} /></span>
      <span>{phrases[i]}</span>
      <span className="ai-dots" aria-hidden="true"><i /><i /><i /></span>
    </p>
  );
}
