import { expect, test } from "./fixtures";
import { SLUG } from "./helpers";

// Only meaningful when the server runs with DEMO_MODE="true" (as in CI).
test.skip(process.env.DEMO_MODE !== "true", "demo mode is off");

test("visitors reach the kitchen panel in one click", async ({ page }) => {
  await page.goto(`/${SLUG}`);
  await expect(
    page.getByText("Este é um projeto de demonstração"),
  ).toBeVisible();
  await page.getByRole("link", { name: "Painel da loja" }).click();
  await page
    .getByRole("button", { name: "Entrar com a conta de demonstração" })
    .click();
  await page.waitForURL(`**/${SLUG}/admin`);
  await expect(
    page.getByRole("heading", { name: "Pedidos", exact: true }),
  ).toBeVisible();
});

test("checkout can be filled with test data", async ({ page }) => {
  await page.goto(`/${SLUG}/menu?consumptionMethod=TAKEAWAY`);
  await page.getByRole("link", { name: /Açaí do teu jeito/ }).click();
  await page.getByRole("button", { name: /Adicionar ·/ }).click();
  await page.getByRole("button", { name: "Finalizar pedido" }).click();

  await expect(page.getByText("4242 4242 4242 4242")).toBeVisible();
  await page
    .getByRole("button", { name: "Preencher com dados de teste" })
    .click();
  await expect(page.getByLabel("Teu nome")).toHaveValue("Visitante");
  await expect(page.getByLabel("Teu WhatsApp")).toHaveValue(
    /^\(55\) 99999-\d{4}$/,
  );
  // A valid number means no validation error after submitting.
  await page.getByRole("button", { name: "Finalizar", exact: true }).click();
  await expect(page.getByText(/Número inválido/)).toHaveCount(0);
});
