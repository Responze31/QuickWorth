import {
  formatAmount,
  formatBudget,
  formatPrice,
  formatUnitCost,
  unitLabel,
} from "@/lib/format";
import type { RankedProduct, SearchResult } from "@/lib/types";
import { ShelfPrice } from "./shelf-price";

/** The bar column. Longer is always better for the buyer. */
function barColumn(products: RankedProduct[], budget: number | null) {
  const unit = products[0].unitCost === null ? null : products[0].unit_type;
  if (unit) {
    const amounts = products.map((p) => p.unit_size! / p.price);
    const most = Math.max(...amounts);
    return {
      heading: "£1 gets you",
      bars: amounts.map((n) => ({ share: n / most, text: formatAmount(n, unit) })),
    };
  }
  if (budget === null) return null;
  return {
    heading: `Left from ${formatBudget(budget)}`,
    bars: products.map((p) => ({
      share: (budget - p.price) / budget,
      text: formatPrice(budget - p.price),
    })),
  };
}

// Rows become stacked blocks on small screens. The explicit roles keep them a table for screen readers.
const cell = "max-md:block md:px-4 md:py-5 md:align-middle";

function SmallLabel({ children }: { children: string }) {
  return (
    <span aria-hidden className="block text-sm text-muted md:hidden">
      {children}
    </span>
  );
}

export function ResultsTable({
  products,
  budget,
}: {
  products: SearchResult["products"];
  budget: number | null;
}) {
  const unit = products[0].unitCost === null ? null : products[0].unit_type;
  const column = barColumn(products, budget);
  const costLabel = unit ? `Cost ${unitLabel[unit]}` : "Price";
  const headings = [
    costLabel,
    "Product",
    ...(column ? [column.heading] : []),
    ...(unit ? ["Price"] : []),
    "Rating",
    "Score",
  ];

  return (
    <table
      role="table"
      className="w-full border-separate border-spacing-0 rounded-xl bg-white px-5 max-md:block md:px-4"
    >
      <thead role="rowgroup" className="max-md:sr-only">
        <tr role="row" className="text-left text-sm text-muted">
          {headings.map((heading) => (
            <th
              key={heading}
              role="columnheader"
              scope="col"
              className="px-4 pt-5 pb-2 font-medium whitespace-nowrap"
            >
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-md:block">
        {products.map((product, index) => (
          <tr
            key={`${product.retailer} ${product.name}`}
            role="row"
            className="max-md:grid max-md:grid-cols-3 max-md:gap-x-4 max-md:gap-y-4 max-md:border-line max-md:py-6 max-md:not-first:border-t md:[&>td]:border-t md:[&>td]:border-line"
          >
            <td role="cell" className={`${cell} max-md:col-span-3`}>
              <span
                className={`inline-block rounded px-2 pt-1.5 pb-2.5 text-5xl leading-[0.85] font-black whitespace-nowrap font-stretch-extra-condensed ${index === 0 ? "bg-shelf" : "-ml-2"}`}
              >
                <ShelfPrice
                  text={
                    unit
                      ? formatUnitCost(product.unitCost!)
                      : formatPrice(product.price)
                  }
                />
              </span>
              {unit && (
                <span aria-hidden className="ml-2 text-sm text-muted md:hidden">
                  {unitLabel[unit]}
                </span>
              )}
            </td>
            <td role="cell" className={`${cell} max-md:col-span-3`}>
              <a
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-lg leading-snug font-bold decoration-2 underline-offset-4 hover:underline"
              >
                {product.name}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <p className="mt-0.5 text-sm text-muted">
                {product.retailer}. {product.key_specs.join(", ")}
              </p>
            </td>
            {column && (
              <td role="cell" className={`${cell} max-md:col-span-3 md:w-1/4`}>
                <SmallLabel>{column.heading}</SmallLabel>
                <span className="flex items-center gap-3">
                  <span aria-hidden className="h-4 grow bg-tint">
                    <span
                      className={`block h-full origin-left motion-safe:animate-fill ${index === 0 ? "bg-shelf" : "bg-ink"}`}
                      style={{ width: `${column.bars[index].share * 100}%` }}
                    />
                  </span>
                  <span className="w-16 font-bold whitespace-nowrap">
                    {column.bars[index].text}
                  </span>
                </span>
              </td>
            )}
            {unit && (
              <td role="cell" className={cell}>
                <SmallLabel>Price</SmallLabel>
                {formatPrice(product.price)}
              </td>
            )}
            <td role="cell" className={`${cell} whitespace-nowrap`}>
              <SmallLabel>Rating</SmallLabel>
              {product.rating === null ? "Not rated" : `${product.rating} / 5`}
            </td>
            <td role="cell" className={`${cell} font-bold`}>
              <SmallLabel>Score</SmallLabel>
              {product.score}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
