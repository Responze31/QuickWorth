import { useState } from "react";
import { formatAmount, formatBudget, formatPrice } from "@/lib/format";
import { rankProducts } from "@/lib/rank";
import type { Product, SearchResult } from "@/lib/types";
import { ResultsTable } from "./results-table";
import { ValueMap } from "./value-map";

function reason({ products, unit }: SearchResult, budget: number | null) {
  const winner = products[0];
  const price = `${formatPrice(winner.price)} at ${winner.retailer}.`;
  if (unit)
    return `${price} £1 gets you ${formatAmount(winner.unit_size! / winner.price, unit)}.`;
  return budget !== null && budget > winner.price
    ? `${price} You keep ${formatPrice(budget - winner.price)} of your ${formatBudget(budget)}.`
    : price;
}

export function Results({
  products,
  budget,
  onBudgetChange,
}: {
  products: Product[];
  budget: number | null;
  onBudgetChange: (budget: number) => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const result = rankProducts(products, budget);
  const winner = result.products.at(0);

  const prices = products.map((p) => p.price);
  const cheapest = Math.min(...prices);
  const min = Math.ceil(cheapest);
  const max = Math.max(min + 1, Math.ceil(Math.max(...prices)));
  const shown = Math.min(max, Math.max(min, budget ?? max));

  return (
    <>
      <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-8 px-4 py-8 sm:px-8 md:grid-cols-[1fr_22rem] md:items-end md:py-10">
        <div>
          <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance md:text-5xl">
            {winner
              ? winner.name
              : `Nothing costs ${formatBudget(budget ?? 0)} or less`}
          </h2>
          <p className="mt-3 text-lg text-muted">
            {winner
              ? reason(result, budget)
              : `The cheapest option is ${formatPrice(cheapest)}. Raise the budget to see it.`}
          </p>
          {winner && (
            <a
              href={winner.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block font-bold underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              View at {winner.retailer}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
        <label className="block">
          <span className="flex items-baseline justify-between">
            <span>Drag to change your budget</span>
            <output className="text-2xl font-bold">
              {budget === null ? "No limit" : formatBudget(budget)}
            </output>
          </span>
          <input
            type="range"
            min={min}
            max={max}
            step={max > 30 ? 1 : 0.5}
            value={shown}
            onChange={(event) => onBudgetChange(Number(event.target.value))}
            aria-valuetext={budget === null ? "No limit" : formatBudget(budget)}
            className="mt-2 h-8 w-full cursor-grab accent-text active:cursor-grabbing"
          />
        </label>
      </div>

      {winner && (
        <>
          <ValueMap
            products={products}
            result={result}
            budget={budget}
            active={active}
            onActiveChange={setActive}
          />
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
            <ResultsTable
              result={result}
              budget={budget}
              active={active}
              onActiveChange={setActive}
            />
            <p className="mt-6 max-w-2xl text-sm text-muted">
              {result.unit
                ? "The value score is 70% unit cost and 30% rating."
                : "The value score is 60% rating and 40% price."}{" "}
              A product with no rating is scored as 3.5. These are sample
              products with invented prices.
            </p>
          </div>
        </>
      )}
    </>
  );
}
