import { ConsumptionMethod } from "@prisma/client";

// How each way of ordering is called everywhere in the app.
export const CONSUMPTION_METHOD_LABELS: Record<ConsumptionMethod, string> = {
  DELIVERY: "Delivery",
  TAKEAWAY: "Retirar na loja",
  DINE_IN: "Comer aqui",
};

// The two sides of the border. The order here is the order on screen.
export const DELIVERY_CITIES = ["Sant'Ana do Livramento", "Rivera"] as const;

export type DeliveryCity = (typeof DELIVERY_CITIES)[number];

interface Zone {
  id: string;
  name: string;
  city: string;
  fee: number;
}

// Zones grouped by city, "Centro" first and the rest in alphabetical order,
// which is how people look for their neighbourhood in a list.
export const groupZonesByCity = <T extends Zone>(zones: T[]) =>
  DELIVERY_CITIES.map((city) => ({
    city,
    zones: zones
      .filter((zone) => zone.city === city)
      .sort((a, b) =>
        a.name === "Centro"
          ? -1
          : b.name === "Centro"
            ? 1
            : a.name.localeCompare(b.name, "pt-BR"),
      ),
  })).filter((group) => group.zones.length > 0);

// How much is still missing to reach the delivery minimum (0 when reached).
export const missingForMinimum = (subtotal: number, minimum: number) =>
  Math.max(0, minimum - subtotal);
