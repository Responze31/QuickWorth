"use client";

import { useRef, useState } from "react";
import { formatBudget } from "@/lib/format";
import { splitBudget } from "@/lib/query";
import { example, searchProducts } from "@/lib/search-products";
import type { SearchResult } from "@/lib/types";
import { ResultsTable } from "./results-table";
import { ResultsSkeleton } from "./results-skeleton";
import { SearchForm } from "./search-form";
import { WinnerPanel } from "./winner-panel";

type Request = { query: string; budget: number | null };
type State =
  | { status: "loading" | "error"; request: Request }
  | { status: "done"; request: Request; result: SearchResult };

const examples = [
  { query: "wireless headphones", budget: "50" },
  { query: "high-protein staples", budget: "10" },
  { query: "SSD", budget: "100" },
];

const describe = ({ query, budget }: Request) =>
  budget === null ? query : `${query} under ${formatBudget(budget)}`;

export function Search() {
  const [query, setQuery] = useState(example.request.query);
  const [budget, setBudget] = useState(String(example.request.budget));
  const [state, setState] = useState<State>({ status: "done", ...example });
  const latest = useRef(0);

  async function run(request: Request) {
    const id = ++latest.current;
    setState({ status: "loading", request });
    let next: State;
    try {
      const result = await searchProducts(request.query, request.budget);
      next = { status: "done", request, result };
    } catch {
      next = { status: "error", request };
    }
    // A newer search may have started while this one was running.
    if (id === latest.current) setState(next);
  }

  function submit(queryText: string, budgetText: string) {
    const typed = splitBudget(queryText);
    if (!typed.query) return;
    const amount = typed.budget ?? (budgetText ? Number(budgetText) : null);
    setQuery(typed.query);
    setBudget(amount === null ? "" : String(amount));
    run({ query: typed.query, budget: amount });
  }

  return (
    <>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end gap-x-10 gap-y-4 px-4 py-4 sm:px-6">
          <h1 className="text-xl font-semibold md:pb-2">QuickWorth</h1>
          <SearchForm
            query={query}
            budget={budget}
            onQueryChange={setQuery}
            onBudgetChange={setBudget}
            onSubmit={() => submit(query, budget)}
          />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <ul aria-label="Example searches" className="mb-7 flex flex-wrap gap-2">
          {examples.map((item) => (
            <li key={item.query}>
              <button
                type="button"
                onClick={() => submit(item.query, item.budget)}
                className="cursor-pointer rounded-md border border-line px-3 py-1.5 text-sm text-muted hover:border-accent hover:text-text"
              >
                {item.query} under £{item.budget}
              </button>
            </li>
          ))}
        </ul>

        <p role="status" className="sr-only">
          {state.status === "loading" && `Searching for ${describe(state.request)}`}
          {state.status === "done" &&
            `${state.result.products.length} results for ${describe(state.request)}`}
        </p>

        {state.status === "loading" && <ResultsSkeleton />}

        {state.status === "error" && (
          <section role="alert">
            <h2 className="text-xl font-semibold text-alert">
              The search for {describe(state.request)} failed
            </h2>
            <p className="mt-2 text-muted">
              Check your connection, then search again.
            </p>
            <button
              type="button"
              onClick={() => run(state.request)}
              className="mt-5 h-11 cursor-pointer rounded-md border border-line bg-raised px-5 font-semibold hover:border-accent"
            >
              Search again
            </button>
          </section>
        )}

        {state.status === "done" && state.result.products.length === 0 && (
          <section>
            <h2 className="text-xl font-semibold">
              No products found for {describe(state.request)}
            </h2>
            <p className="mt-2 text-muted">
              {state.request.budget === null
                ? "Try a broader product name."
                : "Raise the budget or try a broader product name."}{" "}
              The sample data covers headphones, protein staples and SSDs.
            </p>
          </section>
        )}

        {state.status === "done" && state.result.products.length > 0 && (
          <section className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold">
                Best value for {describe(state.request)}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {state.result.products[0].unitCost !== null
                  ? "The value score is 70% unit cost and 30% rating."
                  : "The value score is 60% rating and 40% price."}{" "}
                These are sample products with invented prices.
              </p>
            </div>
            <WinnerPanel
              products={state.result.products}
              budget={state.request.budget}
            />
            <ResultsTable
              products={state.result.products}
              budget={state.request.budget}
            />
          </section>
        )}
      </main>
    </>
  );
}
