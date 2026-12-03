"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/confirm-dialog";
import { useTr } from "@/components/ui-lang";

/**
 * Защита от случайной потери введённых данных: пока dirty = true, переход по внутренним ссылкам
 * (в том числе «Назад» в шапке и нижнее меню) просит подтверждение, а закрытие вкладки или
 * обновление страницы вызывает системное предупреждение браузера.
 */
export function useUnsavedGuard(dirty: boolean, message?: string) {
  const router = useRouter();
  const confirm = useConfirm();
  const tr = useTr();
  const title = message ?? tr("Изменения не сохранены. Уйти без сохранения?", "Өзгерістер сақталмады. Сақтамай шығу керек пе?");
  const stay = tr("Остаться", "Қалу");
  const leave = tr("Уйти", "Шығу");
  useEffect(() => {
    if (!dirty) return;

    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      // Диалог асинхронный: переход отменяем сразу и выполняем сами, если человек выбрал «Уйти».
      e.preventDefault();
      e.stopPropagation();
      window.dispatchEvent(new Event("sore:nav-cancel"));
      void confirm({ title, confirmLabel: leave, cancelLabel: stay, danger: true }).then((ok) => {
        if (ok) router.push(url.pathname + url.search + url.hash);
      });
    };

    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, title, stay, leave, confirm, router]);
}
