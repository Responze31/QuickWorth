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
