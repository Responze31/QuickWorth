import {
  formatAmount,
  formatBudget,
  formatPrice,
  formatUnitCost,
  unitLabel,
} from "@/lib/format";
import type { RankedProduct } from "@/lib/types";

const perPound = (p: RankedProduct) => p.unit_size! / p.price;

function reason(products: RankedProduct[], budget: number | null) {
  const [winner, ...others] = products;
  if (winner.unitCost !== null && winner.unit_type) {
    const gets = `£1 gets you ${formatAmount(perPound(winner), winner.unit_type)}.`;
    const least = others.toSorted((a, b) => perPound(a) - perPound(b))[0];
    return least && perPound(least) < perPound(winner)
      ? `${gets} £1 spent on ${least.name} gets you ${formatAmount(perPound(least), winner.unit_type)}.`
      : gets;
  }
  return budget !== null && budget > winner.price
    ? `You keep ${formatPrice(budget - winner.price)} of your ${formatBudget(budget)}.`
    : null;
}

export function WinnerPanel({
  products,
  budget,
}: {
  products: RankedProduct[];
  budget: number | null;
}) {
  const winner = products[0];
  const why = reason(products, budget);
  const stats = [
    ["Price", formatPrice(winner.price)],
    ...(winner.unitCost !== null && winner.unit_type
      ? [[`Cost ${unitLabel[winner.unit_type]}`, formatUnitCost(winner.unitCost)]]
      : []),
    ["Rating", winner.rating === null ? "Not rated" : `${winner.rating} / 5`],
    ["Value score", `${winner.score} / 100`],
  ];

  return (
    <article className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 rounded-lg border border-accent/50 bg-panel p-5 md:p-6">
      <div className="min-w-0 grow basis-80">
        <p className="text-sm font-semibold text-accent">Best value</p>
        <h3 className="mt-1 text-2xl font-semibold text-balance">
          {winner.name}
        </h3>
        <p className="mt-1 text-sm text-muted">{winner.key_specs.join(", ")}</p>
        {why && <p className="mt-4 max-w-xl">{why}</p>}
      </div>
      <div className="max-md:w-full">
        <dl className="flex flex-wrap gap-x-8 gap-y-4">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-0.5 text-xl font-semibold whitespace-nowrap">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <a
          href={winner.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 block rounded-md border border-line bg-raised px-5 py-2.5 text-center font-semibold hover:border-accent"
        >
          View at {winner.retailer}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
