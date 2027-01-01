import type { Locale } from "@repo/i18n";

/** A price in euros as the language writes it, with cents only when it has them. */
export const eurosOf = (locale: Locale, price: number) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(price);
