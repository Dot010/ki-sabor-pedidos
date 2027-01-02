import { expect, test } from "@playwright/test";

import { SLUG } from "./helpers";

test("the intro fills the cup and can be skipped", async ({ page }) => {
  await page.goto(`/${SLUG}`);
  const intro = page.getByRole("status", { name: "Carregando o cardápio" });
  await expect(intro).toBeVisible();
  await page.getByRole("button", { name: "Pular introdução" }).click();
  await expect(intro).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Teu açaí, do teu jeito." }),
  ).toBeVisible();

  // Once seen, it doesn't come back during the same visit.
  await page.reload();
  await expect(intro).toBeHidden();
});

test("without motion there is no intro", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(`/${SLUG}`);
  await expect(
    page.getByRole("status", { name: "Carregando o cardápio" }),
  ).toHaveCount(0);
  await context.close();
});
