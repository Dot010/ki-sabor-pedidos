"use server";

import { clearCustomerPhone, setCustomerPhone } from "@/lib/customer-phone";
import { isValidPhone } from "@/lib/phone";

export const identifyCustomer = async (phone: string) => {
  if (!isValidPhone(phone)) {
    return { ok: false as const, error: "Número inválido." };
  }
  await setCustomerPhone(phone);
  return { ok: true as const };
};

export const forgetCustomer = async () => {
  await clearCustomerPhone();
};
