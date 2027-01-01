import { expect, test } from "vitest";
import { type Reading, dropMissingWords, dropRepeats, dropTooCheap, looksUsed, median, parseListings, sameModel, sameVersion, spreadShops, toProduct } from "./listings";
import { nameFromLink, searchKey } from "./query";
import { rankProducts } from "./rank";

const row = { title: "Item 6 x 500ml", source: "Shop", price: "£1,299.50", link: "https://a.co/x", rating: 4 };
const reading: Reading = { index: 0, kind: "same", amount: 500, unit: "ml", pack: 6, key_specs: [] };

test("keeps pound prices and drops everything else", () => {
  const prices = ["£1,299.50", "$5.00", "£20/mo", "£0.00", undefined];
  const kept = parseListings({ shopping: [null, ...prices.map((price) => ({ ...row, price }))] });
  expect(kept.map((l) => l.price)).toEqual([1299.5]);
  expect(parseListings({ error: "x" })).toEqual([]);
  expect(parseListings(null)).toEqual([]);
});

test("leaves out eBay, prize draws and shops without their own address", () => {
  const sources = ["eBay", "eBay - seller1", "deals.myshopify.com", "Acme Competitions", "Shop"];
  const kept = parseListings({ shopping: sources.map((source) => ({ ...row, source })) });
  expect(kept.map((l) => l.retailer)).toEqual(["Shop"]);
});

test("replaces unsafe and missing links", () => {
  for (const link of ["javascript:alert(1)", undefined])
    expect(parseListings({ shopping: [{ ...row, link }] })[0].url).toMatch(/^https:\/\/www\.google\.com\//);
});

test("multiplies packs and rejects sizes that aren't in the title", () => {
  const [listing] = parseListings({ shopping: [row] });
  expect(toProduct(listing, reading).unit_size).toBe(3000);
  expect(toProduct(listing, { ...reading, amount: 50 }).unit_size).toBeNull();
  expect(toProduct(listing, { ...reading, pack: 5 }).unit_size).toBeNull();
});

test("puts the cheapest first when only price matters", () => {
  const listings = parseListings({
    shopping: [{ ...row, price: "£10.00", rating: 5 }, { ...row, price: "£9.00", rating: undefined }],
  });
  const ranked = rankProducts(listings.map((l) => toProduct(l)), null, 5, true);
  expect(ranked.products[0].price).toBe(9);
});

test("reads the name from a link", () => {
  expect(nameFromLink("https://shop.com/Acme-Kettle-1-7L/dp/B0ABC?ref=1")).toBe("Acme Kettle 1 7L");
  expect(nameFromLink("https://shop.com/dp/B0ABC")).toBeNull();
  expect(nameFromLink("acme kettle")).toBe("acme kettle");
});

test("finds the middle price", () => {
  expect(median([9, 1, 5])).toBe(5);
  expect(median([1002, 105])).toBe(105);
  expect(median([])).toBeNull();
});

test("spots used items and prices too low to be real", () => {
  expect(looksUsed({ name: "Kettle, refurbished" })).toBe(true);
  expect(looksUsed({ name: "Kettle", retailer: "Cash Converters" })).toBe(true);
  expect(looksUsed({ name: "Kettle, excellent condition" })).toBe(true);
  expect(looksUsed({ name: "Unused kettle", retailer: "Shop" })).toBe(false);
  expect(dropTooCheap([10, 90, 95, 100].map((price) => ({ price })))).toHaveLength(3);
  expect(dropTooCheap([{ price: 105 }, { price: 1002 }])).toHaveLength(2);
  expect(dropTooCheap([])).toEqual([]);
});

test("recognises the same model written differently", () => {
  expect(sameModel("acme xy3 kettle", "Acme XY 3 Kettle, blue")).toBe(true);
  expect(sameModel("acme xy3 kettle", "Acme XY2 Kettle")).toBe(false);
  expect(sameModel("acme 17", "Acme 17 256GB")).toBe(true);
  expect(sameModel("acme 17", "Acme 16")).toBe(false);
});

test("tells versions of a model apart", () => {
  expect(sameVersion("acme 17", "Acme 17 256GB Blue")).toBe(true);
  expect(sameVersion("acme 17", "Acme 17 Pro Max")).toBe(false);
  expect(sameVersion("acme 17 pro", "Acme 17")).toBe(false);
  expect(sameVersion("acme 17 pro", "Acme Pro 17")).toBe(true);
});

test("drops invented specs and repeated listings", () => {
  const [listing] = parseListings({ shopping: [row] });
  expect(toProduct(listing, { ...reading, key_specs: ["6 x 500ml", "2GB RAM"] }).key_specs).toEqual(["6 x 500ml"]);
  const repeats = [{ name: "Acme 1", price: 5 }, { name: "acme-1", price: 4 }, { name: "Acme 2", price: 6 }];
  expect(dropRepeats(repeats).map((p) => p.price)).toEqual([4, 6]);
});

test("stops one shop from filling the results", () => {
  const ranked = ["A", "A - x", "A", "B", "C"].map((retailer, id) => ({ retailer, id }));
  expect(spreadShops(ranked, 3, 1).map((p) => p.id)).toEqual([0, 3, 4]);
  expect(spreadShops(ranked, 4, 1).map((p) => p.id)).toEqual([0, 1, 3, 4]);
});

test("works out whether delivery is free at this price", () => {
  const delivery = (text: string, price: string) =>
    parseListings({ shopping: [{ ...row, price, delivery: text }] })[0].delivery;
  expect(delivery("Free delivery on £25+", "£30.00")).toBe("Free delivery");
  expect(delivery("Free delivery on £25+", "£9.00")).toBe("Free delivery over £25");
  expect(delivery("Free delivery by Tue", "£9.00")).toBe("Free delivery");
});

test("treats the same search typed differently as one", () => {
  expect(searchKey("Cheap  Acme (XY-3) kettle!")).toBe("acme xy-3 kettle");
  expect(searchKey("cheap")).toBe("cheap");
});

test("drops copies that leave out the brand", () => {
  const named = (...names: string[]) => names.map((name) => ({ name }));
  expect(dropMissingWords("acme 751", named("Acme 751", "ACME Set 751", "Set 751 New"))).toHaveLength(2);
  expect(dropMissingWords("ax5", named("Acme X 5", "Acme X 5 Disc", "AX5 Console"))).toHaveLength(3);
});
