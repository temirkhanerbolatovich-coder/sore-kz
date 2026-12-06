import { test, expect } from "@playwright/test";
import { adminClient, cleanupUser, loginAs, seedShop } from "./helpers";

const admin = adminClient();
const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

test("кабинет показывает один следующий шаг: товар, просмотр витрины, копирование ссылки", async ({ page, request, context }) => {
  const s = stamp();
  const email = `steps-${s}@example.test`;
  const slug = `steps-${s}`;
  const { shopId } = await seedShop(admin, { email, slug });
  const card = page.getByRole("region", { name: "Следующий шаг" });
  try {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await loginAs(page, request, email);
    await page.goto("/dashboard");
    await expect(card.getByText("Покажите первый товар на витрине").first()).toBeVisible();
    await expect(card.getByRole("link", { name: "Добавить товар" })).toHaveAttribute("href", "/dashboard/products/new");

    // Появился товар: следующий шаг — посмотреть витрину.
    await admin.from("products").insert({ shop_id: shopId, title: "Торт", price: 5000 });
    await page.goto("/dashboard");
    await expect(card.getByText("Посмотрите витрину глазами покупателя").first()).toBeVisible();
    const popup = page.waitForEvent("popup");
    await card.getByRole("link", { name: "Открыть витрину" }).click();
    await (await popup).close();

    // Просмотр засчитан, дальше — копирование ссылки.
    await expect(card.getByText("Скопируйте ссылку и отправьте покупателям").first()).toBeVisible();
    await card.getByRole("button", { name: "Скопировать ссылку" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`/${slug}`);

    // Остальные шаги (логотип, описание) видны в списке; сделанные отмечены.
    await expect(card.getByText("Добавьте логотип и описание").first()).toBeVisible();
    await card.getByText("Все шаги").click();
    await expect(card.getByText("Посмотрите витрину глазами покупателя — сделано")).toBeAttached();
    await expect(card.getByText("Скопируйте ссылку и отправьте покупателям — сделано")).toBeAttached();
  } finally {
    await cleanupUser(admin, email);
  }
});
