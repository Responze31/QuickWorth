import { formatPrice, formatUnitCost, unitLabel } from "@/lib/format";
import type { SearchResult } from "@/lib/types";

/** Sets the pence small and raised, like a shelf-edge label. */
function ShelfPrice({ text }: { text: string }) {
  const [, pounds, pence] = text.match(/^(£[\d,]+)(\.\d+)$/) ?? [];
  if (!pounds) return text;
  return (
    <>
      {pounds}
      <span className="align-[0.62em] text-[0.5em]">{pence}</span>
    </>
  );
}

// Rows become stacked blocks on small screens. The explicit roles keep them a table for screen readers.
const cell = "max-md:block md:px-3 md:py-5 md:align-middle";
const smallLabel = "text-sm text-muted md:hidden";

export function ResultsTable({
  title,
  result: { products, matched },
}: {
  title: string;
  result: SearchResult;
}) {
  const unit = products[0].unitCost === null ? null : products[0].unit_type;
  const costLabel = unit ? `Cost ${unitLabel[unit]}` : "Price";
  const headings = [
    "Product",
    costLabel,
    ...(unit ? ["Price"] : []),
    "Rating",
    "Value score",
  ];

  return (
    <section>
      <h2 className="text-2xl font-bold text-balance sm:text-3xl">
        Best value for {title}
      </h2>
      <p className="mt-2 mb-6 max-w-2xl text-muted">
        {products.length} of {matched} within budget. The score is{" "}
        {unit
          ? `70% cost ${unitLabel[unit]} and 30% rating.`
          : "60% rating and 40% price."}{" "}
        These are sample products with invented prices.
      </p>

      <table role="table" className="w-full border-collapse max-md:block">
        <thead role="rowgroup" className="max-md:sr-only">
          <tr role="row" className="text-left text-sm text-muted">
            {headings.map((heading) => (
              <th
                key={heading}
                role="columnheader"
                scope="col"
                className="pb-3 font-medium first:pl-0 md:px-3"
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
              className="border-t border-line max-md:grid max-md:grid-cols-[auto_1fr_1fr] max-md:items-end max-md:gap-x-5 max-md:gap-y-4 max-md:py-6"
            >
              <td role="cell" className={`${cell} max-md:col-span-3 md:pl-0`}>
                <a
                  href={product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lg leading-snug font-bold underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
                >
                  {product.name}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <p className="mt-1">{product.retailer}</p>
                <p className="mt-1 text-sm text-muted">
                  {product.key_specs.join(", ")}
                </p>
              </td>
              <td
                role="cell"
                className={`${cell} ${unit ? "" : "max-md:col-span-1"}`}
              >
                <span
                  className={`inline-block min-w-28 rounded-md px-3 pt-2 pb-2.5 ${index === 0 ? "bg-shelf" : "bg-tint"}`}
                >
                  <span className="block text-4xl leading-none font-extrabold whitespace-nowrap font-stretch-condensed">
                    <ShelfPrice
                      text={
                        product.unitCost === null
                          ? formatPrice(product.price)
                          : formatUnitCost(product.unitCost)
                      }
                    />
                  </span>
                  <span className="mt-1 block text-sm">
                    {index === 0
                      ? "Best value"
                      : unit
                        ? unitLabel[unit]
                        : "full price"}
                  </span>
                </span>
              </td>
              {unit && (
                <td role="cell" className={cell}>
                  <span aria-hidden className={`${smallLabel} block`}>
                    Price
                  </span>
                  {formatPrice(product.price)}
                </td>
              )}
              <td role="cell" className={cell}>
                <span aria-hidden className={`${smallLabel} block`}>
                  Rating
                </span>
                {product.rating === null ? "Not rated" : `${product.rating} / 5`}
              </td>
              <td
                role="cell"
                className={`${cell} ${unit ? "max-md:col-span-3 max-md:-mt-1" : ""}`}
              >
                <span aria-hidden className={smallLabel}>
                  Value score{" "}
                </span>
                <span className="font-bold">{product.score}</span>
                <span className="text-muted"> / 100</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
