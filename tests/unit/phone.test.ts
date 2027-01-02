import { describe, expect, it } from "vitest";

import {
  formatPhone,
  generateTestPhone,
  isValidPhone,
  normalizePhone,
  whatsappUrl,
} from "@/lib/phone";

describe("normalizePhone", () => {
  it("accepts Brazilian mobiles and landlines in any format", () => {
    expect(normalizePhone("BR", "(55) 99123-4567")).toBe("5555991234567");
    expect(normalizePhone("BR", "+55 55 99123 4567")).toBe("5555991234567");
    expect(normalizePhone("BR", "55 3242-1234")).toBe("555532421234");
  });

  it("accepts Uruguayan numbers with or without the leading 0", () => {
    expect(normalizePhone("UY", "099 123 456")).toBe("59899123456");
    expect(normalizePhone("UY", "99123456")).toBe("59899123456");
    expect(normalizePhone("UY", "+598 99 123 456")).toBe("59899123456");
    expect(normalizePhone("UY", "4622 1234")).toBe("59846221234");
  });

  it("rejects numbers that don't fit the country", () => {
    expect(normalizePhone("BR", "99123-4567")).toBeNull();
    expect(normalizePhone("BR", "(55) 89123-4567")).toBeNull();
    expect(normalizePhone("UY", "099 123 45")).toBeNull();
    expect(normalizePhone("UY", "(55) 99123-4567")).toBeNull();
    expect(normalizePhone("BR", "")).toBeNull();
  });
});

describe("isValidPhone", () => {
  it("checks stored numbers from both countries", () => {
    expect(isValidPhone("5555991234567")).toBe(true);
    expect(isValidPhone("59899123456")).toBe(true);
    expect(isValidPhone("15551234567")).toBe(false);
    expect(isValidPhone("+5555991234567")).toBe(false);
  });
});

describe("formatPhone and whatsappUrl", () => {
  it("formats for people and links for WhatsApp", () => {
    expect(formatPhone("5555991234567")).toBe("+55 (55) 99123-4567");
    expect(formatPhone("555532421234")).toBe("+55 (55) 3242-1234");
    expect(formatPhone("59899123456")).toBe("+598 99 123 456");
    expect(whatsappUrl("59899123456", "Oi!")).toBe(
      "https://wa.me/59899123456?text=Oi!",
    );
  });

  it("generates valid test numbers", () => {
    expect(normalizePhone("BR", generateTestPhone())).not.toBeNull();
  });
});
