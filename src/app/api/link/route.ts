import { cached, withinLimit } from "@/lib/redis";
import { askSerper } from "@/lib/serper";
import { findShopPage } from "@/lib/shop-page";
import { visitor } from "@/lib/visitor";

/** Looks up a product's page at its shop when someone wants to visit. Null means use the Google listing. */
export async function POST(request: Request) {
  const { name, retailer } = (await request.json().catch(() => null)) ?? {};
  if (typeof name !== "string" || typeof retailer !== "string" || !name || !retailer)
    return Response.json({ url: null }, { status: 400 });
  if (name.length > 200 || retailer.length > 80 || !(await withinLimit(`link:${visitor(request)}`, 40)))
    return Response.json({ url: null });

  try {
    const search = `${name} ${retailer.split(" - ")[0]}`;
    const url = await cached(
      "shop-page",
      [name, retailer],
      async () => findShopPage(name, retailer, await askSerper("search", search)),
      14,
    );
    return Response.json({ url });
  } catch (error) {
    console.error("Shop page lookup failed:", error);
    return Response.json({ url: null });
  }
}
