"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { DELIVERY_CITIES } from "@/helpers/delivery";
import { requireAdmin } from "@/lib/auth";
import { isValidPhone } from "@/lib/phone";
import { db } from "@/lib/prisma";

const revalidate = (slug: string) => revalidatePath(`/${slug}`, "layout");

export const setOrdersPaused = async (slug: string, isPaused: boolean) => {
  const { restaurantId } = await requireAdmin(slug);
  await db.restaurant.update({
    where: { id: restaurantId },
    data: { isPaused },
  });
  revalidate(slug);
};

const detailsSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().min(2).max(140),
});

export const updateRestaurantDetails = async (
  slug: string,
  input: z.input<typeof detailsSchema>,
) => {
  const { restaurantId } = await requireAdmin(slug);
  const parsed = detailsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Confira o nome e a descrição." };
  }
  await db.restaurant.update({
    where: { id: restaurantId },
    data: parsed.data,
  });
  revalidate(slug);
  return { ok: true as const };
};

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const hoursSchema = z
  .array(
    z
      .object({
        weekday: z.number().int().min(0).max(6),
        opensAt: time,
        closesAt: time,
      })
      .refine((day) => day.opensAt !== day.closesAt),
  )
  .max(7)
  .refine((days) => new Set(days.map((d) => d.weekday)).size === days.length);

// Replaces the whole week: days left out of the list are closed.
export const saveOpeningHours = async (
  slug: string,
  input: z.input<typeof hoursSchema>,
) => {
  const { restaurantId } = await requireAdmin(slug);
  const parsed = hoursSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: "Confira os horários: abertura e fechamento não podem ser iguais.",
    };
  }
  await db.$transaction([
    db.openingHours.deleteMany({ where: { restaurantId } }),
    db.openingHours.createMany({
      data: parsed.data.map((day) => ({ ...day, restaurantId })),
    }),
  ]);
  revalidate(slug);
  return { ok: true as const };
};

const deliverySchema = z
  .object({
    offersDelivery: z.boolean(),
    offersTakeaway: z.boolean(),
    offersDineIn: z.boolean(),
    deliveryMinimum: z.number().int().min(0).max(100_000),
    acceptsCashOnDelivery: z.boolean(),
    acceptsCardOnDelivery: z.boolean(),
    // Pesos per real times 100, or null to not accept pesos.
    pesoRate: z.number().int().min(1).max(100_000).nullable(),
    // Digits with country code, or null to hide the WhatsApp link.
    whatsapp: z.string().refine(isValidPhone).nullable(),
    zones: z
      .array(
        z.object({
          name: z.string().trim().min(2).max(40),
          city: z.enum(DELIVERY_CITIES),
          fee: z.number().int().min(0).max(100_000),
        }),
      )
      .max(100),
  })
  // At least one way of ordering, and no neighbourhood twice in a city.
  .refine((d) => d.offersDelivery || d.offersTakeaway || d.offersDineIn)
  .refine(
    (d) =>
      new Set(d.zones.map((z) => `${z.city}|${z.name.toLowerCase()}`)).size ===
      d.zones.length,
  );

// Replaces the delivery settings and the whole list of neighbourhoods. Past
// orders keep the neighbourhood name they were placed with.
export const saveDeliverySettings = async (
  slug: string,
  input: z.input<typeof deliverySchema>,
) => {
  const { restaurantId } = await requireAdmin(slug);
  const parsed = deliverySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error:
        "Confira os dados: deixe pelo menos uma opção de pedido ligada e não repita bairros.",
    };
  }
  const { zones, ...settings } = parsed.data;
  await db.$transaction([
    db.restaurant.update({ where: { id: restaurantId }, data: settings }),
    db.deliveryZone.deleteMany({ where: { restaurantId } }),
    db.deliveryZone.createMany({
      data: zones.map((zone) => ({ ...zone, restaurantId })),
    }),
  ]);
  revalidate(slug);
  return { ok: true as const };
};
