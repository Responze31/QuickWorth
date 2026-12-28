export type UnitType = "g" | "ml" | "GB" | "W" | "h" | "count";

/** One listing as extracted from search results. Contains no calculated values. */
export type Product = {
  name: string;
  price: number;
  currency: "GBP";
  retailer: string;
  url: string;
  rating: number | null;
  unit_size: number | null;
  unit_type: UnitType | null;
  key_specs: string[];
};

export type RankedProduct = Product & {
  /** Price per 100g, 100ml, or 1 of any other unit. Null when sizes can't be compared. */
  unitCost: number | null;
  /** 0 to 100, higher is better. */
  score: number;
};

export type SearchResult = {
  products: RankedProduct[];
  /** How many listings were within budget before the top 5 were taken. */
  matched: number;
  /** Set when every listing in budget has a size in the same unit. */
  unit: UnitType | null;
  /** The lowest cost in budget, per unit when `unit` is set. */
  lowest: number;
};
