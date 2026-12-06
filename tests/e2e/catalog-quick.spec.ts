import { test, expect } from "@playwright/test";
import { adminClient, cleanupUser, loginAs, seedShop } from "./helpers";

const admin = adminClient();
const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

test("быстрые правки каталога: цена, дубликат, групповые действия и размеры", async ({ page, request }) => {
  const s = stamp();
  const email = `quick-${s}@example.test`;
  const { shopId, products } = await seedShop(admin, { email, slug: `quick-${s}`, products: [{ title: "Платье", price: 10000 }, { title: "Футболка", price: 5000 }, { title: "Юбка", price: 7000 }] });
  const sized = await admin.from("products").insert({ shop_id: shopId, title: "Куртка", price: 20000, sort: 3, variants: [{ id: "s1", title: "S", price: 20000 }, { id: "m1", title: "M", price: 20000, in_stock: false }] }).select("id").single();
  expect(sized.error).toBeNull();
  const row = (title: string) => admin.from("products").select("id,price,is_hidden,in_stock,title,price_needs_review").eq("shop_id", shopId).eq("title", title).single();
  try {
    await loginAs(page, request, email);
    await page.goto("/dashboard");

    // Размеры в списке: недоступный помечен.
    const jacket = page.locator("li[data-product-id]").filter({ hasText: "Куртка" });
    await expect(jacket.getByText("S", { exact: true })).toBeVisible();
    await expect(jacket.getByText("нет в наличии")).toHaveCount(1);
    // У товара с размерами быстрой цены нет.
    await jacket.getByText("Действия с товаром").click();
    await expect(jacket.getByLabel(/Цена, ₸/)).toHaveCount(0);

    // Быстрая цена.
    const dress = page.locator("li[data-product-id]").filter({ hasText: "Платье" });
    await dress.getByText("Действия с товаром").click();
    await dress.getByLabel(/Цена, ₸: Платье/).fill("12500");
    await dress.getByRole("button", { name: "Сохранить цену" }).click();
    await expect.poll(async () => (await row("Платье")).data?.price).toBe(12500);

    // Дубликат: скрытый черновик, открывается карточка копии.
    await dress.getByRole("button", { name: /Дублировать/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/products\/[0-9a-f-]+\/edit/);
    const copy = await row("Платье (копия)");
    expect(copy.data?.is_hidden).toBe(true);
    expect(copy.data?.price).toBe(12500);

    // Групповые действия.
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Выбрать несколько" }).click();
    await page.getByLabel("Выбрать: Футболка").check();
    await page.getByLabel("Выбрать: Юбка").check();
    await page.getByRole("button", { name: "Скрыть", exact: true }).click();
    await expect.poll(async () => [(await row("Футболка")).data?.is_hidden, (await row("Юбка")).data?.is_hidden]).toEqual([true, true]);

    await page.getByRole("button", { name: "Выбрать несколько" }).click();
    await page.getByLabel("Выбрать: Юбка").check();
    await page.getByRole("group", { name: "Действия с выбранными" }).getByRole("button", { name: "Нет в наличии", exact: true }).click();
    await expect.poll(async () => (await row("Юбка")).data?.in_stock).toBe(false);
    expect((await row("Футболка")).data?.in_stock).toBe(true);
    expect(products.length).toBe(3);
  } finally {
    await cleanupUser(admin, email);
  }
});
