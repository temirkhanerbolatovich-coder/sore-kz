import { test, expect } from "@playwright/test";
import { adminClient, cleanupUser, loginAs, seedShop } from "./helpers";

const admin = adminClient();
const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

test("продавец подтверждает заявку, покупатель видит статус, затем заказ выполняется", async ({ page, request, context }) => {
  const s = stamp();
  const email = `confirm-${s}@example.test`;
  const { shopId } = await seedShop(admin, { email, slug: `confirm-${s}` });
  const { error } = await admin.from("orders").insert({
    number: 1,
    shop_id: shopId,
    items: [{ id: "00000000-0000-4000-8000-000000000001", title: "Торт", qty: 1, price: 5000 }],
    total: 5000,
    customer_name: "Айгерим",
    customer_phone: "77015550101",
    address: "Самовывоз",
  });
  expect(error).toBeNull();
  const { data: row } = await admin.from("orders").select("public_code").eq("shop_id", shopId).single();
  const code = row!.public_code as string;
  try {
    const buyer = await context.newPage();
    await buyer.goto(`/o/${code}`);
    await expect(buyer.getByText("Ожидает подтверждения").first()).toBeVisible();

    await loginAs(page, request, email);
    await page.goto("/dashboard/orders?status=all");
    await page.getByRole("button", { name: "Подтвердить", exact: true }).click();
    await expect(page.getByText("Подтверждён", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Подтвердить", exact: true })).toHaveCount(0);

    await buyer.reload();
    await expect(buyer.getByText("Подтверждён продавцом").first()).toBeVisible();

    await page.getByRole("button", { name: "Выполнен", exact: true }).click();
    await expect(page.getByText("Выполнен", { exact: true }).first()).toBeVisible();
    const { data: done } = await admin.from("orders").select("status").eq("shop_id", shopId).single();
    expect(done?.status).toBe("done");
  } finally {
    await cleanupUser(admin, email);
  }
});
