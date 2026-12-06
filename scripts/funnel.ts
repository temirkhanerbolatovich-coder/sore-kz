/**
 * Воронка продавцов: сколько магазинов дошло до каждого шага. Без отдельных событий: всё считается по базе.
 *
 *   npm run funnel                      локальная база
 *   npm run funnel -- --allow-remote    облачная база (ключ service_role берётся из окружения)
 *   npm run funnel -- --allow-remote --list   ещё и построчно по магазинам (адреса, без имён и телефонов)
 *
 * Считаем видимые товары и отдельно активность за 30 дней: просмотры, нажатия, неотменённые
 * заявки и выполненные заказы. Демо-магазины (адреса demo и demo-*) не считаются.
 * Окружение: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loadEnvConfig } from "@next/env";
import { isDemoSlug } from "../src/lib/slug";

loadEnvConfig(process.cwd());

const PAGE = 1000;
const ACTIVITY_DAYS = 30;

async function allRows<T>(admin: SupabaseClient, table: string, columns: string, since?: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const query = admin.from(table).select(columns).order("id").range(from, from + PAGE - 1);
    const { data, error } = await (since ? query.gte("created_at", since) : query);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}

const pct = (n: number, base: number) => (base ? `${Math.round((n / base) * 100)}%` : "—");

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY.");
  const local = /^http:\/\/(localhost|127\.0\.0\.1):/.test(url);
  if (!local && !process.argv.includes("--allow-remote")) throw new Error("База не локальная. Для облака добавьте --allow-remote осознанно.");
  const admin = createClient(url, key, { auth: { persistSession: false } });

  const since = new Date(Date.now() - ACTIVITY_DAYS * 86_400_000).toISOString();
  const shops = (await allRows<{ id: string; slug: string; created_at: string }>(admin, "shops", "id,slug,created_at")).filter((s) => !isDemoSlug(s.slug));
  const products = await allRows<{ shop_id: string; created_at: string; is_hidden: boolean }>(admin, "products", "shop_id,created_at,is_hidden");
  const events = await allRows<{ shop_id: string; type: string }>(admin, "events", "shop_id,type", since);
  const orders = await allRows<{ shop_id: string; status: string }>(admin, "orders", "shop_id,status", since);

  const productsBy = new Map<string, { count: number; first: number }>();
  for (const p of products) {
    const cur = productsBy.get(p.shop_id) ?? { count: 0, first: Infinity };
    if (!p.is_hidden) cur.count += 1;
    cur.first = Math.min(cur.first, Date.parse(p.created_at));
    productsBy.set(p.shop_id, cur);
  }
  const countBy = (rows: { shop_id: string }[]) => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.shop_id, (m.get(r.shop_id) ?? 0) + 1);
    return m;
  };
  const views = countBy(events.filter((e) => e.type === "view"));
  const clicks = countBy(events.filter((e) => e.type === "order_click"));
  const requests = countBy(orders.filter((o) => o.status !== "cancelled"));
  const confirmed = countBy(orders.filter((o) => o.status === "confirmed" || o.status === "done"));
  const completed = countBy(orders.filter((o) => o.status === "done"));

  const steps = [
    { name: "Магазин создан", ok: () => true },
    { name: "Есть хотя бы 1 товар", ok: (id: string) => (productsBy.get(id)?.count ?? 0) >= 1 },
    { name: "Есть 5 и больше товаров", ok: (id: string) => (productsBy.get(id)?.count ?? 0) >= 5 },
    { name: "Есть просмотры витрины", ok: (id: string) => (views.get(id) ?? 0) >= 1 },
    { name: "Есть нажатия «Заказать» или «Узнать цену»", ok: (id: string) => (clicks.get(id) ?? 0) >= 1 },
    { name: "Есть неотменённые заявки", ok: (id: string) => (requests.get(id) ?? 0) >= 1 },
    { name: "Есть заявки, подтверждённые продавцом", ok: (id: string) => (confirmed.get(id) ?? 0) >= 1 },
    { name: "Есть заказы со статусом «Выполнен»", ok: (id: string) => (completed.get(id) ?? 0) >= 1 },
  ];

  console.log(`Показатели продавцов (без демо), магазинов: ${shops.length}. Активность за ${ACTIVITY_DAYS} дней.\n`);
  // Order records may exist without a recorded view, so count each signal independently.
  for (const step of steps) {
    const n = shops.filter((s) => step.ok(s.id)).length;
    console.log(`${step.name.padEnd(46)} ${String(n).padStart(4)}   от всех: ${pct(n, shops.length).padStart(4)}`);
  }

  // Время от создания магазина до первого товара: показывает, насколько быстро продавец получает ценность.
  const minutes = shops
    .map((s) => ((productsBy.get(s.id)?.first ?? Infinity) - Date.parse(s.created_at)) / 60_000)
    .filter((m) => Number.isFinite(m) && m >= 0)
    .sort((a, b) => a - b);
  if (minutes.length) console.log(`\nОт создания магазина до первого товара: медиана ${Math.round(minutes[Math.floor(minutes.length / 2)])} мин, быстрее всех ${Math.round(minutes[0])} мин.`);

  if (process.argv.includes("--list")) {
    console.log("\nПо магазинам (адрес: видимых товаров / просмотров / нажатий / неотменённых заявок / выполненных заказов):");
    for (const s of shops) console.log(`  ${s.slug}: ${productsBy.get(s.id)?.count ?? 0} / ${views.get(s.id) ?? 0} / ${clicks.get(s.id) ?? 0} / ${requests.get(s.id) ?? 0} / ${completed.get(s.id) ?? 0}`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
