import { nameFromLink, searchKey, splitBudget } from "@/lib/query";
import { withinLimit } from "@/lib/redis";
import { search } from "@/lib/search";
import { BusyError } from "@/lib/serper";
import type { SearchReply, SearchStep } from "@/lib/types";
import { visitor } from "@/lib/visitor";

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Replies with one JSON object per line: the listings, the ones that passed, then the results or an error. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { query: text, budget: maxPrice = null, mode } = body ?? {};

  if (typeof text !== "string" || !text.trim() || text.length > 300)
    return fail("Type a product name or link.", 400);
  if (maxPrice !== null && !(typeof maxPrice === "number" && maxPrice > 0))
    return fail("Max price must be more than £0.", 400);
  if (mode !== "same" && mode !== "alternative")
    return fail("Choose what to find.", 400);

  const name = nameFromLink(text.trim());
  if (!name)
    return fail("That link doesn't include a product name. Type the name instead.", 400);
  const typed = splitBudget(name);
  if (!typed.query) return fail("Type a product name or link.", 400);

  if (!(await withinLimit(visitor(request))))
    return fail("You've reached the search limit for this hour. Try again later.", 429);

  const budget = maxPrice ?? typed.budget;
  const encoder = new TextEncoder();
  let open = true;
  const stream = new ReadableStream({
    async start(controller) {
      const send = (line: SearchStep | SearchReply | { error: string }) => {
        if (open) controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      };
      try {
        const result = await search(searchKey(typed.query), budget, mode, send);
        send({ ...result, query: typed.query, budget });
      } catch (error) {
        if (!(error instanceof BusyError)) console.error("Search failed:", error);
        send({
          error:
            error instanceof BusyError
              ? "QuickWorth has run out of new searches for today. Try again tomorrow."
              : "Search isn't working right now. Try again in a minute.",
        });
      }
      if (open) controller.close();
    },
    cancel() {
      open = false;
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
