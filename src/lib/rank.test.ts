import { expect, test } from "vitest";
import { rankProducts, ratingForScore } from "./rank";
import type { Product } from "./types";

const product = (over: Partial<Product>): Product => ({
  name: "x",
  price: 10,
  currency: "GBP",
  retailer: "shop",
  url: "https://example.com",
  rating: 4,
  unit_size: null,
  unit_type: null,
  key_specs: [],
  ...over,
});

test("drops items over budget and keeps items exactly on it", () => {
  const result = rankProducts(
    [product({ price: 50 }), product({ price: 50.01 }), product({ price: 0 })],
    50,
  );
  expect(result.products.map((p) => p.price)).toEqual([50]);
});

test("a null budget keeps everything, and only the top 5 are returned", () => {
  const result = rankProducts(
    [10, 20, 30, 40, 50, 60].map((price) => product({ price })),
    null,
  );
  expect(result.matched).toBe(6);
  expect(result.products.map((p) => p.price)).toEqual([10, 20, 30, 40, 50]);
});

test("calculates cost per 100g and ranks a bigger, cheaper-per-gram pack first", () => {
  const { products } = rankProducts(
    [
      product({ name: "small", price: 1, unit_size: 250, unit_type: "g" }),
      product({ name: "big", price: 3, unit_size: 1000, unit_type: "g" }),
    ],
    null,
  );
  expect(products.map((p) => p.name)).toEqual(["big", "small"]);
  expect(products[0].unitCost).toBeCloseTo(0.3);
  expect(products[1].unitCost).toBeCloseTo(0.4);
});

test("scores 70% unit cost and 30% rating when sizes compare", () => {
  const { products } = rankProducts(
    [
      product({ price: 1, rating: 5, unit_size: 1, unit_type: "GB" }),
      product({ price: 2, rating: 4, unit_size: 1, unit_type: "GB" }),
    ],
    null,
  );
  expect(products.map((p) => p.score)).toEqual([100, 50]);
});

test("falls back to full price when any unit is missing, mixed or zero", () => {
  const grams = product({ unit_size: 100, unit_type: "g" });
  for (const other of [
    product({}),
    product({ unit_size: 100, unit_type: "ml" }),
    product({ unit_size: 0, unit_type: "g" }),
  ]) {
    const { products } = rankProducts([grams, other], null);
    expect(products.every((p) => p.unitCost === null)).toBe(true);
    expect(products.every((p) => Number.isFinite(p.score))).toBe(true);
  }
});

test("returns nothing when nothing is affordable", () => {
  expect(rankProducts([product({ price: 10 })], 5)).toEqual({
    products: [],
    matched: 0,
    unit: null,
    lowest: Infinity,
  });
});

test("contours agree with the scores", () => {
  const result = rankProducts(
    [product({ price: 20, rating: 4 }), product({ price: 40, rating: 4.5 })],
    null,
  );
  for (const { score, price, rating } of result.products)
    expect(ratingForScore(score, price, result)).toBeCloseTo(rating!, 1);
});
