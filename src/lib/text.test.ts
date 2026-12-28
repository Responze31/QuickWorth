import { expect, test } from "vitest";
import { formatAmount, formatUnitCost } from "./format";
import { splitBudget } from "./query";

test.each([
  ["wireless headphones under £50", "wireless headphones", 50],
  ["ssd below 79.99", "ssd", 79.99],
  ["under £20 desk lamp", "desk lamp", 20],
  ["wireless headphones", "wireless headphones", null],
  ["laptop under 2kg", "laptop under 2kg", null],
  ["laptop under 15 inches", "laptop under 15 inches", null],
])("splits %s", (text, query, budget) => {
  expect(splitBudget(text)).toEqual({ query, budget });
});

test.each([
  [0.184, "18.4p"],
  [0.18, "18p"],
  [0.9999, "£1.00"],
  [1.5, "£1.50"],
])("formats %d", (amount, text) => {
  expect(formatUnitCost(amount)).toBe(text);
});

test.each([
  [625, "g", "625g"],
  [1250, "g", "1.25kg"],
  [20.408, "GB", "20.4GB"],
  [0.25, "count", "0.25 items"],
] as const)("formats %d %s", (amount, unit, text) => {
  expect(formatAmount(amount, unit)).toBe(text);
});
