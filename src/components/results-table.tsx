import {
  formatAmount,
  formatPrice,
  formatUnitCost,
  unitLabel,
} from "@/lib/format";
import type { SearchResult } from "@/lib/types";
import { productKey } from "./value-map";

// Rows become stacked blocks on small screens. The explicit roles keep them a table for screen readers.
const cell = "max-md:block md:py-4 md:pr-8 md:align-baseline";

export function ResultsTable({
  result: { products, unit },
  budget,
  active,
  onActiveChange,
}: {
  result: SearchResult;
  budget: number | null;
  active: string | null;
  onActiveChange: (key: string | null) => void;
}) {
  const columns = [
    { heading: "Price", value: (p: (typeof products)[0]) => formatPrice(p.price) },
    ...(unit
      ? [
          {
            heading: `Cost ${unitLabel[unit]}`,
            value: (p: (typeof products)[0]) => formatUnitCost(p.unitCost!),
          },
          {
            heading: "£1 gets you",
            value: (p: (typeof products)[0]) =>
              formatAmount(p.unit_size! / p.price, unit),
          },
        ]
      : budget !== null
        ? [
            {
              heading: "You keep",
              value: (p: (typeof products)[0]) => formatPrice(budget - p.price),
            },
          ]
        : []),
    {
      heading: "Rating",
      value: (p: (typeof products)[0]) => p.rating ?? "Not rated",
    },
    { heading: "Value score", value: (p: (typeof products)[0]) => p.score },
  ];

  return (
    <table role="table" className="w-full border-collapse max-md:block">
      <thead role="rowgroup" className="max-md:sr-only">
        <tr role="row" className="text-left text-sm text-muted">
          {["Rank", "Product", ...columns.map((c) => c.heading)].map((heading) => (
            <th
              key={heading}
              role="columnheader"
              scope="col"
              className="pr-8 pb-2 font-normal whitespace-nowrap"
            >
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-md:block">
        {products.map((product, index) => {
          const key = productKey(product);
          return (
            <tr
              key={key}
              role="row"
              onPointerEnter={() => onActiveChange(key)}
              onPointerLeave={() => onActiveChange(null)}
              className={`border-t border-line max-md:grid ${unit ? "max-md:grid-cols-[2rem_repeat(3,1fr)]" : "max-md:grid-cols-[2rem_repeat(4,1fr)]"} max-md:gap-y-3 max-md:py-5 ${active === key ? "bg-well" : ""}`}
            >
              <td role="cell" className={`${cell} font-bold`}>
                {index + 1}
              </td>
              <td role="cell" className={`${cell} ${unit ? "max-md:col-span-3" : "max-md:col-span-4"} md:w-1/2`}>
                <a
                  href={product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline decoration-line decoration-2 underline-offset-4 hover:decoration-text"
                >
                  {product.name}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <p className="mt-1 text-sm text-muted">
                  {product.retailer}. {product.key_specs.join(", ")}
                </p>
              </td>
              {columns.map(({ heading, value }, i) => (
                <td
                  key={heading}
                  role="cell"
                  className={`${cell} whitespace-nowrap ${i % (unit ? 3 : 4) === 0 ? "max-md:col-start-2" : ""} ${i === columns.length - 1 ? "font-bold" : ""}`}
                >
                  <span
                    aria-hidden
                    className="block text-xs font-normal text-muted md:hidden"
                  >
                    {heading}
                  </span>
                  {value(product)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
