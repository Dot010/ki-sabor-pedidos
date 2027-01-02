import type { Page } from "@playwright/test";
import Stripe from "stripe";

import { expect, test } from "./fixtures";
import { ADMIN_STATE, randomPhone, SLUG } from "./helpers";

// Must match STRIPE_WEBHOOK_SECRET_KEY on the server under test.
const WEBHOOK_SECRET =
  process.env.STRIPE_WEBHOOK_SECRET_KEY ?? "whsec_e2e_local_secret";

// Sends the event Stripe would send after a successful payment.
const confirmPayment = async (page: Page, orderId: number) => {
  const payload = JSON.stringify({
    id: `evt_e2e_${orderId}`,
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: `cs_e2e_${orderId}`,
        object: "checkout.session",
        payment_status: "paid",
        metadata: { orderId: String(orderId) },
      },
    },
  });
  const signature = new Stripe(
    "sk_test_unused",
  ).webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
  const response = await page.request.post("/api/webhooks/stripe", {
    data: payload,
    headers: {
      "content-type": "application/json",
      "stripe-signature": signature,
    },
  });
  expect(response.ok()).toBe(true);
};

test("a customer builds an açaí, pays and picks it up", async ({
  page,
  browser,
}) => {
  const phone = randomPhone();

  // Customer: build the açaí.
  await page.goto(`/${SLUG}`);
  await page.getByRole("link", { name: /Retirar na loja/ }).click();
  await page.getByRole("link", { name: /Açaí do teu jeito/ }).click();

  await page.getByRole("button", { name: /700 ml/ }).click();
  await page.getByRole("button", { name: /Morango/ }).click();
  await page.getByRole("button", { name: /Kiwi/ }).click();
  await page.getByPlaceholder(/granola à parte/).fill("Bem gelado");
  // R$ 12,00 + 700 ml R$ 16,00 + morango R$ 4,00 + kiwi R$ 4,00
  await page.getByRole("button", { name: /Adicionar · R\$\s36,00/ }).click();

  // Checkout. Stripe isn't reachable from the tests, so the order is created
  // and stays pending; the payment is confirmed below through the webhook.
  await page.getByRole("button", { name: "Finalizar pedido" }).click();
  await page.getByLabel("Teu nome").fill("Cliente Teste");
  await page.getByLabel("Teu WhatsApp").fill(phone);
  await page.getByRole("button", { name: "Finalizar", exact: true }).click();
  await expect(
    page.getByText(/Não foi possível iniciar o pagamento/),
  ).toBeVisible({
    timeout: 30_000,
  });

  await page.goto(`/${SLUG}/orders`);
  const card = page.getByRole("article").first();
  await expect(card.getByText("Aguardando pagamento")).toBeVisible();
  await expect(card).toContainText("Açaí do teu jeito");
  await expect(card).toContainText("700 ml, Morango, Kiwi");
  await expect(card).toContainText("Bem gelado");
  const orderId = Number(
    (await card.getByText(/Pedido #\d+/).textContent())?.match(/#(\d+)/)?.[1],
  );
  expect(orderId).toBeGreaterThan(0);

  // Stripe confirms the payment (twice, as it may retry: must be harmless).
  await confirmPayment(page, orderId);
  await confirmPayment(page, orderId);
  await page.reload();
  await expect(card.getByText("Pagamento confirmado")).toBeVisible();

  // Kitchen: move the order along the board.
  const admin = await browser.newContext({ storageState: ADMIN_STATE });
  const kitchen = await admin.newPage();
  await kitchen.goto(`/${SLUG}/admin`);
  const ticket = (column: string) =>
    kitchen
      .getByRole("region", { name: column })
      .getByRole("article")
      .filter({ hasText: `#${orderId}` });

  await expect(ticket("Novos pedidos")).toContainText("Obs.: Bem gelado");
  await ticket("Novos pedidos")
    .getByRole("button", { name: "Iniciar preparo" })
    .click();
  await ticket("Em preparo")
    .getByRole("button", { name: "Marcar como pronto" })
    .click();
  await expect(ticket("Prontos")).toBeVisible();

  // The TV at the counter calls the number.
  await kitchen.goto(`/${SLUG}/telao`);
  await expect(
    kitchen.getByText(String(orderId), { exact: true }),
  ).toBeVisible();
  await admin.close();

  // Customer sees it's ready.
  await page.reload();
  await expect(card.getByText("Pronto para retirar")).toBeVisible();
  await expect(card).toContainText("Teu pedido está pronto!");
});

test("a delivery order carries the address to the kitchen only", async ({
  page,
  browser,
}) => {
  await page.goto(`/${SLUG}`);
  await page.getByRole("link", { name: /Delivery/ }).click();
  await page.getByRole("link", { name: /Açaí do teu jeito/ }).click();
  await page.getByRole("button", { name: /700 ml/ }).click();
  // R$ 12,00 + 700 ml R$ 16,00 = R$ 28,00, above the R$ 20,00 minimum.
  await page.getByRole("button", { name: /Adicionar · R\$\s28,00/ }).click();

  await page.getByRole("button", { name: "Finalizar pedido" }).click();
  await page.getByLabel("Teu nome").fill("Cliente Rivera");
  await page.getByLabel("País do número").selectOption("UY");
  await page.getByLabel("Teu WhatsApp").fill("099 123 456");
  await page.getByLabel("Bairro").selectOption({ label: "Centro · R$ 7,00" });
  await page.getByLabel("Rua e número").fill("Sarandí 555");
  await page.getByLabel("Referência (opcional)").fill("Frente à praça");
  // Subtotal R$ 28,00 + Centro (Rivera) R$ 7,00.
  await expect(page.getByText("R$ 35,00")).toBeVisible();
  await page.getByRole("button", { name: "Finalizar", exact: true }).click();
  await expect(
    page.getByText(/Não foi possível iniciar o pagamento/),
  ).toBeVisible({ timeout: 30_000 });

  // The customer sees the bairro and the fee, but never the address.
  await page.goto(`/${SLUG}/orders`);
  const card = page.getByRole("article").first();
  await expect(card).toContainText("Delivery · Centro");
  await expect(card).toContainText("Taxa de entrega");
  await expect(card).toContainText("R$ 35,00");
  await expect(page.getByText("Sarandí 555")).toHaveCount(0);
  const orderId = Number(
    (await card.getByText(/Pedido #\d+/).textContent())?.match(/#(\d+)/)?.[1],
  );
  await confirmPayment(page, orderId);

  // The kitchen gets the address and the customer's WhatsApp.
  const admin = await browser.newContext({ storageState: ADMIN_STATE });
  const kitchen = await admin.newPage();
  await kitchen.goto(`/${SLUG}/admin`);
  const ticket = kitchen
    .getByRole("region", { name: "Novos pedidos" })
    .getByRole("article")
    .filter({ hasText: `#${orderId}` });
  await expect(ticket).toContainText("Sarandí 555");
  await expect(ticket).toContainText("Centro · Rivera · Frente à praça");
  await expect(ticket).toContainText("+598 99 123 456");
  await expect(ticket).toContainText("Pago online, não cobrar");
  await expect(
    ticket.getByRole("link", { name: "Abrir no mapa" }),
  ).toHaveAttribute("href", /google\.com\/maps.*Sarand%C3%AD%20555.*Uruguay/);
  await expect(ticket.getByRole("link", { name: "WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/59899123456\?text=/,
  );

  // It goes through the kitchen and out with the courier.
  const inColumn = (column: string) =>
    kitchen
      .getByRole("region", { name: column })
      .getByRole("article")
      .filter({ hasText: `#${orderId}` });
  await ticket.getByRole("button", { name: "Iniciar preparo" }).click();
  await inColumn("Em preparo")
    .getByRole("button", { name: "Marcar como pronto" })
    .click();
  await inColumn("Prontos")
    .getByRole("button", { name: "Saiu pra entrega" })
    .click();
  await expect(inColumn("Saiu pra entrega")).toBeVisible();

  // Delivery orders are not called on the counter TV.
  await kitchen.goto(`/${SLUG}/telao`);
  await expect(kitchen.getByText(String(orderId), { exact: true })).toHaveCount(
    0,
  );
  await admin.close();

  // The customer sees it's on the way.
  await page.reload();
  await expect(card).toContainText("Teu pedido saiu pra entrega");
});

test("a delivery paid in pesos goes straight to the kitchen", async ({
  page,
  browser,
}) => {
  await page.goto(`/${SLUG}/menu?consumptionMethod=DELIVERY`);
  await page.getByRole("link", { name: /Açaí do teu jeito/ }).click();
  await page.getByRole("button", { name: /700 ml/ }).click();
  await page.getByRole("button", { name: /Adicionar · R\$\s28,00/ }).click();

  await page.getByRole("button", { name: "Finalizar pedido" }).click();
  await page.getByLabel("Teu nome").fill("Cliente Pesos");
  await page.getByLabel("País do número").selectOption("UY");
  await page.getByLabel("Teu WhatsApp").fill("098 765 432");
  await page.getByLabel("Bairro").selectOption({ label: "Centro · R$ 7,00" });
  await page.getByLabel("Rua e número").fill("Agraciada 1200");
  // R$ 35,00 at the example rate of $U 7,20 = $U 252.
  await page.locator("label", { hasText: "Dinheiro" }).click();
  await page.locator("label", { hasText: "Pesos" }).click();
  await expect(page.getByRole("radio", { name: /Pesos/ })).toBeChecked();
  await page.getByLabel("Troco pra quanto? (opcional)").fill("200");
  await page.getByRole("button", { name: "Finalizar", exact: true }).click();
  await expect(page.getByText("Tem que ser mais que o total")).toBeVisible();
  await page.getByLabel("Troco pra quanto? (opcional)").fill("500");
  await page.getByRole("button", { name: "Finalizar", exact: true }).click();

  // No Stripe step: the customer lands on the order, already received.
  await page.waitForURL(`**/${SLUG}/orders`);
  const card = page.getByRole("article").first();
  await expect(card).toContainText("Pedido recebido");
  await expect(card).toContainText("Dinheiro na entrega: $U 252");
  await expect(card).toContainText("troco pra $U 500");
  const orderId = Number(
    (await card.getByText(/Pedido #\d+/).textContent())?.match(/#(\d+)/)?.[1],
  );

  // The kitchen knows how much to charge and how much change to take.
  const admin = await browser.newContext({ storageState: ADMIN_STATE });
  const kitchen = await admin.newPage();
  await kitchen.goto(`/${SLUG}/admin`);
  await expect(
    kitchen
      .getByRole("region", { name: "Novos pedidos" })
      .getByRole("article")
      .filter({ hasText: `#${orderId}` }),
  ).toContainText(
    "Cobrar em dinheiro: $U 252 · troco pra $U 500 (levar $U 248)",
  );
  await admin.close();
});

test("the webhook rejects unsigned requests", async ({ request }) => {
  const response = await request.post("/api/webhooks/stripe", {
    data: { type: "checkout.session.completed" },
    headers: { "stripe-signature": "t=1,v1=forged" },
  });
  expect(response.status()).toBe(400);
});
