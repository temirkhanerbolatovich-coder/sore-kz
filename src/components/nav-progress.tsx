"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Тонкая полоса сверху, пока открывается другая страница: после нажатия на внутреннюю ссылку проходит 1–3 секунды,
 * и без отклика кажется, что сайт завис. Полоса появляется через 150 мс (быстрые переходы не мигают)
 * и исчезает, когда меняется адрес. Страховка: через 12 секунд скрывается сама.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  // Полоса видна, пока адрес остаётся тем, с которого нажали ссылку; смена адреса гасит её без эффекта.
  const [from, setFrom] = useState<string | null>(null);
  const key = `${pathname}?${search}`;
  const active = from === key;
  const show = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clear() {
    if (show.current) clearTimeout(show.current);
    if (hide.current) clearTimeout(hide.current);
  }

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      clear();
      show.current = setTimeout(() => setFrom(`${window.location.pathname}?${new URLSearchParams(window.location.search).toString()}`), 150);
      hide.current = setTimeout(() => setFrom(null), 12000);
    }
    // Фаза захвата: Link сам вызывает preventDefault, поэтому после него клик уже не отличить от отменённого.
    // Отмену (например, «Остаться» в диалоге о несохранённых данных) сообщает событие sore:nav-cancel.
    function onCancel() { clear(); setFrom(null); }
    window.addEventListener("click", onClick, true);
    window.addEventListener("sore:nav-cancel", onCancel);
    return () => { window.removeEventListener("click", onClick, true); window.removeEventListener("sore:nav-cancel", onCancel); clear(); };
  }, []);

  if (!active) return null;
  return <div role="progressbar" aria-label="Loading" aria-busy="true" className="nav-progress" />;
}
