"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { formatBudget, formatPrice, formatUnitCost, unitLabel } from "@/lib/format";
import type { Product, RankedProduct, SearchMode, SearchReply } from "@/lib/types";

/** "Amazon.co.uk - Some Seller" becomes "Amazon.co.uk". */
const shopName = (product: Product) => product.retailer.split(" - ")[0];

/** Bars are narrow, so larger prices lose their pence there. The panel shows the exact price. */
const barPrice = (price: number) => formatBudget(price < 100 ? price : Math.round(price));

export function Photo({ product, size }: { product: Pick<Product, "image">; size: number }) {
  if (!product.image) return <span className="photo-missing" />;
  return (
    <Image
      src={product.image}
      alt=""
      width={size}
      height={size}
      unoptimized
      referrerPolicy="no-referrer"
    />
  );
}

/** The product's page at the shop, or its Google listing when we can't find one. */
async function findPage({ name, retailer, url }: Product) {
  try {
    const response = await fetch("/api/link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, retailer }),
      signal: AbortSignal.timeout(6_000),
    });
    return ((await response.json()) as { url: string | null }).url ?? url;
  } catch {
    return url;
  }
}

function ShopLink({ product }: { product: Product }) {
  return (
    <a
      className="action"
      href={product.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        // The tab has to open during the click, or browsers block it. It moves on once we know where.
        const tab = window.open("", "_blank");
        if (!tab) return;
        event.preventDefault();
        tab.opener = null;
        tab.document.title = `Opening ${shopName(product)}`;
        tab.document.body.textContent = `Opening ${shopName(product)}`;
        void findPage(product).then((url) => tab.location.replace(url));
      }}
    >
      See it at {shopName(product)}
    </a>
  );
}

function pickLabel(pick: RankedProduct, mode: SearchMode) {
  if (pick.unitCost !== null && pick.unit_type && mode === "same")
    return `Lowest price ${unitLabel[pick.unit_type]}`;
  return mode === "same" ? "Lowest price" : "Best value";
}

function headline({ query, budget, usualPrice, products }: SearchReply, mode: SearchMode) {
  if (!products.length)
    return budget === null
      ? `Nothing found for ${query}`
      : `Nothing under ${formatBudget(budget)} for ${query}`;
  if (mode === "same")
    return `Lowest ${products.length === 1 ? "price" : "prices"} for ${query}`;
  return usualPrice === null ? `Best value for ${query}` : `Cheaper than ${query}`;
}

const formatDay = (day: string) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

function summary({ usualPrice, checked, closest, products, savedOn }: SearchReply) {
  if (savedOn && products.length)
    return `We can't check live prices right now. These are from ${formatDay(savedOn)}.`;
  if (!products.length)
    return closest
      ? `The cheapest we found is ${formatPrice(closest.price)} at ${shopName(closest)}.`
      : "Check the spelling, or try a shorter name.";
  if (!checked) return "We couldn't check these listings, so some may be accessories or used.";
  const delivery = "Delivery may cost extra.";
  return usualPrice === null
    ? delivery
    : `The usual price we found is ${formatPrice(usualPrice)}. ${delivery}`;
}

export function Results({
  reply,
  mode,
  onSwitch,
}: {
  reply: SearchReply;
  mode: SearchMode;
  onSwitch: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const pick = reply.products[0];
  const [chosen, setChosen] = useState(pick);
  const products = [...reply.products].sort((a, b) => a.price - b.price);
  const highest = products.at(-1)?.price ?? 1;

  // Screen readers continue from the results instead of the search button.
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const switchButton = (
    <button type="button" className="action" data-quiet onClick={onSwitch}>
      {mode === "same" ? "Find a cheaper alternative" : "Find the same product for less"}
    </button>
  );

  if (!chosen)
    return (
      <section className="results results-empty">
        <div>
          <h1 ref={heading} tabIndex={-1}>
            {headline(reply, mode)}
          </h1>
          <p className="results-summary">{summary(reply)}</p>
          <div className="results-actions">
            {reply.closest && <ShopLink product={reply.closest} />}
            {switchButton}
          </div>
        </div>
        {reply.closest && (
          <div className="results-closest">
            <Photo product={reply.closest} size={272} />
          </div>
        )}
      </section>
    );

  const saving = reply.usualPrice === null ? 0 : reply.usualPrice - chosen.price;
  const details = [
    shopName(chosen),
    chosen.rating !== null && `${chosen.rating} out of 5 stars`,
    chosen.unitCost !== null &&
      chosen.unit_type &&
      `${formatUnitCost(chosen.unitCost)} ${unitLabel[chosen.unit_type]}`,
    chosen.delivery,
    ...chosen.key_specs,
  ].filter(Boolean);

  return (
    <section className="results">
      <div className="results-top">
        <div>
          <h1 ref={heading} tabIndex={-1}>
            {headline(reply, mode)}
          </h1>
          <p className="results-summary">{summary(reply)}</p>
        </div>
        {switchButton}
      </div>

      <div className="chart" style={{ "--count": products.length } as CSSProperties}>
        {products.map((product, i) => (
          <button
            key={i}
            type="button"
            className="column"
            aria-pressed={product === chosen}
            aria-label={`${product.name}, ${formatPrice(product.price)} at ${shopName(product)}`}
            onClick={() => setChosen(product)}
            style={
              { "--i": i, "--height": Math.max(0.3, product.price / highest) } as CSSProperties
            }
          >
            <span className="column-photo">
              <Photo product={product} size={112} />
            </span>
            <span className="column-bar">
              <span>{barPrice(product.price)}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="panel" aria-live="polite">
        <div key={products.indexOf(chosen)} className="panel-text">
          {chosen === pick && reply.checked && (
            <p className="panel-label">{pickLabel(pick, mode)}</p>
          )}
          <h2>{chosen.name}</h2>
          <p className="panel-details">{details.join(", ")}</p>
        </div>
        <div className="panel-price">
          <p>{formatPrice(chosen.price)}</p>
          {saving > 0 && <p className="panel-details">{formatPrice(saving)} less than usual</p>}
        </div>
        <ShopLink product={chosen} />
      </div>
    </section>
  );
}
