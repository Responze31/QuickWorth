import { formatPrice, formatUnitCost, unitLabel } from "@/lib/format";
import { ratingForScore, unitBase, unitCost, UNRATED } from "@/lib/rank";
import type { Product, SearchResult } from "@/lib/types";

export const productKey = (p: Product) => `${p.retailer} ${p.name} ${p.price}`;

const STEPS = 200;
const scores = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const tickValues = [1, 1.5, 2, 3, 4, 5, 6, 8].flatMap((n) =>
  [0.001, 0.01, 0.1, 1, 10, 100, 1000].map((power) => n * power),
);

type Props = {
  products: Product[];
  result: SearchResult;
  budget: number | null;
  active: string | null;
  onActiveChange: (key: string | null) => void;
};

export function ValueMap({
  products,
  result,
  budget,
  active,
  onActiveChange,
}: Props) {
  const { unit } = result;
  const costOf = (p: Product) =>
    unit ? (p.unit_type === unit ? unitCost(p) : null) : p.price;
  const ratingOf = (p: Product) => p.rating ?? UNRATED;

  const plotted = products.flatMap((product) => {
    const cost = costOf(product);
    return cost && cost > 0 ? [{ product, cost }] : [];
  });
  const costs = plotted.map((p) => p.cost);
  const ratings = plotted.map((p) => ratingOf(p.product));

  // The score depends on cost ratios, so a log scale spaces equal ratios equally.
  const left = Math.log(Math.min(...costs) / 1.35);
  const right = Math.log(Math.max(...costs) * 1.3);
  const bottom = Math.min(...ratings) - 0.2;
  const top = Math.min(5.05, Math.max(...ratings) + 0.2);
  // Rounded so the server and the browser write identical styles.
  const percent = (share: number) => Math.round(share * 10000) / 100;
  const x = (cost: number) => percent((Math.log(cost) - left) / (right - left));
  const y = (rating: number) => percent((top - rating) / (top - bottom));

  const contours = scores.flatMap((score) => {
    const points = Array.from({ length: STEPS + 1 }, (_, i) => {
      const cost = Math.exp(left + ((right - left) * i) / STEPS);
      return [percent(i / STEPS), y(ratingForScore(score, cost, result))];
    });
    if (points.every(([, py]) => py < 0)) return [];
    const line = points.map(([px, py]) => `${px},${Math.max(-5, Math.min(105, py))}`);
    const inside = points.filter(([px, py]) => py > 5 && py < 90 && px < 96);
    return [{ score, line, label: inside.at(-1) }];
  });

  const formatCost = unit ? formatUnitCost : formatPrice;
  const allTicks = tickValues
    .filter((v) => Math.log(v) > left && x(v) < 95 && x(v) > 3)
    .sort((a, b) => a - b);
  const ratingTicks = Array.from({ length: 11 }, (_, i) => 3 + i * 0.2).filter(
    (r) => y(r) > 4 && y(r) < 93,
  );

  const rankOf = new Map(result.products.map((p, i) => [productKey(p), i]));
  const marks = plotted
    .map(({ product, cost }) => {
      const key = productKey(product);
      return {
        product,
        cost,
        key,
        rank: rankOf.get(key) ?? null,
        over: budget !== null && product.price > budget,
        px: x(cost),
        py: y(ratingOf(product)),
      };
    })
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));

  const budgetX = !unit && budget !== null ? x(budget) : null;

  // Name products in rank order, on whichever side is free of marks, names and the budget line.
  const taken = marks.map(({ px, py }) => ({ from: px - 1.5, to: px + 1.5, py }));
  const sides = new Map<string, "left" | "right">();
  for (const { key, product, rank, px, py } of marks) {
    const width = product.name.length * (rank === 0 ? 0.85 : 0.66) + 3;
    const side = (["right", "left"] as const).find((name) => {
      const [from, to] =
        name === "right" ? [px + 1.6, px + width] : [px - width, px - 1.6];
      const free =
        from > 5 &&
        to < 99 &&
        !(budgetX !== null && from < budgetX && to > budgetX) &&
        !(budgetX !== null && px <= budgetX && from >= budgetX) &&
        !taken.some((t) => Math.abs(t.py - py) < 6.5 && t.from < to && t.to > from);
      if (free) taken.push({ from, to, py });
      return free;
    });
    if (side) sides.set(key, side);
  }

  return (
    <figure
      aria-label={`Map of ${plotted.length} products by ${unit ? "unit cost" : "price"} and rating`}
      className="border-y border-line bg-ground"
    >
      <div
        className="relative h-[26rem] overflow-hidden md:h-[30rem]"
        onPointerLeave={() => onActiveChange(null)}
      >
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          {contours.map(({ score, line }) => (
            <g key={score}>
              <polygon
                points={`0,-5 ${line.join(" ")} 100,-5`}
                className="fill-value"
                fillOpacity={0.1}
              />
              <polyline
                points={line.join(" ")}
                fill="none"
                className="stroke-value"
                strokeOpacity={0.55}
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
        </svg>

        {contours.map(
          ({ score, label }) =>
            label && (
              <span
                key={score}
                aria-hidden
                className="absolute -translate-x-1/2 -translate-y-full pb-0.5 text-xs font-medium text-text"
                style={{ left: `${label[0]}%`, top: `${label[1]}%` }}
              >
                {score}
              </span>
            ),
        )}

        {budgetX !== null && budgetX < 100 && (
          <div
            aria-hidden
            className="absolute inset-y-0 right-0 border-l-2 border-text bg-ground/80"
            style={{ left: `${Math.max(0, budgetX)}%` }}
          >
            <span className="absolute top-2 left-3 text-sm font-bold whitespace-nowrap">
              Over budget
            </span>
          </div>
        )}

        {ratingTicks.map((rating) => (
          <span
            key={rating}
            aria-hidden
            className="absolute left-4 -translate-y-1/2 text-xs sm:left-8"
            style={{ top: `${y(rating)}%` }}
          >
            {rating.toFixed(1)}
          </span>
        ))}
        {allTicks.map((cost, i) => budgetX !== null && Math.abs(x(cost) - budgetX) < 2 ? null : (
          <span
            key={cost}
            aria-hidden
            className={`absolute bottom-2 -translate-x-1/2 text-xs ${i % 2 ? "max-md:hidden" : ""}`}
            style={{ left: `${x(cost)}%` }}
          >
            {formatCost(cost).replace(".00", "")}
          </span>
        ))}

        {marks.map(({ product, cost, key, rank, over, px, py }) => {
          const side = sides.get(key);
          const flip = side ? side === "left" : px > 60;
          const on = active === key;
          const detail = `${product.name}, ${formatCost(cost)}${unit ? ` ${unitLabel[unit]}` : ""}, ${product.rating === null ? "not rated" : `rated ${product.rating}`}${over ? ", over budget" : ""}`;
          return (
            <div
              key={key}
              className={`absolute ${on ? "z-20" : rank === 0 ? "z-10" : ""}`}
              style={{ left: `${px}%`, top: `${py}%` }}
            >
              <button
                type="button"
                aria-label={detail}
                onPointerEnter={() => onActiveChange(key)}
                onFocus={() => onActiveChange(key)}
                onBlur={() => onActiveChange(null)}
                className="absolute grid size-11 -translate-1/2 cursor-default place-items-center rounded-full"
              >
                <span
                  className={`grid place-items-center rounded-full font-bold ${
                    rank === null
                      ? over
                        ? "size-3 border-2 border-muted"
                        : "size-3 bg-text"
                      : rank === 0
                        ? "size-10 bg-text text-xl text-ground"
                        : "size-6 bg-text text-sm text-ground"
                  } ${on ? "outline-2 outline-offset-3 outline-text" : ""}`}
                >
                  {rank !== null && rank + 1}
                </span>
              </button>
              {(on || side) && (
                <span
                  aria-hidden
                  className={`pointer-events-none absolute w-max max-w-56 -translate-y-1/2 leading-tight ${flip ? "right-6 text-right" : "left-6"} ${rank === 0 ? "mx-1 text-lg font-bold md:max-w-none" : "text-sm md:max-w-none"} ${over ? "text-muted" : ""} ${on ? "bg-well px-2 py-1.5 text-text" : "max-md:hidden"}`}
                >
                  {product.name}
                  {on && (
                    <span className="block text-sm font-normal text-muted">
                      {formatCost(cost)}
                      {unit && ` ${unitLabel[unit]}`},{" "}
                      {product.rating === null
                        ? "not rated"
                        : `rated ${product.rating}`}
                    </span>
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <figcaption className="border-t border-line bg-ground">
        <span className="mx-auto block max-w-7xl px-4 py-3 text-sm text-muted sm:px-8">
          Rating goes up the side and{" "}
          {unit
            ? `cost per ${unitBase[unit] === 100 ? `100${unit}` : unitLabel[unit].replace("per ", "")}`
            : "price"}{" "}
          goes along the bottom. Darker green is better value, and each line
          marks one value score.
        </span>
      </figcaption>
    </figure>
  );
}
