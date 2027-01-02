import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

// The home page opens with a short intro (a cup filling with açaí). The tests
// mark it as already seen, like a returning visitor; tests/e2e/intro.spec.ts
// covers the intro itself.
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.addInitScript(() =>
      window.sessionStorage.setItem("kisabor:intro", "1"),
    );
    await provide(page);
  },
});
