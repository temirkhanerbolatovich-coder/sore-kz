"use client";
// Первый экран главной: объёмная полка с товарами, ИИ по очереди обводит товары рамками, а на телефоне перед полкой
// собирается витрина. Только CSS 3D и встроенные SVG: без картинок и библиотек, цвета из токенов темы и акцента.
// Сцена слегка покачивается и наклоняется за курсором; при «уменьшить движение» стоит неподвижно (globals.css).
import { useRef, type CSSProperties } from "react";

type Props = {
  label: string;
  found: string;
  shop: string;
  cart: string;
  prices: readonly string[];
};

/** Товары на полке: два ряда по три. Рисунки свои, простые формы. */
const ITEMS = ["jar", "box", "vase", "bowls", "bag", "bottle"] as const;
type Item = (typeof ITEMS)[number];

function ItemArt({ kind }: { kind: Item }) {
  switch (kind) {
    case "jar":
      return (
        <svg viewBox="0 0 48 60" aria-hidden="true">
          <rect x="12" y="4" width="24" height="9" rx="3" fill="var(--h3d-ink)" />
          <path d="M9 18c0-3 2-5 5-5h20c3 0 5 2 5 5v33c0 3-2 5-5 5H14c-3 0-5-2-5-5z" fill="var(--h3d-p1)" />
          <rect x="13" y="28" width="22" height="13" rx="2" fill="var(--h3d-label)" />
          <rect x="16" y="32" width="12" height="2.5" rx="1.2" fill="var(--h3d-ink)" opacity=".55" />
        </svg>
      );
    case "box":
      return (
        <svg viewBox="0 0 56 52" aria-hidden="true">
          <rect x="4" y="16" width="48" height="34" rx="3" fill="var(--h3d-p2)" />
          <rect x="2" y="10" width="52" height="10" rx="3" fill="var(--h3d-p2)" />
          <rect x="24" y="10" width="8" height="40" fill="var(--h3d-ribbon)" />
          <path d="M28 10c-6-8-15-6-12-1 2 3 8 2 12 1zm0 0c6-8 15-6 12-1-2 3-8 2-12 1z" fill="var(--h3d-ribbon)" />
        </svg>
      );
    case "vase":
      return (
        <svg viewBox="0 0 44 64" aria-hidden="true">
          <path d="M16 3h12v8c0 3 9 9 9 25 0 14-6 25-15 25S7 50 7 36c0-16 9-22 9-25z" fill="var(--h3d-p3)" />
          <path d="M9 34h26M10 42h24" stroke="var(--h3d-label)" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "bowls":
      return (
        <svg viewBox="0 0 60 44" aria-hidden="true">
          <path d="M4 26h52c0 9-11 16-26 16S4 35 4 26z" fill="var(--h3d-p4)" />
          <path d="M8 16h44c0 7-9 12-22 12S8 23 8 16z" fill="var(--h3d-p1)" />
          <path d="M13 7h34c0 6-7 10-17 10S13 13 13 7z" fill="var(--h3d-p3)" />
        </svg>
      );
    case "bag":
      return (
        <svg viewBox="0 0 50 60" aria-hidden="true">
          <path d="M17 18v-5a8 8 0 0 1 16 0v5" fill="none" stroke="var(--h3d-ink)" strokeWidth="3.5" />
          <path d="M6 18h38l-3 38H9z" fill="var(--h3d-p5)" />
          <circle cx="25" cy="36" r="7" fill="var(--h3d-label)" />
        </svg>
      );
    case "bottle":
      return (
        <svg viewBox="0 0 36 66" aria-hidden="true">
          <rect x="13" y="2" width="10" height="8" rx="2" fill="var(--h3d-ink)" />
          <path d="M14 10h8v8c0 2 8 5 8 13v29c0 3-2 5-5 5H11c-3 0-5-2-5-5V31c0-8 8-11 8-13z" fill="var(--h3d-p2)" />
          <rect x="8" y="34" width="20" height="14" rx="2" fill="var(--h3d-label)" />
        </svg>
      );
  }
}

export function HeroShowcase({ label, found, shop, cart, prices }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Наклон за курсором. Только мышь: на телефоне палец листает страницу, сцену не дёргаем.
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    ref.current.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const onLeave = () => {
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  };

  return (
    <div ref={ref} className="h3d" role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="h3d-stage" aria-hidden="true">
        <div className="h3d-sway">
          <div className="h3d-scene">
            {/* Полка: задняя стенка, боковины, три доски (верх доски уходит вглубь, кромка смотрит на нас). */}
            <div className="h3d-shelf">
              <div className="h3d-back" />
              <div className="h3d-side h3d-side-l" />
              <div className="h3d-side h3d-side-r" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="h3d-board" style={{ "--row": i } as CSSProperties}>
                  <div className="h3d-board-top" />
                  <div className="h3d-board-edge" />
                </div>
              ))}
              {ITEMS.map((kind, i) => (
                <div
                  key={kind}
                  className={`h3d-item h3d-item-${kind}`}
                  style={{ "--i": i, "--row": i < 3 ? 0 : 1, "--col": i % 3 } as CSSProperties}
                >
                  <ItemArt kind={kind} />
                  <span className="h3d-frame">
                    <b>{i + 1}</b>
                  </span>
                </div>
              ))}
            </div>

            <div className="h3d-chip">
              <span className="h3d-spark" />
              {found}
            </div>

            {/* Телефон с готовой витриной перед полкой. */}
            <div className="h3d-phone">
              <div className="h3d-screen">
                <div className="h3d-screen-head">
                  <span className="h3d-avatar" />
                  <span>{shop}</span>
                </div>
                <div className="h3d-tiles">
                  {ITEMS.slice(0, 4).map((kind, i) => (
                    <div key={kind} className="h3d-tile" style={{ "--i": i } as CSSProperties}>
                      <div className="h3d-tile-art">
                        <ItemArt kind={kind} />
                      </div>
                      <span className="h3d-line" />
                      <span className="h3d-price">{prices[i]}</span>
                    </div>
                  ))}
                </div>
                <div className="h3d-cart">{cart}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
