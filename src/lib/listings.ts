import type { Product, UnitType } from "./types";

export type Listing = Pick<Product, "name" | "price" | "retailer" | "url" | "rating">;

const units: Record<string, [UnitType, number]> = {
  g: ["g", 1],
  kg: ["g", 1000],
  ml: ["ml", 1],
  l: ["ml", 1000],
  GB: ["GB", 1],
  TB: ["GB", 1000],
  count: ["count", 1],
};
export const unitNames = Object.keys(units);

export const kinds = ["same", "similar", "accessory", "used", "imitation", "other"] as const;

/** What the LLM reads from one title. It never sees or returns a price. */
export type Reading = {
  index: number;
  kind: (typeof kinds)[number];
  amount: number | null;
  unit: string | null;
  pack: number | null;
  key_specs: string[];
};

function safeUrl(link: unknown, name: string, retailer: string) {
  if (typeof link === "string" && /^https?:\/\//i.test(link) && URL.canParse(link))
    return link;
  // Some listings arrive without a link, so search Google Shopping for them instead.
  return `https://www.google.com/search?${new URLSearchParams({ udm: "28", q: `${name} ${retailer}` })}`;
}

/** Keeps the usable listings. Prices that aren't plain pounds, such as "£20/mo", are dropped. */
export function parseListings(data: unknown): Listing[] {
  const rows = (data as { shopping?: unknown } | null)?.shopping;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const { title, source, price, rating, link } = row ?? {};
    if (typeof title !== "string" || typeof source !== "string") return [];
    const pounds = String(price).match(/^£(\d[\d,]*(?:\.\d{1,2})?)$/);
    const amount = pounds ? Number(pounds[1].replaceAll(",", "")) : 0;
    if (amount <= 0) return [];
    return {
      name: title.slice(0, 200),
      price: amount,
      retailer: source.slice(0, 80),
      url: safeUrl(link, title, source),
      rating: typeof rating === "number" && rating >= 0 && rating <= 5 ? rating : null,
    };
  });
}

export const toProduct = (listing: Listing, reading?: Reading): Product => ({
  ...listing,
  currency: "GBP",
  ...readSize(listing.name, reading),
  key_specs: (reading?.key_specs ?? []).slice(0, 4).map((spec) => spec.slice(0, 60)),
});

/** Trusts a size only when its numbers are in the title. */
function readSize(title: string, reading?: Reading) {
  const none = { unit_size: null, unit_type: null };
  if (!reading?.amount || !reading.unit || !Object.hasOwn(units, reading.unit)) return none;
  const pack = reading.pack ?? 1;
  const numbers = (title.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!numbers.includes(reading.amount)) return none;
  if (pack !== 1 && !numbers.includes(pack)) return none;
  const [unit_type, scale] = units[reading.unit];
  return { unit_size: reading.amount * scale * pack, unit_type };
}

export function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const USED =
  /\b(used|refurb\w*|renewed|pre-?owned|second[- ]hand|broken|faulty|spares|for parts|tested|open(?:ed)?[- ]box|open to|fully working|cash converters|cex|musicmagpie|back market)\b/i;

export const looksUsed = ({ name, retailer = "" }: { name: string; retailer?: string }) =>
  USED.test(`${name} ${retailer}`);

/** One model rarely sells new for under 40% of its middle price, so those are likely copies or parts. */
export function dropTooCheap<T extends { price: number }>(products: T[]) {
  const middle = median(products.map((p) => p.price)) ?? 0;
  return products.filter((p) => p.price >= middle * 0.4);
}

/** True when the title has every model code in the search, so "XY3" matches "X Y 3 (blue)". */
export function sameModel(query: string, title: string) {
  const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const codes = query.split(/\s+/).map(squash).filter((word) => /[a-z]/.test(word) && /\d/.test(word));
  return codes.length > 0 && codes.every((code) => squash(title).includes(code));
}
