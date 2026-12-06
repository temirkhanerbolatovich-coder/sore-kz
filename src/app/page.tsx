import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DocumentLanguage } from "@/components/document-language";
import { HeroShowcase } from "@/components/hero-showcase";
import { ThemeToggle } from "@/components/theme-toggle";
import { AiIcon, CameraIcon, WhatsAppIcon } from "@/components/icons";
import { LANDING } from "@/lib/landing-text";
import { shopHref } from "@/lib/lang";
import { RememberLang } from "@/components/ui-lang";
import { getUiLang } from "@/lib/ui-lang";
import { publicAlternates } from "@/lib/shop-seo";
import { proContactUrl } from "@/lib/support";

const STEP_ICONS = [CameraIcon, AiIcon, WhatsAppIcon];
const SHOTS = ["/landing/shot-shelf.jpg", "/landing/shot-storefront.jpg"];

type Props = { searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = await getUiLang((await searchParams).lang);
  const t = LANDING[lang];
  return {
    title: t.title,
    description: t.description,
    alternates: publicAlternates("/", lang),
    openGraph: { title: t.title, description: t.description, type: "website", locale: lang === "kz" ? "kk_KZ" : "ru_RU" },
  };
}

export default async function Home({ searchParams }: Props) {
  const { lang: langParam } = await searchParams;
  const lang = await getUiLang(langParam);
  const t = LANDING[lang];
  const demoHref = shopHref("/demo", lang);
  const proContact = proContactUrl();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-5 pb-14 pt-6 sm:px-8">
      <DocumentLanguage lang={lang} />
      {(langParam === "kz" || langParam === "ru") && <RememberLang lang={lang} />}
      <header className="flex items-center justify-between gap-4">
        <div className="text-2xl font-extrabold tracking-tight">
          S<span className="text-accent">Ö</span>RE
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          <ThemeToggle className="border-field" lang={lang} />
          <div className="flex rounded-full border-[1.5px] border-field text-caption font-bold" role="group" aria-label={t.langLabel}>
            {/* Явный ?lang=ru: язык главной берётся из куки, и ссылка на «/» после выбора KZ оставляла казахский. */}
            <Link
              href="/?lang=ru"
              aria-current={lang === "ru" ? "true" : undefined}
              className={`flex min-h-11 min-w-11 items-center justify-center rounded-l-full px-3 ${lang === "ru" ? "bg-ink text-cream" : "text-muted"}`}
            >
              RU
            </Link>
            <Link
              href="/?lang=kz"
              aria-current={lang === "kz" ? "true" : undefined}
              className={`flex min-h-11 min-w-11 items-center justify-center rounded-r-full px-3 ${lang === "kz" ? "bg-ink text-cream" : "text-muted"}`}
            >
              KZ
            </Link>
          </div>
          <Link href="/login" className="flex min-h-11 items-center font-semibold">
            {t.login}
          </Link>
          <Link href="/login" className="btn-dark hidden sm:inline-flex">
            {t.create}
          </Link>
        </div>
      </header>

      <section id="main-content" tabIndex={-1} className="grid items-center gap-5 lg:grid-cols-2 lg:gap-x-12">
        <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-1 lg:self-end">
          <span className="self-start rounded-full bg-accent-soft px-3.5 py-1.5 text-sm font-semibold text-accent-dark">{t.badge}</span>
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">{t.h1}</h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{t.lead}</p>
        </div>
        <Link href={demoHref} className="mx-auto block rounded-[var(--radius-card)] lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <HeroShowcase label={t.exampleLabel} found={t.aiFound} shop={t.storefront} cart={t.cart} prices={t.prices} />
        </Link>
        <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-2 lg:self-start">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/login" data-umami-event="create-shop" data-umami-event-from="hero" className="btn-accent min-h-14 text-lg">
              {t.create}
            </Link>
            <Link href={demoHref} className="btn-outline min-h-14 text-lg">
              {t.demo}
            </Link>
          </div>
          <p className="text-body text-muted">{t.free}</p>
        </div>

      </section>

      <section className="flex flex-col gap-5" aria-labelledby="niches">
        <div className="flex flex-col gap-2">
          <h2 id="niches" className="text-3xl font-extrabold tracking-tight">{t.nichesTitle}</h2>
          <p className="max-w-3xl text-lg text-muted">{t.nichesLead}</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-3">
          {t.niches.map(([name, text, slug, niche]) => (
            <li key={slug} className="card flex flex-col gap-2 p-5">
              <h3 className="text-xl font-bold">{name}</h3>
              <p className="text-body text-muted">{text}</p>
              <Link href={shopHref(`/${slug}`, lang)} data-umami-event="demo-open" data-umami-event-niche={niche} className="btn-outline mt-auto h-12 min-h-12">
                {t.nichesOpen}<span className="sr-only">: {name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-6 sm:p-8" aria-labelledby="problem">
        <h2 id="problem" className="text-3xl font-extrabold">{t.problemTitle}</h2>
        <p className="mt-4 max-w-3xl text-lg text-muted">{t.problemText}</p>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-3xl font-extrabold tracking-tight">{t.stepsTitle}</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          {t.steps.map(([title, text], i) => {
            const Icon = STEP_ICONS[i];
            return (
              <div key={title} className="card icon-host flex flex-col gap-2.5 p-6" style={{ "--rise-index": i } as CSSProperties}>
                <div className="icon-badge">
                  <Icon size={24} />
                </div>
                <div className="text-xl font-bold">{title}</div>
                <p className="leading-relaxed text-muted">{text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="shots" className="flex flex-col gap-6">
        <h2 id="shots" className="text-3xl font-extrabold tracking-tight">{t.shotsTitle}</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {t.shots.map(([title, text], i) => (
            <figure key={title} className="card flex flex-col gap-4 p-4 sm:p-5">
              <Image
                src={SHOTS[i]}
                alt={title}
                width={780}
                height={1688}
                sizes="(min-width: 640px) 40vw, 90vw"
                className="mx-auto aspect-[4/5] w-full max-w-72 rounded-xl border border-line object-cover object-top"
              />
              <figcaption className="flex flex-col gap-1">
                <span className="text-lg font-bold">{title}</span>
                <span className="text-muted">{text}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section aria-labelledby="features" className="flex flex-col gap-6">
        <h2 id="features" className="text-3xl font-extrabold">{t.featuresTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.features.map(([title, text]) => (
            <div key={title} className="card p-5">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="plans">
        <h2 id="plans" className="text-3xl font-extrabold tracking-tight">{t.plansTitle}</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card flex flex-col gap-4 p-6">
            <div>
              <div className="text-xl font-bold">Free</div>
              <div className="text-3xl font-extrabold">0 ₸</div>
            </div>
            <ul className="flex flex-col gap-2 text-muted">
              {t.plan.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Link href="/login" className="btn-accent mt-auto">
              {t.create}
            </Link>
          </div>
          <div className="card flex flex-col gap-4 border-accent p-6">
            <div>
              <div className="text-xl font-bold">Pro</div>
              <div className="text-3xl font-extrabold">{t.proPrice}</div>
            </div>
            <ul className="flex flex-col gap-2 text-muted">
              {t.proPlan.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-auto text-sm text-muted">{proContact ? t.proNote : lang === "kz" ? "Қазір Pro қосуға өтінім қабылданбайды." : "Подключение Pro сейчас недоступно."}</p>
            {proContact && (
              <a href={proContact} target="_blank" rel="noopener noreferrer" className="btn-wa">
                {proContact.startsWith("mailto:") ? (lang === "kz" ? "Электрондық поштаға жазу" : "Написать на почту") : <><WhatsAppIcon />{t.proContact}</>}
              </a>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="faq" className="faq">
        <h2 id="faq" className="mb-6 text-3xl font-extrabold">{t.faqTitle}</h2>
        {t.faq.map(([question, answer]) => (
          <details key={question} className="border-b border-line py-2">
            <summary className="cursor-pointer py-3 font-bold">{question}</summary>
            <p className="pb-4 text-muted">{answer}</p>
          </details>
        ))}
      </section>

      <section className="card flex flex-col items-start gap-4 p-6 sm:p-8">
        <h2 className="text-3xl font-extrabold">{t.ctaTitle}</h2>
        <p className="text-muted">{t.ctaText}</p>
        <Link href="/login" className="btn-accent">{t.create}</Link>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-muted">
        <div>{t.madeIn}</div>
        <nav aria-label={t.legalNav} className="flex flex-wrap gap-x-5">
          <Link href={lang === "kz" ? "/terms?lang=kz" : "/terms"} className="flex min-h-11 items-center underline">
            {t.terms}
          </Link>
          <Link href={lang === "kz" ? "/privacy?lang=kz" : "/privacy"} className="flex min-h-11 items-center underline">
            {t.privacy}
          </Link>
        </nav>
      </footer>
    </main>
  );
}
