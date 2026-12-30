const words = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const squash = (text: string) => words(text).join("");

/** Shops whose web address doesn't contain their name. */
const ADDRESSES: Record<string, string> = { "b&q": "diy.com", "marks & spencer": "marksandspencer.com" };

function isShop(host: string, retailer: string) {
  const name = retailer.split(" - ")[0].trim().toLowerCase();
  const address = ADDRESSES[name] ?? (/^[a-z0-9-]+(\.[a-z]+)+$/.test(name) ? name : null);
  if (address) return host === address || host.endsWith(`.${address}`);

  // Every part of the address must come from the shop's name, so "Acme Glasses" isn't acmeglasseshut.co.uk.
  const [first, ...rest] = words(name);
  let left = squash(host.replace(/^www\./, "").replace(/(\.co)?\.(uk|com)$/, ""));
  if (!first || !/\.(uk|com)$/.test(host) || !left.includes(first)) return false;
  for (const word of [first, ...rest]) left = left.replace(word, "");
  return left === "";
}

/** Finds the shop's own page for a product in web search results. Null unless it's a close match. */
export function findShopPage(name: string, retailer: string, data: unknown): string | null {
  const rows = (data as { organic?: unknown } | null)?.organic;
  if (!Array.isArray(rows)) return null;
  const wanted = [...new Set(words(name))];
  let best: { url: string; score: number } | null = null;

  for (const { title, link } of rows) {
    if (typeof title !== "string" || typeof link !== "string" || !URL.canParse(link)) continue;
    const { protocol, hostname, pathname } = new URL(link);
    if (protocol !== "https:" || !isShop(hostname, retailer)) continue;
    // Skip the home page, and lists of products.
    if (pathname === "/" || /\/(browse|search|brands?|category|s|b|c)(\/|$)/.test(pathname)) continue;

    const page = squash(`${title} ${pathname}`);
    const found = wanted.filter((word) => page.includes(word));
    const missesNumber = wanted.some((word) => /\d/.test(word) && !page.includes(word));
    const score = found.length / wanted.length;
    if (!missesNumber && score >= 0.7 && score > (best?.score ?? 0)) best = { url: link, score };
  }
  return best?.url ?? null;
}
