"use client";

import Link from "next/link";
import { useState } from "react";
import { useTr } from "@/components/ui-lang";
import { markProgress, useProgress } from "@/lib/seller-progress";

type Step = { id: string; done: boolean; title: string; text: string; href?: string; external?: boolean; cta?: string; onAct?: () => void };

/** «Первые шаги» для нового продавца: один крупный следующий шаг, остальные спрятаны. Пропадает, когда всё сделано. */
export function FirstSteps({ slug, fullUrl, hasProducts, telegram, profileDone }: { slug: string; fullUrl: string; hasProducts: boolean; telegram: "off" | "pending" | "done"; profileDone: boolean }) {
  const tr = useTr();
  const viewed = useProgress(slug, "viewed");
  const copied = useProgress(slug, "copied");
  const [copyFailed, setCopyFailed] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      markProgress(slug, "copied");
    } catch {
      setCopyFailed(true);
      window.prompt(tr("Скопируйте ссылку:", "Сілтемені көшіріңіз:"), fullUrl);
      markProgress(slug, "copied");
    }
  }

  const steps: Step[] = [
    { id: "product", done: hasProducts, title: tr("Покажите первый товар на витрине", "Алғашқы тауарды витринада көрсетіңіз"), text: tr("Добавьте товар или верните скрытый товар на витрину.", "Тауар қосыңыз немесе жасырылған тауарды витринаға қайтарыңыз."), href: "/dashboard/products/new", cta: tr("Добавить товар", "Тауар қосу") },
    ...(hasProducts ? [
      { id: "view", done: viewed, title: tr("Посмотрите витрину глазами покупателя", "Витринаны сатып алушы көзімен қараңыз"), text: tr("Откройте её как покупатель: проверьте фото, цены и корзину.", "Оны сатып алушы ретінде ашыңыз: фото, баға және себетті тексеріңіз."), href: fullUrl, external: true, cta: tr("Открыть витрину", "Витринаны ашу"), onAct: () => markProgress(slug, "viewed") },
      { id: "copy", done: copied, title: tr("Скопируйте ссылку и отправьте покупателям", "Сілтемені көшіріп, сатып алушыларға жіберіңіз"), text: tr("Добавьте её в профиль Instagram или отправьте в WhatsApp.", "Оны Instagram профиліне қосыңыз немесе WhatsApp-қа жіберіңіз."), cta: tr("Скопировать ссылку", "Сілтемені көшіру"), onAct: () => void copyLink() },
    ] : []),
    { id: "profile", done: profileDone, title: tr("Добавьте логотип и описание", "Логотип пен сипаттама қосыңыз"), text: tr("Витрина с фото и парой слов о вас вызывает больше доверия, чем пустой круг с буквой.", "Фотосы мен өзіңіз туралы бірер сөзі бар витрина әріпті бос шеңберден гөрі көбірек сенім тудырады."), href: "/dashboard/settings", cta: tr("Открыть настройки", "Баптауларды ашу") },
    ...(telegram === "off" ? [] : [{ id: "telegram", done: telegram === "done", title: tr("Подключите Telegram", "Telegram қосыңыз"), text: tr("Заказы будут приходить вам сообщением.", "Тапсырыстар сізге хабарлама болып келеді."), href: "/dashboard/settings", cta: tr("Подключить", "Қосу") }]),
  ];
  if (steps.every((s) => s.done)) return null;

  const completed = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done)!;

  return (
    <section className="card mx-5 mt-3 flex flex-col gap-3 p-4" aria-labelledby="first-steps">
      <h2 id="first-steps" className="text-lg font-bold">
        {tr("Следующий шаг", "Келесі қадам")}
      </h2>
      <label htmlFor="first-steps-progress" className="text-sm text-muted">{tr("Выполнено", "Орындалды")} {completed} {tr("из", "/")} {steps.length}</label>
      <progress id="first-steps-progress" value={completed} max={steps.length} className="h-2 w-full accent-[var(--accent)]" />
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{next.title}</p>
        <p className="text-[14px] leading-snug text-muted">{next.text}</p>
        {next.href ? (
          <Link href={next.href} target={next.external ? "_blank" : undefined} rel={next.external ? "noopener noreferrer" : undefined} onClick={next.onAct} className="btn-accent mt-2 h-12 w-full">{next.cta}</Link>
        ) : (
          <button type="button" onClick={next.onAct} className="btn-accent mt-2 h-12 w-full">{next.cta}</button>
        )}
        {copyFailed && <p role="status" className="text-sm text-muted">{tr("Скопируйте ссылку из окна и вставьте её куда нужно.", "Сілтемені терезеден көшіріп, керек жерге қойыңыз.")}</p>}
      </div>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-muted">{tr("Все шаги", "Барлық қадамдар")}</summary>
        <ol className="mt-1 flex flex-col gap-2">
          {steps.map((s) => (
            <li key={s.id} className="flex gap-3">
              <span aria-hidden="true" className={`mt-0.5 flex size-6 flex-none items-center justify-center rounded-full text-sm font-extrabold ${s.done ? "bg-wa text-on-accent" : "border-2 border-field text-transparent"}`}>✓</span>
              <div className={`min-w-0 flex-1 font-semibold ${s.done ? "text-muted line-through" : ""}`}>
                {s.title}
                {s.done && <span className="sr-only"> — {tr("сделано", "орындалды")}</span>}
              </div>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
