import { useSyncExternalStore } from "react";

/** Шаги, которые продавец делает вне базы: хранятся в браузере и означают «сделал это на этом устройстве». */
export type ProgressStep = "viewed" | "copied";

const key = (slug: string, step: ProgressStep) => `sore-progress:${slug}:${step}`;
const EVENT = "sore-progress";

export function markProgress(slug: string, step: ProgressStep) {
  try { localStorage.setItem(key(slug, step), "1"); } catch { /* Хранилище может быть недоступно. */ }
  window.dispatchEvent(new Event(EVENT));
}

function read(slug: string, step: ProgressStep) {
  try { return localStorage.getItem(key(slug, step)) === "1"; } catch { return false; }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

export function useProgress(slug: string, step: ProgressStep): boolean {
  return useSyncExternalStore(subscribe, () => read(slug, step), () => false);
}
