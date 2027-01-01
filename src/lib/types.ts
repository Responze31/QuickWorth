export type UnitType = "g" | "ml" | "GB" | "W" | "h" | "count";

/** One listing as extracted from search results. Contains no calculated values. */
export type Product = {
  name: string;
  price: number;
  currency: "GBP";
  retailer: string;
  url: string;
  image: string | null;
  /** What the shop says about delivery, such as "Free delivery on £25+". */
  delivery: string | null;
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
};

export type SearchMode = "same" | "alternative";

export type SearchResponse = SearchResult & {
  /** The cheapest match over budget, when nothing is within it. */
  closest: Product | null;
  /** Middle price of the product searched for, when looking for alternatives to it. */
  usualPrice: number | null;
  /** False when the LLM was unavailable and the listings are in Google's order. */
  checked: boolean;
  /** The day these were found, when live prices aren't available and older ones are shown. */
  savedOn: string | null;
};

/** A listing shown while it is still being checked. */
export type Preview = Pick<Product, "name" | "price" | "image">;

/** Sent while a search runs: every listing found, then the positions of the ones that passed. */
export type SearchStep = { listings: Preview[] } | { kept: number[] };

/** The last line `/api/search` sends: the results, with the product name and budget it understood. */
export type SearchReply = SearchResponse & { query: string; budget: number | null };
