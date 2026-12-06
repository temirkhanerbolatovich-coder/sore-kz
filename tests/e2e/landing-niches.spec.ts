import { test, expect } from "@playwright/test";

test("лендинг: три демо по нишам со счётчиком и казахская версия", async ({ page }) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: "Посмотрите, как это будет у вас" });
  const links = section.getByRole("link");
  await expect(links).toHaveCount(3);
  await expect(links.nth(0)).toHaveAttribute("href", "/demo-moda-sana");
  await expect(links.nth(1)).toHaveAttribute("href", "/demo-bauyrsak");
  await expect(links.nth(2)).toHaveAttribute("href", "/demo-taza-uy");
  await expect(links.nth(2)).toHaveAttribute("data-umami-event-niche", "services");

  await page.goto("/?lang=kz");
  const kz = page.getByRole("region", { name: "Сізде қалай болатынын қараңыз" });
  await expect(kz.getByRole("link").first()).toHaveAttribute("href", "/demo-moda-sana?lang=kz");
});
