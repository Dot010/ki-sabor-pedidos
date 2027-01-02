// WhatsApp numbers for customers on both sides of the border: Sant'Ana do
// Livramento (Brazil, +55) and Rivera (Uruguay, +598). Numbers are stored as
// digits with the country code and no "+", e.g. "5555991234567" or
// "59899123456", which is also what wa.me links expect.

export const PHONE_COUNTRIES = [
  { code: "BR", dial: "55", label: "🇧🇷 +55", placeholder: "(55) 99999-9999" },
  { code: "UY", dial: "598", label: "🇺🇾 +598", placeholder: "099 123 456" },
] as const;

export type PhoneCountry = (typeof PHONE_COUNTRIES)[number]["code"];

// Brazil: area code (2 digits, no zero) + 9-digit mobile starting with 9 or
// 8-digit landline starting with 2 to 5.
const isBrazilianNumber = (digits: string) =>
  /^[1-9]{2}9\d{8}$/.test(digits) || /^[1-9]{2}[2-5]\d{7}$/.test(digits);

// Uruguay: 8 digits, mobiles start with 9 and landlines with 2 or 4.
const isUruguayanNumber = (digits: string) =>
  /^9[1-9]\d{6}$/.test(digits) || /^[24]\d{7}$/.test(digits);

// Turns what the customer typed into stored digits, or null if it isn't a
// valid number for the chosen country. Accepts spaces, dashes, brackets, a
// leading "+" country code and the Uruguayan leading 0 ("099 ...").
export const normalizePhone = (
  country: PhoneCountry,
  typed: string,
): string | null => {
  let digits = typed.replace(/\D/g, "");
  if (country === "BR") {
    if (digits.length >= 12 && digits.startsWith("55"))
      digits = digits.slice(2);
    return isBrazilianNumber(digits) ? `55${digits}` : null;
  }
  if (digits.length >= 11 && digits.startsWith("598")) digits = digits.slice(3);
  if (digits.length === 9 && digits.startsWith("0")) digits = digits.slice(1);
  return isUruguayanNumber(digits) ? `598${digits}` : null;
};

// Checks an already stored number (what the server receives).
export const isValidPhone = (stored: string) => {
  if (!/^\d+$/.test(stored)) return false;
  if (stored.startsWith("598")) return isUruguayanNumber(stored.slice(3));
  if (stored.startsWith("55")) return isBrazilianNumber(stored.slice(2));
  return false;
};

// "+55 (55) 99123-4567" or "+598 99 123 456", for the admin panel.
export const formatPhone = (stored: string) => {
  if (stored.startsWith("598")) {
    const d = stored.slice(3);
    return `+598 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
  }
  const d = stored.slice(2);
  const split = d.length === 11 ? 7 : 6;
  return `+55 (${d.slice(0, 2)}) ${d.slice(2, split)}-${d.slice(split)}`;
};

export const whatsappUrl = (stored: string, text?: string) =>
  `https://wa.me/${stored}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

// A Brazilian mobile with the Livramento area code, for test data only.
export const generateTestPhone = (random = Math.random) => {
  const rest = Array.from({ length: 4 }, () => Math.floor(random() * 10));
  return `(55) 99999-${rest.join("")}`;
};
