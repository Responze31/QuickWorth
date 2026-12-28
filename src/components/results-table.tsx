import {
  formatAmount,
  formatBudget,
  formatPrice,
  formatUnitCost,
  unitLabel,
} from "@/lib/format";
import type { RankedProduct, SearchResult } from "@/lib/types";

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
const cell = "max-md:block md:px-4 md:py-3 md:align-middle";

function SmallLabel({ children }: { children: string }) {
  return (
    <span aria-hidden className="block text-xs text-muted md:hidden">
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
  const headings = [
    "Product",
    "Price",
    ...(unit ? [`Cost ${unitLabel[unit]}`] : []),
    ...(column ? [column.heading] : []),
    "Rating",
    "Value",
  ];

  return (
    <table
      role="table"
      className="w-full border-separate border-spacing-0 overflow-hidden rounded-lg border border-line bg-panel max-md:block"
    >
      <thead role="rowgroup" className="max-md:sr-only">
        <tr role="row" className="bg-raised text-left text-sm text-muted">
          {headings.map((heading) => (
            <th
              key={heading}
              role="columnheader"
              scope="col"
              className="px-4 py-2.5 font-medium whitespace-nowrap"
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
            className="hover:bg-raised/50 max-md:grid max-md:grid-cols-4 max-md:gap-3 max-md:border-line max-md:p-4 max-md:not-first:border-t md:[&>td]:border-t md:[&>td]:border-line"
          >
            <td role="cell" className={`${cell} max-md:col-span-4`}>
              <a
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline-offset-4 hover:underline"
              >
                {product.name}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <p className="text-sm text-muted">
                {product.retailer}. {product.key_specs.join(", ")}
              </p>
            </td>
            <td role="cell" className={cell}>
              <SmallLabel>Price</SmallLabel>
              {formatPrice(product.price)}
            </td>
            {unit && (
              <td role="cell" className={cell}>
                <SmallLabel>{unitLabel[unit]}</SmallLabel>
                {formatUnitCost(product.unitCost!)}
              </td>
            )}
            {column && (
              <td
                role="cell"
                className={`${cell} max-md:order-last max-md:col-span-4 md:w-1/4`}
              >
                <SmallLabel>{column.heading}</SmallLabel>
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="h-2 grow overflow-hidden rounded-full bg-night"
                  >
                    <span
                      className={`block h-full rounded-full ${index === 0 ? "bg-accent" : "bg-bar"}`}
                      style={{ width: `${column.bars[index].share * 100}%` }}
                    />
                  </span>
                  <span className="w-16 text-sm whitespace-nowrap">
                    {column.bars[index].text}
                  </span>
                </span>
              </td>
            )}
            <td role="cell" className={`${cell} whitespace-nowrap`}>
              <SmallLabel>Rating</SmallLabel>
              {product.rating ?? "None"}
            </td>
            <td
              role="cell"
              className={`${cell} font-semibold ${index === 0 ? "text-accent" : ""}`}
            >
              <SmallLabel>Value</SmallLabel>
              {product.score}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
