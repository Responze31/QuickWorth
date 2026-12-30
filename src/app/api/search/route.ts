import { nameFromLink, splitBudget } from "@/lib/query";
import { withinLimit } from "@/lib/redis";
import { search } from "@/lib/search";
import type { SearchReply } from "@/lib/types";

const fail = (error: string, status: number) => Response.json({ error }, { status });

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

  // Vercel sets this header itself, so visitors can't fake it there.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!(await withinLimit(ip)))
    return fail("You've reached the search limit for this hour. Try again later.", 429);

  try {
    const budget = maxPrice ?? typed.budget;
    const result = await search(typed.query.toLowerCase(), budget, mode);
    return Response.json({ ...result, query: typed.query, budget } satisfies SearchReply);
  } catch (error) {
    console.error("Search failed:", error);
    return fail("Search isn't working right now. Try again in a minute.", 502);
  }
}
