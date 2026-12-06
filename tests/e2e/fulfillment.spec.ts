import { test, expect, type Page } from "@playwright/test";
import { adminClient, cleanupUser, loginAs, seedShop } from "./helpers";

const admin = adminClient();
const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

async function openCart(page: Page, slug: string) {
  await page.goto(`/${slug}`);
  await page.getByRole("listitem").filter({ hasText: "Товар" }).getByRole("button", { name: "В корзину", exact: true }).click();
  await page.getByRole("link", { name: /Корзина/ }).click();
  await expect(page.getByLabel("Имя", { exact: true })).toBeVisible();
}

test("продавец задаёт способы получения, покупатель видит условия до адреса", async ({ page, request, browser }) => {
  const s = stamp();
  const email = `fulfil-${s}@example.test`;
  const slug = `fulfil-${s}`;
  await seedShop(admin, { email, slug, products: [{ title: "Товар", price: 1000 }] });
  try {
    await loginAs(page, request, email);
    await page.goto("/dashboard/settings");
    await page.locator("#shop-address").fill("Астана, левый берег");
    await page.locator("#delivery_fee").fill("1500");
    await page.getByRole("button", { name: "Сохранить настройки" }).click();
    await expect.poll(async () => (await admin.from("shops").select("delivery_fee").eq("slug", slug).single()).data?.delivery_fee).toBe(1500);

    const buyer = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await openCart(buyer, slug);
    const note = buyer.getByTestId("fulfillment-note");
    await expect(note).toContainText("Стоимость доставки: 1 500 ₸");
    await expect(buyer.getByLabel("Адрес", { exact: true })).toBeVisible();
    await buyer.getByRole("button", { name: "Самовывоз", exact: true }).click();
    await expect(note).toContainText("Адрес самовывоза: Астана, левый берег");
    await expect(buyer.getByLabel("Адрес", { exact: true })).toHaveCount(0);

    // Доставку выключили: остаётся только самовывоз, переключателя нет.
    await page.locator('input[name="delivery_enabled"]').uncheck();
    await page.getByRole("button", { name: "Сохранить настройки" }).click();
    await expect.poll(async () => (await admin.from("shops").select("delivery_enabled").eq("slug", slug).single()).data?.delivery_enabled).toBe(false);
    await buyer.goto(`/${slug}/cart`);
    await expect(buyer.getByText("Продавец отдаёт заказы только самовывозом.")).toBeVisible();
    await expect(buyer.getByRole("button", { name: "Доставка", exact: true })).toHaveCount(0);
    await expect(buyer.getByLabel("Адрес", { exact: true })).toHaveCount(0);

    // Нельзя отключить оба способа.
    await page.locator('input[name="pickup_enabled"]').uncheck();
    await page.getByRole("button", { name: "Сохранить настройки" }).click();
    await expect(page.getByText("Включите хотя бы один способ получения")).toBeVisible();
  } finally {
    await cleanupUser(admin, email);
  }
});
