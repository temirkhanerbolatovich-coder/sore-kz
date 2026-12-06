import Link from "next/link";
import { BackArrow } from "@/components/back-link";
import { DocumentLanguage } from "@/components/document-language";
import { shopHref, type Lang } from "@/lib/lang";

/** Общая обёртка юридических страниц: заголовок, дата, кнопка «На главную». */
export function LegalPage({ title, updated, lang = "ru", children }: { title: string; updated: string; lang?: Lang; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-6">
      <DocumentLanguage lang={lang} />
      <Link href={shopHref("/", lang)} className="flex min-h-11 items-center gap-1 self-start font-semibold text-muted">
        <BackArrow /> {lang === "kz" ? "Басты бетке" : "На главную"}
      </Link>
      <div id="main-content" tabIndex={-1} className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm text-muted">{lang === "kz" ? "Жаңартылған күні" : "Обновлено"}: {updated}</p>
      </div>
      <div className="flex flex-col gap-4 text-[16px] leading-relaxed [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </main>
  );
}

export function contactLine(lang: Lang = "ru") {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (lang === "kz") return email ? (
    <>Сұрақтар мен деректерді жою туралы өтініштерді <a className="font-semibold underline" href={`mailto:${email}`}>{email}</a> мекенжайына жіберуге болады.</>
  ) : (
    <>Сатушы дүкенін және аккаунтын кабинеттен өзі жоя алады. Сатып алушы өз тапсырыстарын жоюды сатушыдан сұрай алады.</>
  );
  return email ? (
    <>
      Вопросы и запросы на удаление данных можно отправить на <a className="font-semibold underline" href={`mailto:${email}`}>{email}</a>.
    </>
  ) : (
    <>Продавец может сам удалить магазин и аккаунт в кабинете: «Магазин» → «Удалить магазин и аккаунт». Покупатель может попросить продавца удалить его заказы.</>
  );
}
