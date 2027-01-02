"use client";

import * as React from "react";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import {
  normalizePhone,
  PHONE_COUNTRIES,
  type PhoneCountry,
} from "@/lib/phone";

// Form fields for a WhatsApp number from Brazil or Uruguay. Forms keep the
// country and the typed number apart and normalize them on submit.
export const phoneFields = {
  phoneCountry: z.enum(["BR", "UY"]),
  phone: z.string().trim().min(1, { message: "O WhatsApp é obrigatório." }),
};

export const checkPhone = (
  value: { phoneCountry: PhoneCountry; phone: string },
  ctx: z.RefinementCtx,
) => {
  if (value.phone && !normalizePhone(value.phoneCountry, value.phone)) {
    ctx.addIssue({
      code: "custom",
      path: ["phone"],
      message:
        value.phoneCountry === "BR"
          ? "Número inválido. Confere o DDD, tipo (55) 99999-9999."
          : "Número inválido. Confere, tipo 099 123 456.",
    });
  }
};

interface PhoneInputProps extends React.ComponentProps<"input"> {
  // The chosen country, for the placeholder.
  country: PhoneCountry;
  // `form.register("phoneCountry")`, so the picker is a real form field.
  countrySelect: React.ComponentProps<"select">;
}

// The country picker sits next to the number. The input itself is forwarded
// so <FormControl> can label it ("Teu WhatsApp").
const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ country, countrySelect, ...props }, ref) => (
    <div className="flex gap-2">
      <select
        aria-label="País do número"
        {...countrySelect}
        className="h-10 shrink-0 rounded-md border border-input bg-background px-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
      >
        {PHONE_COUNTRIES.map(({ code, label }) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </select>
      <Input
        ref={ref}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={
          PHONE_COUNTRIES.find(({ code }) => code === country)?.placeholder
        }
        {...props}
      />
    </div>
  ),
);
PhoneInput.displayName = "PhoneInput";

export default PhoneInput;
