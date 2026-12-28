// Without a £ sign, a number followed by a word is a size ("under 2kg"), not a budget.
const BUDGET =
  /\b(?:under|below|less than|up to|max)\s*(?:£\s*(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)(?![\d.]*\s*[a-z%"]))/i;

/** "headphones under £50" becomes { query: "headphones", budget: 50 }. */
export function splitBudget(text: string): {
  query: string;
  budget: number | null;
} {
  const match = text.match(BUDGET);
  return {
    query: text.replace(BUDGET, "").replace(/\s+/g, " ").trim(),
    budget: match ? Number(match[1] ?? match[2]) : null,
  };
}
