import { test, expect } from "@playwright/test";

/** Регрессия: после выбора KZ ссылка RU вела на «/», а язык главной брался из куки, и страница оставалась на казахском. */
test("главная: переключение KZ → RU → KZ работает и запоминается", async ({ page }) => {
  await page.goto("/?lang=kz");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Сіздің сөреңіз интернетте — тікелей телефоннан");

  await page.getByRole("link", { name: "RU", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ваша полка в интернете, прямо с телефона");
  await expect(page.getByRole("link", { name: "RU", exact: true })).toHaveAttribute("aria-current", "true");

  // Без параметра главная открывается на последнем выбранном языке.
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ваша полка в интернете, прямо с телефона");

  await page.getByRole("link", { name: "KZ", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Сіздің сөреңіз интернетте — тікелей телефоннан");
});
