import type { UnitType } from "./types";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export const formatPrice = (amount: number) => gbp.format(amount);

/** Shelf labels print amounts under a pound in pence, to a tenth of a penny. */
export const formatUnitCost = (amount: number) =>
  amount < 0.9995 ? `${Number((amount * 100).toFixed(1))}p` : formatPrice(amount);

export const unitLabel: Record<UnitType, string> = {
  g: "per 100g",
  ml: "per 100ml",
  GB: "per GB",
  W: "per watt",
  h: "per hour",
  count: "each",
};

export const formatBudget = (amount: number) => formatPrice(amount).replace(".00", "");

/** An amount of product, such as "625g", "1.25kg" or "20.4GB". */
export function formatAmount(amount: number, unit: UnitType) {
  const round = (value: number) =>
    value.toLocaleString("en-GB", { maximumSignificantDigits: 3 });
  if (unit === "g" && amount >= 1000) return `${round(amount / 1000)}kg`;
  if (unit === "ml" && amount >= 1000) return `${round(amount / 1000)} litres`;
  const suffix = { g: "g", ml: "ml", GB: "GB", W: "W", h: " hours", count: " items" };
  return round(amount) + suffix[unit];
}
