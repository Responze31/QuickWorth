import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import type { Listing } from "../src/lib/listings";
import { type Answer, keepMatches, rank, read } from "../src/lib/search";

type Saved = Pick<Listing, "name" | "price" | "retailer"> & {
  /** Null when the title doesn't say enough to tell. Those aren't scored. */
  right: boolean | null;
};
type Search = { query: string; savedOn: string; listings: Saved[]; answer?: Answer };

const percent = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : "n/a");

/** Counts how a set of kept listings compares with the labels. */
function score(all: Saved[], kept: Set<number>) {
  const count = (right: boolean, isKept?: boolean) =>
    all.filter((l, i) => l.right === right && (isKept === undefined || kept.has(i) === isKept)).length;
  return { caught: count(false, false), wrong: count(false), found: count(true, true), right: count(true) };
}

const add = (a: ReturnType<typeof score>, b: ReturnType<typeof score>) => ({
  caught: a.caught + b.caught,
  wrong: a.wrong + b.wrong,
  found: a.found + b.found,
  right: a.right + b.right,
});

const row = ({ caught, wrong, found, right }: ReturnType<typeof score>) => ({
  "Wrong removed": `${percent(caught, wrong)} (${caught}/${wrong})`,
  "Right kept": `${percent(found, right)} (${found}/${right})`,
  "Kept that are right": percent(found, found + wrong - caught),
});

export async function run(live: boolean) {
  // The filters were improved using the first folder, so only the second gives a fair score.
  for (const name of ["unseen", "searches"]) await scoreFolder(name, live);
}

async function scoreFolder(name: string, live: boolean) {
  const folder = new URL(`./${name}/`, `file://${process.cwd()}/evals/`);
  const zero = { caught: 0, wrong: 0, found: 0, right: 0 };
  const totals = { "No filter": zero, "AI only": zero, "AI and code": zero };
  const perSearch: Record<string, object> = {};
  const mistakes: string[] = [];
  const shown = { right: 0, all: 0, first: 0, searches: 0 };

  for (const file of readdirSync(folder).sort()) {
    const path = new URL(file, folder);
    const search: Search = JSON.parse(readFileSync(path, "utf8"));
    if (live) {
      search.answer = await read(search.query, search.listings);
      writeFileSync(path, `${JSON.stringify(search, null, 1)}\n`);
      // Groq's free plan limits tokens per minute.
      await new Promise((done) => setTimeout(done, 20_000));
    }
    if (!search.answer) throw new Error(`${file} has no saved answer. Run with --live.`);

    // The position travels through the filter in the link, which the filter doesn't read.
    const listings = search.listings.map(({ name, price, retailer }, i) => ({
      name, price, retailer, url: String(i), image: null, delivery: null, rating: null,
    }));
    const matches = keepMatches(search.query, listings, search.answer);
    const kept = new Set(matches.map((p) => Number(p.url)));
    const ai = new Set(search.answer.listings.filter((r) => r.kind === "same").map((r) => r.index));

    totals["No filter"] = add(totals["No filter"], score(search.listings, new Set(listings.keys())));
    totals["AI only"] = add(totals["AI only"], score(search.listings, ai));
    const both = score(search.listings, kept);
    totals["AI and code"] = add(totals["AI and code"], both);
    perSearch[search.query] = row(both);

    const top = rank(matches, null, true).products.map((p) => search.listings[Number(p.url)].right);
    const known = top.filter((right) => right !== null);
    shown.all += known.length;
    shown.right += known.filter(Boolean).length;
    if (top[0] !== null && top[0] !== undefined) {
      shown.searches++;
      if (top[0]) shown.first++;
    }
    search.listings.forEach((l, i) => {
      if (l.right !== null && l.right !== kept.has(i))
        mistakes.push(`${l.right ? "Lost " : "Let in"} ${search.query}: ${l.name.slice(0, 70)}, £${l.price}, ${l.retailer}`);
    });
  }

  console.log(`\n${name === "unseen" ? "Searches the filters were never adjusted for" : "Searches used to improve the filters"}`);
  console.table(perSearch);
  console.table(Object.fromEntries(Object.entries(totals).map(([name, total]) => [name, row(total)])));
  console.log(`Listings shown to the visitor that are right: ${percent(shown.right, shown.all)} (${shown.right}/${shown.all})`);
  console.log(`Searches whose cheapest result is right: ${shown.first}/${shown.searches}`);
  console.log(`\nMistakes:\n${mistakes.join("\n")}`);
}
