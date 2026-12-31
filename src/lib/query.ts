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

/** Reads the product name out of a shop link. Other text is returned as it is. The link is never opened. */
export function nameFromLink(text: string): string | null {
  if (!/^https?:\/\//i.test(text)) return text;
  if (!URL.canParse(text)) return null;
  const names = new URL(text).pathname
    .split("/")
    .map((part) => part.replace(/\.\w+$/, "").replace(/%[0-9a-f]{2}|[-_+]/gi, " ").trim())
    .filter((part) => /[a-z]{2,}.* /i.test(part));
  return names.sort((a, b) => b.length - a.length)[0] ?? null;
}

/** Makes searches that mean the same thing identical, so they share one saved result. */
export function searchKey(text: string) {
  const key = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.&'"%+/-]+/gu, " ")
    .trim()
    .replace(/^(?:(?:buy|find|cheap|cheapest) )+/, "");
  return key || text.toLowerCase();
}
