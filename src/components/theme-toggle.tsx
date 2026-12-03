"use client";
// Оформление: тема (светлая, тёмная, как в системе) и цвет акцента («шаблон»). Выбор хранится в localStorage
// («sore-theme», «sore-accent»); до первой отрисовки его ставит скрипт в layout.tsx, поэтому вспышки нет.
// Смена раскрывается кругом от места нажатия (View Transitions API), как на AirMap; без поддержки API или при
// «уменьшить движение» тема меняется плавным переходом цветов.
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "./icons";

export const THEME_STORAGE_KEY = "sore-theme";
export const ACCENT_STORAGE_KEY = "sore-accent";

export type ThemeMode = "light" | "dark" | "system";
export type Accent = "terracotta" | "turquoise" | "tianshan" | "altai";

/** Шаблоны акцента. Цвета для обеих тем лежат в globals.css ([data-accent]). */
export const ACCENTS: { id: Accent; ru: string; kz: string }[] = [
  { id: "terracotta", ru: "Терракота", kz: "Терракота" },
  { id: "turquoise", ru: "Бирюза", kz: "Көгілдір" },
  { id: "tianshan", ru: "Тянь-Шань", kz: "Тянь-Шань" },
  { id: "altai", ru: "Алтай", kz: "Алтай" },
];

const MODES: { id: ThemeMode; ru: string; kz: string }[] = [
  { id: "light", ru: "Светлая", kz: "Ашық" },
  { id: "dark", ru: "Тёмная", kz: "Қараңғы" },
  { id: "system", ru: "Как в системе", kz: "Жүйедегідей" },
];

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Приватный режим браузера: выбор просто не запомнится.
  }
}

const systemDark = () => matchMedia("(prefers-color-scheme: dark)").matches;
const storedMode = (): ThemeMode => {
  const s = read(THEME_STORAGE_KEY);
  return s === "dark" || s === "light" ? s : "system";
};
const storedAccent = (): Accent => {
  const s = read(ACCENT_STORAGE_KEY);
  return ACCENTS.some((a) => a.id === s) ? (s as Accent) : "terracotta";
};

/** Восстанавливает тему и акцент при клиентском отображении страницы ошибки Next.js. */
export function ThemeInitializer() {
  useEffect(() => {
    applyTheme(storedMode() === "system" ? (systemDark() ? "dark" : "light") : (storedMode() as "light" | "dark"));
    applyAccent(storedAccent());
  }, []);
  return null;
}

/**
 * Меняет оформление. Если тема или акцент действительно меняются, новое состояние раскрывается кругом
 * из точки (x, y): обычно место нажатия.
 */
function changeAppearance(update: () => void, origin: { x: number; y: number } | null) {
  const root = document.documentElement;
  const before = `${root.dataset.theme}|${root.dataset.accent ?? ""}`;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canReveal = typeof document.startViewTransition === "function" && !reduce && origin !== null;

  if (!canReveal) {
    root.classList.add("theme-fade");
    update();
    window.setTimeout(() => root.classList.remove("theme-fade"), 260);
    return;
  }
  root.style.setProperty("--vt-x", `${origin.x}px`);
  root.style.setProperty("--vt-y", `${origin.y}px`);
  root.classList.add("theme-reveal");
  const transition = document.startViewTransition(() => {
    update();
    // Ничего не поменялось (нажали уже выбранное): анимировать нечего.
    if (`${root.dataset.theme}|${root.dataset.accent ?? ""}` === before) transition.skipTransition();
  });
  void transition.finished.finally(() => root.classList.remove("theme-reveal"));
}

/** Точка, откуда раскрывается круг: место нажатия мышью или пальцем, а с клавиатуры — центр элемента. */
function originOf(event: React.MouseEvent<HTMLElement>): { x: number; y: number } {
  if (event.clientX || event.clientY) return { x: event.clientX, y: event.clientY };
  const r = event.currentTarget.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function ThemeToggle({ className = "", lang = "ru" }: { className?: string; lang?: "ru" | "kz" }) {
  const tr = (ru: string, kz: string) => (lang === "kz" ? kz : ru);
  const dark = useSyncExternalStore(subscribeToRoot, isDarkTheme, () => false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ThemeMode>("system");
  const [accent, setAccent] = useState<Accent>("terracotta");
  const [panelTop, setPanelTop] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // «Как в системе»: тема следует за системной и меняется вместе с ней.
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const followSystem = () => {
      if (storedMode() === "system") applyTheme(media.matches ? "dark" : "light");
    };
    media.addEventListener("change", followSystem);
    return () => media.removeEventListener("change", followSystem);
  }, []);

  // Панель закрывается кликом снаружи и клавишей Escape (фокус возвращается на кнопку).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pickMode = (next: ThemeMode, event: React.MouseEvent<HTMLElement>) => {
    setMode(next);
    write(THEME_STORAGE_KEY, next === "system" ? null : next);
    const resolved = next === "system" ? (systemDark() ? "dark" : "light") : next;
    changeAppearance(() => applyTheme(resolved), originOf(event));
  };

  const pickAccent = (next: Accent, event: React.MouseEvent<HTMLElement>) => {
    setAccent(next);
    write(ACCENT_STORAGE_KEY, next === "terracotta" ? null : next);
    changeAppearance(() => applyAccent(next), originOf(event));
  };

  const label = tr("Оформление: тема и цвет", "Безендіру: тақырып және түс");

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        className={`btn-icon theme-toggle ${className}`.trim()}
        onClick={() => {
          // Сохранённый выбор читаем при открытии: на сервере localStorage нет, в разметке его быть не должно.
          if (!open) {
            setMode(storedMode());
            setAccent(storedAccent());
            // На узком экране панель фиксирована по ширине экрана сразу под кнопкой (см. globals.css).
            setPanelTop(Math.round((buttonRef.current?.getBoundingClientRect().bottom ?? 0) + 8));
          }
          setOpen(!open);
        }}
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        title={label}
        data-dark={dark ? "true" : "false"}
      >
        <SunIcon className="theme-toggle-sun" />
        <MoonIcon className="theme-toggle-moon" />
      </button>
      {open && (
        <div id={panelId} role="dialog" aria-label={label} className="appearance-panel" style={{ "--panel-top": `${panelTop}px` } as React.CSSProperties}>
          <div className="flex flex-col gap-2">
            <div aria-hidden="true" className="text-caption font-bold text-muted">{tr("Тема", "Тақырып")}</div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={tr("Тема", "Тақырып")}>
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.id}
                  onClick={(e) => pickMode(m.id, e)}
                  className="appearance-option"
                >
                  {m.id === "light" ? <SunIcon /> : m.id === "dark" ? <MoonIcon /> : <span aria-hidden="true" className="appearance-system" />}
                  <span>{tr(m.ru, m.kz)}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div aria-hidden="true" className="text-caption font-bold text-muted">{tr("Цвет акцента", "Акцент түсі")}</div>
            <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={tr("Цвет акцента", "Акцент түсі")}>
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={accent === a.id}
                  onClick={(e) => pickAccent(a.id, e)}
                  className="appearance-option appearance-option-row"
                >
                  <span aria-hidden="true" className="appearance-swatch" data-swatch={a.id} />
                  <span>{tr(a.ru, a.kz)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function subscribeToRoot(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent"] });
  return () => observer.disconnect();
}

function isDarkTheme() {
  return document.documentElement.dataset.theme === "dark";
}

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  syncThemeColor();
}

function applyAccent(accent: Accent) {
  if (accent === "terracotta") delete document.documentElement.dataset.accent;
  else document.documentElement.dataset.accent = accent;
}

/** Цвет адресной строки на телефоне следует за темой. */
function syncThemeColor() {
  const color = document.documentElement.dataset.theme === "dark" ? "#17110c" : "#fff8f0";
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", color));
}
