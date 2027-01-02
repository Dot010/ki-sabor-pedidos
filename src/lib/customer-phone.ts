import "server-only";

import { cookies } from "next/headers";

import { isValidPhone } from "./phone";

// The customer's WhatsApp number is kept in an httpOnly cookie instead of the
// URL, so it doesn't end up in browser history, analytics or server logs. The
// phone that placed the order opens "Meus pedidos" without typing anything.
const COOKIE_NAME = "customer_phone";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export const getCustomerPhone = async () => {
  const phone = (await cookies()).get(COOKIE_NAME)?.value;
  return phone && isValidPhone(phone) ? phone : null;
};

export const setCustomerPhone = async (phone: string) => {
  (await cookies()).set(COOKIE_NAME, phone, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
};

export const clearCustomerPhone = async () => {
  (await cookies()).delete(COOKIE_NAME);
};
