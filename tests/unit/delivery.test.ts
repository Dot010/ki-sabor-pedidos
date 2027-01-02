import { describe, expect, it } from "vitest";

import { groupZonesByCity, missingForMinimum } from "@/helpers/delivery";

const zone = (name: string, city: string, fee = 500) => ({
  id: `${city}-${name}`,
  name,
  city,
  fee,
});

describe("groupZonesByCity", () => {
  it("lists Livramento before Rivera, Centro first, then A to Z", () => {
    const groups = groupZonesByCity([
      zone("Tabatinga", "Sant'Ana do Livramento"),
      zone("Lagunón", "Rivera"),
      zone("Centro", "Rivera"),
      zone("Armour", "Sant'Ana do Livramento"),
      zone("Centro", "Sant'Ana do Livramento"),
    ]);
    expect(groups.map((g) => g.city)).toEqual([
      "Sant'Ana do Livramento",
      "Rivera",
    ]);
    expect(groups[0].zones.map((z) => z.name)).toEqual([
      "Centro",
      "Armour",
      "Tabatinga",
    ]);
    expect(groups[1].zones.map((z) => z.name)).toEqual(["Centro", "Lagunón"]);
  });

  it("leaves out cities without zones", () => {
    const groups = groupZonesByCity([zone("Centro", "Rivera")]);
    expect(groups.map((g) => g.city)).toEqual(["Rivera"]);
  });
});

describe("missingForMinimum", () => {
  it("returns what is left to reach the minimum, never below zero", () => {
    expect(missingForMinimum(1500, 2000)).toBe(500);
    expect(missingForMinimum(2500, 2000)).toBe(0);
    expect(missingForMinimum(1500, 0)).toBe(0);
  });
});
