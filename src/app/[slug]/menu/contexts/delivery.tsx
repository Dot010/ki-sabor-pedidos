"use client";

import { ConsumptionMethod } from "@prisma/client";
import { createContext, ReactNode, useContext } from "react";

export interface DeliveryZoneOption {
  id: string;
  name: string;
  city: string;
  fee: number;
}

// What the cart and the checkout need to know about delivery. Filled by the
// menu page from the database, so the checkout never trusts its own numbers:
// the server recomputes the fee when the order is created.
interface DeliveryContextValue {
  consumptionMethod: ConsumptionMethod;
  zones: DeliveryZoneOption[];
  // In cents; 0 means no minimum.
  minimum: number;
  // The shop's WhatsApp, for neighbourhoods that aren't on the list.
  whatsapp: string | null;
  // Paying to the courier, and pesos per real times 100 (null: no pesos).
  acceptsCash: boolean;
  acceptsCard: boolean;
  pesoRate: number | null;
}

const DeliveryContext = createContext<DeliveryContextValue>({
  consumptionMethod: "TAKEAWAY",
  zones: [],
  minimum: 0,
  whatsapp: null,
  acceptsCash: false,
  acceptsCard: false,
  pesoRate: null,
});

export const DeliveryProvider = ({
  value,
  children,
}: {
  value: DeliveryContextValue;
  children: ReactNode;
}) => (
  <DeliveryContext.Provider value={value}>{children}</DeliveryContext.Provider>
);

export const useDelivery = () => {
  const value = useContext(DeliveryContext);
  return { ...value, isDelivery: value.consumptionMethod === "DELIVERY" };
};
