import type { Page } from "@playwright/test";

import { generateTestPhone } from "../../src/lib/phone";

export const SLUG = "kisabor";
export const ADMIN_STATE = "test-results/.auth/admin.json";

export const loginAsAdmin = async (page: Page) => {
  await page.goto(`/${SLUG}/admin/login`);
  await page.getByLabel("E-mail").fill("demo@kisabor.com");
  await page.getByLabel("Senha").fill("kisabor123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(`**/${SLUG}/admin`);
};

// A different number per run, so each test only sees its own orders.
export const randomPhone = () => generateTestPhone();
