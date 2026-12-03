import type { Metadata, Viewport } from "next";
import "@fontsource/onest/400.css";
import "@fontsource/onest/600.css";
import "@fontsource/onest/700.css";
import "@fontsource/onest/800.css";
import { Suspense } from "react";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeInitializer } from "@/components/theme-toggle";
import { ConfirmProvider } from "@/components/confirm-dialog";
import { NavProgress } from "@/components/nav-progress";
import "./globals.css";
import "./motion.css";


const UMAMI_ID = process.env.NEXT_PUBLIC_UMAMI_ID;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
const UMAMI_DOMAIN = siteUrl && URL.canParse(siteUrl) ? new URL(siteUrl).hostname : undefined;

export const metadata: Metadata = {
  icons: { apple: "/apple-touch-icon.png" },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "SÖRE — ваша полка в интернете",
  description:
    "Одно фото полки или прайс из Excel, карточки с помощью ИИ и витрина по ссылке с заказами в WhatsApp и Telegram.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8f0" },
    { media: "(prefers-color-scheme: dark)", color: "#17110c" },
  ],
  width: "device-width",
  initialScale: 1,
};

/**
 * Netlify вставляет первым узлом <head> HTML-комментарий («This site is hosted on Netlify…»). React его не ждёт:
 * гидратация падает с ошибкой #418, и вся страница перерисовывается в браузере заново. Скрипт ниже выполняется
 * при разборе <head>, задолго до гидратации, и убирает из <head> комментарии и пустые текстовые узлы (перевод строки
 * перед комментарием). Своих таких узлов в <head> React не ставит, поэтому удаляются только чужие.
 */
const STRIP_HOST_COMMENTS = `try{var h=document.head,n=h&&h.firstChild;while(n){var x=n.nextSibling;if(n.nodeType===8||(n.nodeType===3&&!/\\S/.test(n.nodeValue)))h.removeChild(n);n=x;}}catch(e){}`;

/**
 * Тема выставляется до первой отрисовки, чтобы не было вспышки светлой темы у тех, кто выбрал тёмную.
 * Выбор пользователя (кнопка-переключатель) хранится в localStorage, без него действует тема системы.
 */
const THEME_BOOT_SCRIPT = `(function(){try{var s=localStorage.getItem("sore-theme");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=d?"dark":"light";}catch(e){document.documentElement.dataset.theme="light";}${STRIP_HOST_COMMENTS}})();`;

/** Цвет акцента («шаблон» из панели «Оформление») тоже до первой отрисовки. Без выбора — терракота. */
const ACCENT_BOOT_SCRIPT = `(function(){try{var a=localStorage.getItem("sore-accent");if(a==="turquoise"||a==="tianshan"||a==="altai")document.documentElement.dataset.accent=a;}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: атрибут data-theme ставит скрипт до React, это ожидаемое расхождение.
    <html lang="ru" className="h-full antialiased" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT + ACCENT_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="skip-link"><span lang="ru">К содержимому</span><span lang="kk">Негізгі мазмұнға өту</span></a>
        <ThemeInitializer />
        <Suspense fallback={null}><NavProgress /></Suspense>
        <ConfirmProvider>{children}</ConfirmProvider>
        {/* Umami Cloud: без cookie, уважает Do Not Track, считает только боевой домен. Включается переменной NEXT_PUBLIC_UMAMI_ID. */}
        {UMAMI_ID && (
          <Script
            src="https://cloud.umami.is/script.js"
            strategy="afterInteractive"
            data-website-id={UMAMI_ID}
            data-do-not-track="true"
            {...(UMAMI_DOMAIN ? { "data-domains": UMAMI_DOMAIN } : {})}
          />
        )}
        {/* Счётчики Vercel работают только на Vercel; на других хостингах их запросы дали бы 404. */}
        {process.env.VERCEL === "1" && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  );
}
