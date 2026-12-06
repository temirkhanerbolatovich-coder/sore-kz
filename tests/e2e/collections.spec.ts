import { test, expect } from "@playwright/test";
import { adminClient, cleanupUser, loginAs, seedShop } from "./helpers";

const admin = adminClient();
const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

test("подборка: создаётся из выбранных товаров, открывается по ссылке и удаляется", async ({ page, request, browser }) => {
  const s = stamp();
  const email = `coll-${s}@example.test`;
  const slug = `coll-${s}`;
  const { shopId } = await seedShop(admin, { email, slug, products: [{ title: "Платье", price: 10000 }, { title: "Футболка", price: 5000 }, { title: "Юбка", price: 7000 }] });
  await seedShop(admin, { email: `coll-o-${s}@example.test`, slug: `coll-o-${s}`, products: [{ title: "Чужой", price: 1 }] });
  try {
    await loginAs(page, request, email);
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Выбрать несколько" }).click();
    await page.getByLabel("Выбрать: Платье").check();
    await page.getByLabel("Выбрать: Юбка").check();
    await page.getByRole("button", { name: "Создать подборку" }).click();
    await page.getByLabel("Название подборки").fill("Новинки");
    await page.getByRole("button", { name: /^Создать \(2\)/ }).click();
    await expect(page.getByText("Подборка создана: Новинки")).toBeVisible();
    await expect(page.getByRole("link", { name: "Отправить в WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);

    const { data: collection } = await admin.from("collections").select("code,title,product_ids").eq("shop_id", shopId).single();
    expect(collection?.title).toBe("Новинки");
    expect(collection?.product_ids).toHaveLength(2);

    // Покупатель открывает ссылку: только выбранные товары и ссылка на весь каталог.
    const buyer = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await buyer.goto(`/${slug}/c/${collection!.code}`);
    await expect(buyer.getByRole("heading", { name: "Подборка: Новинки" })).toBeVisible();
    await expect(buyer.getByText("Платье", { exact: true })).toBeVisible();
    await expect(buyer.getByText("Юбка", { exact: true })).toBeVisible();
    await expect(buyer.getByText("Футболка", { exact: true })).toHaveCount(0);
    await expect(buyer.getByRole("link", { name: "Весь каталог" })).toHaveAttribute("href", `/${slug}`);
    await buyer.goto(`/${slug}/c/${collection!.code}?lang=kz`);
    await expect(buyer.getByRole("heading", { name: "Топтама: Новинки" })).toBeVisible();

    // Чужой адрес с этим кодом и неверный код — 404.
    expect((await request.get(`/coll-o-${s}/c/${collection!.code}`)).status()).toBe(404);
    expect((await request.get(`/${slug}/c/0000000000`)).status()).toBe(404);

    await page.goto("/dashboard/collections");
    await expect(page.getByText("Новинки", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Удалить подборку" }).click();
    await page.getByRole("button", { name: "Удалить", exact: true }).click();
    await expect.poll(async () => (await admin.from("collections").select("id").eq("shop_id", shopId)).data?.length).toBe(0);
    expect((await request.get(`/${slug}/c/${collection!.code}`)).status()).toBe(404);
  } finally {
    await cleanupUser(admin, email);
    await cleanupUser(admin, `coll-o-${s}@example.test`);
  }
});
