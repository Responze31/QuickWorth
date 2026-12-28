import { mockProducts } from "./mock-products";
import type { Product } from "./types";

// shortcut: mock data, replace the body with a fetch to /api/search on Day 2.
/** Returns listings at every price. The browser ranks them, so moving the budget needs no new search. */
export async function searchProducts(query: string): Promise<Product[]> {
  await new Promise((resolve) => setTimeout(resolve, 900));

  const text = query.toLowerCase();
  if (text === "error") throw new Error("Simulated failure");

  const match = mockProducts.find(({ keywords }) =>
    keywords.some((keyword) => text.includes(keyword)),
  );
  return match?.products ?? [];
}

/** Shown on first load so the page never opens empty. */
export const example = {
  query: "wireless headphones",
  budget: 50,
  products: mockProducts[0].products,
};
