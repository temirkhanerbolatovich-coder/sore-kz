import { test, expect } from "@playwright/test";

/**
 * Регрессии формы входа:
 * - сообщение об ошибке раньше забирало фокус при каждой перерисовке, и ввод почты обрывался после первой буквы;
 * - сообщение, показанное до смены языка, оставалось по-русски после переключения на KZ.
 */
test("форма входа с ошибкой: почта вводится целиком, сообщение переводится на казахский", async ({ page }) => {
  await page.goto("/login?error=1");
  await page.waitForLoadState("networkidle");
  const alert = page.locator("form p[role=alert]");
  await expect(alert).toHaveText("Ссылка устарела или уже использована. Запросите новую.");

  const email = page.getByLabel("Электронная почта");
  await email.click();
  await email.pressSequentially("seller@example.test");
  await expect(email).toHaveValue("seller@example.test");
  await expect(email).toBeFocused();

  await page.getByRole("button", { name: "KZ" }).click();
  await expect(alert).toHaveText("Сілтеменің мерзімі өтті немесе ол қолданылған. Жаңасын сұраңыз.");
});
