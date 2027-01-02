import { describe, expect, it } from "vitest";

import {
  formatPesos,
  parseMoney,
  statusLabelFor,
  toPesos,
} from "@/helpers/payment";

describe("toPesos", () => {
  it("converts at the shop's rate and rounds up to whole pesos", () => {
    // R$ 35,00 at $U 7,20 = $U 252
    expect(toPesos(3500, 720)).toBe(25_200);
    // R$ 33,00 at $U 7,25 = $U 239,25, rounded up to $U 240
    expect(toPesos(3300, 725)).toBe(24_000);
  });
});

describe("formatPesos", () => {
  it("shows whole pesos with the $U sign", () => {
    expect(formatPesos(25_200)).toBe("$U 252");
    expect(formatPesos(120_000)).toBe("$U 1.200");
  });
});

describe("parseMoney", () => {
  it("reads what people type", () => {
    expect(parseMoney("50")).toBe(5000);
    expect(parseMoney("50,00")).toBe(5000);
    expect(parseMoney("R$ 7,50")).toBe(750);
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
  });
});

describe("statusLabelFor", () => {
  it("says 'received' instead of 'paid' for pay-on-delivery orders", () => {
    expect(
      statusLabelFor("PAYMENT_CONFIRMED", "CASH", "Pagamento confirmado"),
    ).toBe("Pedido recebido");
    expect(
      statusLabelFor("PAYMENT_CONFIRMED", "ONLINE", "Pagamento confirmado"),
    ).toBe("Pagamento confirmado");
    expect(statusLabelFor("READY", "CASH", "Pronto")).toBe("Pronto");
  });
});
