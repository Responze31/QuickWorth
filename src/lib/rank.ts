import type { Product, SearchResult, UnitType } from "./types";

export const unitBase: Record<UnitType, number> = {
  g: 100,
  ml: 100,
  GB: 1,
  W: 1,
  h: 1,
  count: 1,
};

export const UNRATED = 3.5;

export function unitCost({ price, unit_size, unit_type }: Product) {
  if (!unit_type || !unit_size || unit_size <= 0) return null;
  return (price / unit_size) * unitBase[unit_type];
}

const priceWeight = (byUnit: boolean) => (byUnit ? 0.7 : 0.4);

/** Ratings bunch between 3 and 5 stars, so 3 or below scores 0 and 5 scores 1. */
function quality(rating: number | null) {
  return Math.min(1, Math.max(0, ((rating ?? UNRATED) - 3) / 2));
}

export function rankProducts(
  products: Product[],
  budget: number | null,
  limit = 5,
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
  const weight = priceWeight(comparable);

  const ranked = affordable
    .map((p) => ({
      ...p,
      unitCost: comparable ? unitCost(p) : null,
      score: Math.round(
        100 *
          (weight * (lowest / cost(p)) +
            (1 - weight) * quality(p.rating)),
      ),
    }))
    .sort((a, b) => b.score - a.score || cost(a) - cost(b));

  return {
    products: ranked.slice(0, limit),
    matched: affordable.length,
    unit: comparable ? (affordable[0]?.unit_type ?? null) : null,
    lowest,
  };
}

/** The rating a product at this cost needs to reach a score. Draws the value map's contours. */
export function ratingForScore(
  score: number,
  cost: number,
  { unit, lowest }: Pick<SearchResult, "unit" | "lowest">,
) {
  const weight = priceWeight(unit !== null);
  return 3 + (2 * (score / 100 - weight * (lowest / cost))) / (1 - weight);
}
