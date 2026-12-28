import { mockProducts } from "./mock-products";
import { rankProducts } from "./rank";
import type { SearchResult } from "./types";

// shortcut: mock data, replace the body with a fetch to /api/search on Day 2.
export async function searchProducts(
  query: string,
  budget: number | null,
): Promise<SearchResult> {
  await new Promise((resolve) => setTimeout(resolve, 900));

  const text = query.toLowerCase();
  if (text === "error") throw new Error("Simulated failure");

  const match = mockProducts.find(({ keywords }) =>
    keywords.some((keyword) => text.includes(keyword)),
  );
  return rankProducts(match?.products ?? [], budget);
}

/** Shown on first load so the page never opens empty. */
export const example = {
  request: { query: "wireless headphones", budget: 50 },
  result: rankProducts(mockProducts[0].products, 50),
};
