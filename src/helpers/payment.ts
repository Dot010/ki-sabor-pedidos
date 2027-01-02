import { OrderStatus, PaymentMethod } from "@prisma/client";

export type CashCurrency = "BRL" | "UYU";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  ONLINE: "Pago online",
  CASH: "Dinheiro na entrega",
  CARD_ON_DELIVERY: "Maquininha na entrega",
};

// The total in pesos uruguayos, rounded up to whole pesos (nobody hands over
// centésimos). `rate` is pesos per real times 100; the result is times 100.
export const toPesos = (totalCents: number, rate: number) =>
  Math.ceil((totalCents * rate) / 10_000) * 100;

// "$U 266" for pesos (whole amounts); reais use formatCurrency.
export const formatPesos = (amount: number) =>
  `$U ${Math.round(amount / 100).toLocaleString("es-UY")}`;

// Typed money ("50", "50,00", "R$ 50") to cents, or null if it isn't money.
export const parseMoney = (typed: string) => {
  const cleaned = typed.replace(/[^\d,.]/g, "").replace(",", ".");
  if (!cleaned) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
};

// Orders paid to the courier go straight to the kitchen, so for them the
// "confirmed" status means "received", not "paid".
export const statusLabelFor = (
  status: OrderStatus,
  paymentMethod: PaymentMethod,
  fallback: string,
) =>
  paymentMethod !== "ONLINE" && status === "PAYMENT_CONFIRMED"
    ? "Pedido recebido"
    : fallback;
