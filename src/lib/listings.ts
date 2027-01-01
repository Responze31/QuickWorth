import type { Product, UnitType } from "./types";

export type Listing = Pick<Product, "name" | "price" | "retailer" | "url" | "image" | "delivery" | "rating">;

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

/** "Free delivery on £25+" is simply free when the item costs more than that. */
function readDelivery(text: string, price: number) {
  const minimum = text.match(/^Free delivery on £([\d,.]+)\+$/);
  if (!minimum) return text.replace(/ by .*$/, "").slice(0, 40);
  return price >= Number(minimum[1].replaceAll(",", ""))
    ? "Free delivery"
    : `Free delivery over £${minimum[1]}`;
}

/** Keeps the usable listings. Prices that aren't plain pounds, such as "£20/mo", are dropped. */
export function parseListings(data: unknown): Listing[] {
  const rows = (data as { shopping?: unknown } | null)?.shopping;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const { title, source, price, rating, link, imageUrl, delivery } = row ?? {};
    if (typeof title !== "string" || typeof source !== "string") return [];
    // eBay rarely says when an item is second-hand. Bring it back with a used and refurbished option.
    if (/^ebay\b/i.test(source)) return [];
    // These sell a chance to win the product, not the product.
    if (/\b(competitions?|raffles?|giveaways?|prize draws?)\b/i.test(source)) return [];
    // A shop still on its free starter address is too risky to recommend.
    if (/\.(myshopify|square|wixsite)\.(com|site)$/i.test(source)) return [];
    const pounds = String(price).match(/^£(\d[\d,]*(?:\.\d{1,2})?)$/);
    const amount = pounds ? Number(pounds[1].replaceAll(",", "")) : 0;
    if (amount <= 0) return [];
    return {
      name: title.slice(0, 200),
      price: amount,
      retailer: source.slice(0, 80),
      url: safeUrl(link, title, source),
      image: /^https:\/\/encrypted-tbn\d\.gstatic\.com\//.test(imageUrl) ? imageUrl : null,
      // The day is dropped because results are saved for a day.
      delivery: typeof delivery === "string" ? readDelivery(delivery, amount) : null,
      rating: typeof rating === "number" && rating >= 0 && rating <= 5 ? rating : null,
    };
  });
}

export const toProduct = (listing: Listing, reading?: Reading): Product => ({
  ...listing,
  currency: "GBP",
  ...readSize(listing.name, reading),
  // The LLM sometimes invents specs, so only keep those written in the title.
  key_specs: (reading?.key_specs ?? [])
    .filter((spec) => squash(spec) && squash(listing.name).includes(squash(spec)))
    .slice(0, 3),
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

const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Takes the best results without letting one shop fill the list. Further listings from a shop are
 * used only when there aren't enough others.
 */
export function spreadShops<T extends { retailer: string }>(ranked: T[], limit: number, each: number) {
  const counts = new Map<string, number>();
  const extra = new Set<T>();
  for (const product of ranked) {
    const shop = product.retailer.split(" - ")[0];
    counts.set(shop, (counts.get(shop) ?? 0) + 1);
    if (counts.get(shop)! > each) extra.add(product);
  }
  const chosen = new Set(
    [...ranked.filter((p) => !extra.has(p)), ...extra].slice(0, limit),
  );
  return ranked.filter((p) => chosen.has(p));
}

/** Keeps the cheapest listing of each title. */
export function dropRepeats<T extends { name: string; price: number }>(products: T[]) {
  const seen = new Set<string>();
  return [...products]
    .sort((a, b) => a.price - b.price)
    .filter(({ name }) => !seen.has(squash(name)) && seen.add(squash(name)));
}

/** The middle value, or the lower of the two middle ones, so one inflated price can't pull it up. */
export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)] ?? null;
}

const USED =
  /\b(used|refurb\w*|renewed|pre-?owned|second[- ]hand|broken|faulty|spares|for parts|tested|open(?:ed)?[- ]box|open to|unboxed|battery health|(?:excellent|good|fair|pristine) condition|fully working|subscription|rental|to rent|raylo|cash converters|cash generator|cex|musicmagpie|back market)\b/i;

export const looksUsed = ({ name, retailer = "" }: { name: string; retailer?: string }) =>
  USED.test(`${name} ${retailer}`);

/**
 * Drops titles that lack a word from the search when most of the others have it. Copies often leave
 * out the brand. A word most titles lack is just another way of saying it, such as "ps5".
 */
export function dropMissingWords<T extends { name: string }>(query: string, products: T[]) {
  const expected = query.split(/\s+/).map(squash).filter((word) => {
    const having = products.filter((p) => squash(p.name).includes(word)).length;
    return word && having > products.length / 2;
  });
  return products.filter((p) => expected.every((word) => squash(p.name).includes(word)));
}

/**
 * One model rarely sells new for under 40% of its middle price, so those are likely copies or parts.
 * With only a few listings there is no reliable middle, so they all stay.
 */
export function dropTooCheap<T extends { price: number }>(products: T[]) {
  if (products.length < 4) return products;
  const middle = median(products.map((p) => p.price)) ?? 0;
  return products.filter((p) => p.price >= middle * 0.4);
}

/** True when the title has every model code in the search, or every word when there is no code. */
export function sameModel(query: string, title: string) {
  const words = query.split(/\s+/).map(squash).filter(Boolean);
  const codes = words.filter((word) => /[a-z]/.test(word) && /\d/.test(word));
  return (codes.length ? codes : words).every((word) => squash(title).includes(word));
}

const VERSIONS = /\b(pro|max|plus|mini|ultra|lite|slim|se|fe|kids|junior|toddler|infant)\b/g;

/** False when only one of the two names a version, such as "Pro", which makes it a different product. */
export function sameVersion(query: string, title: string) {
  const versions = (text: string) =>
    [...new Set(text.toLowerCase().match(VERSIONS))].sort().join(" ");
  return versions(query) === versions(title);
}
