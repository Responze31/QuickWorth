import type { Product, SearchResult, UnitType } from "./types";

export const unitBase: Record<UnitType, number> = {
  g: 100,
  ml: 100,
  GB: 1,
  W: 1,
  h: 1,
  count: 1,
};

const UNRATED = 3.5;

function unitCost({ price, unit_size, unit_type }: Product) {
  if (!unit_type || !unit_size || unit_size <= 0) return null;
  return (price / unit_size) * unitBase[unit_type];
}

/** Ratings bunch between 3 and 5 stars, so 3 or below scores 0 and 5 scores 1. */
function quality(rating: number | null) {
  return Math.min(1, Math.max(0, ((rating ?? UNRATED) - 3) / 2));
}

export function rankProducts(
  products: Product[],
  budget: number | null,
  limit = 5,
  /** For listings of one product, where the rating says nothing about which to buy. */
  priceOnly = false,
): SearchResult {
  const affordable = products.filter(
    (p) => p.price > 0 && (budget === null || p.price <= budget),
  );

  // One missing or different unit makes the whole set incomparable, so fall back to full price.
  const comparable = affordable.every(
    (p) => unitCost(p) !== null && p.unit_type === affordable[0].unit_type,
  );
  const cost = (p: Product) => (comparable ? unitCost(p)! : p.price);
  const lowest = Math.min(...affordable.map(cost));
  const priceWeight = priceOnly ? 1 : comparable ? 0.7 : 0.4;

  const ranked = affordable
    .map((p) => ({
      ...p,
      unitCost: comparable ? unitCost(p) : null,
      score: Math.round(
        100 *
          (priceWeight * (lowest / cost(p)) +
            (1 - priceWeight) * quality(p.rating)),
      ),
    }))
    .sort((a, b) => b.score - a.score || cost(a) - cost(b));

  return { products: ranked.slice(0, limit), matched: affordable.length };
}
