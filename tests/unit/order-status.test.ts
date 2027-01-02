import { describe, expect, it } from "vitest";

import { nextOrderStatus } from "@/helpers/order-status";

describe("nextOrderStatus", () => {
  it("hands pick-up orders over when ready", () => {
    expect(nextOrderStatus("PAYMENT_CONFIRMED", false)).toBe("IN_PREPARATION");
    expect(nextOrderStatus("IN_PREPARATION", false)).toBe("READY");
    expect(nextOrderStatus("READY", false)).toBe("FINISHED");
  });

  it("sends delivery orders out before finishing them", () => {
    expect(nextOrderStatus("READY", true)).toBe("OUT_FOR_DELIVERY");
    expect(nextOrderStatus("OUT_FOR_DELIVERY", true)).toBe("FINISHED");
  });

  it("doesn't move unpaid or finished orders", () => {
    expect(nextOrderStatus("PENDING", true)).toBeNull();
    expect(nextOrderStatus("PAYMENT_FAILED", false)).toBeNull();
    expect(nextOrderStatus("FINISHED", true)).toBeNull();
  });
});
