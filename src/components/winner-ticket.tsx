import {
  formatAmount,
  formatBudget,
  formatPrice,
  formatUnitCost,
  unitLabel,
} from "@/lib/format";
import type { RankedProduct } from "@/lib/types";
import { ShelfPrice } from "./shelf-price";

const perPound = (p: RankedProduct) => p.unit_size! / p.price;

function reason(products: RankedProduct[], budget: number | null) {
  const [winner, ...others] = products;
  if (winner.unitCost !== null && winner.unit_type) {
    const gets = `£1 gets you ${formatAmount(perPound(winner), winner.unit_type)}.`;
    const least = others.toSorted((a, b) => perPound(a) - perPound(b))[0];
    return least && perPound(least) < perPound(winner)
      ? `${gets} Spend it on ${least.name} and you get ${formatAmount(perPound(least), winner.unit_type)}.`
      : gets;
  }
  return budget !== null && budget > winner.price
    ? `Leaves ${formatPrice(budget - winner.price)} of your ${formatBudget(budget)}.`
    : null;
}

export function WinnerTicket({
  products,
  budget,
}: {
  products: RankedProduct[];
  budget: number | null;
}) {
  const winner = products[0];
  const why = reason(products, budget);
  const byUnit = winner.unitCost !== null && winner.unit_type;

  return (
    <article className="grid rounded-xl bg-shelf md:grid-cols-[1fr_auto]">
      <div className="flex flex-col p-6 md:p-9">
        <p className="text-lg font-bold">Best value</p>
        <h3 className="mt-2 text-4xl leading-[0.95] font-black text-balance [word-spacing:0.08em] font-stretch-extra-condensed md:text-6xl">
          {winner.name}
        </h3>
        <p className="mt-4">{winner.key_specs.join(", ")}</p>
        {why && (
          <p className="mt-6 max-w-lg text-xl leading-snug font-semibold md:mt-auto md:pt-8">
            {why}
          </p>
        )}
      </div>

      <div className="flex flex-col border-ink/25 p-6 max-md:border-t-2 max-md:border-dashed md:min-w-80 md:border-l-2 md:border-dashed md:p-9">
        <p className="text-8xl leading-[0.8] font-black whitespace-nowrap font-stretch-extra-condensed md:text-[9rem]">
          <ShelfPrice
            text={
              byUnit ? formatUnitCost(winner.unitCost!) : formatPrice(winner.price)
            }
          />
        </p>
        <p className="mt-4 mb-6 text-lg">
          {byUnit
            ? `${unitLabel[byUnit]}, ${formatPrice(winner.price)} to buy`
            : winner.rating !== null && `Rated ${winner.rating} out of 5`}
        </p>
        <a
          href={winner.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md bg-ink px-6 py-4 text-center text-lg font-bold text-white hover:bg-black md:mt-auto"
        >
          View at {winner.retailer}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
