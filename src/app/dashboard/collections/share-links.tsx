"use client";

import { useState } from "react";
import { useTr } from "@/components/ui-lang";

/** Ссылка на подборку: копирование для Stories и кнопка отправки в WhatsApp. */
export function ShareLinks({ url, title }: { url: string; title: string }) {
  const tr = useTr();
  const [copied, setCopied] = useState(false);
  const text = `${title}: ${url}`;
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt(tr("Скопируйте ссылку:", "Сілтемені көшіріңіз:"), url); }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={copy} className="min-h-11 rounded-xl bg-ink px-3 text-sm font-semibold text-cream">{copied ? tr("Скопировано", "Көшірілді") : tr("Копировать ссылку", "Сілтемені көшіру")}</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="btn-wa min-h-11 rounded-xl px-3 text-sm">{tr("Отправить в WhatsApp", "WhatsApp-қа жіберу")}</a>
    </div>
  );
}
