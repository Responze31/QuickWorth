"use client";

import { useRef, useState } from "react";
import { formatBudget } from "@/lib/format";
import { splitBudget } from "@/lib/query";
import { searchProducts } from "@/lib/search-products";
import type { SearchResult } from "@/lib/types";
import { ResultsTable } from "./results-table";
import { ResultsSkeleton } from "./results-skeleton";
import { SearchForm } from "./search-form";
import { WinnerTicket } from "./winner-ticket";

type Request = { query: string; budget: number | null };
type State =
  | { status: "idle" }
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
  const [query, setQuery] = useState("");
  const [budget, setBudget] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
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

  const home = state.status === "idle";

  function goHome() {
    latest.current++;
    setQuery("");
    setBudget("");
    setState({ status: "idle" });
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header
        className={
          home
            ? "flex grow flex-col bg-shelf"
            : "bg-ink text-white [--focus:var(--color-shelf)]"
        }
      >
        <div
          className={`mx-auto flex w-full max-w-7xl px-5 sm:px-8 ${
            home
              ? "grow flex-col py-6"
              : "flex-wrap items-baseline gap-x-10 gap-y-4 py-5"
          }`}
        >
          <button
            type="button"
            onClick={goHome}
            className="cursor-pointer self-start text-xl font-black font-stretch-condensed"
          >
            SwiftWorth
          </button>
          <div className={home ? "my-auto py-8" : "contents"}>
            <SearchForm
              compact={!home}
              query={query}
              budget={budget}
              onQueryChange={setQuery}
              onBudgetChange={setBudget}
              onSubmit={() => submit(query, budget)}
            />
          </div>
          <h1 className={home ? "max-w-xl text-lg leading-snug" : "sr-only"}>
            Type a product and a budget. Get five options ranked by what you get
            for the money.
          </h1>
        </div>
      </header>

      {home && (
        <section aria-label="Example searches" className="bg-ink">
          <ul className="mx-auto grid max-w-7xl gap-3 px-5 pb-6 sm:grid-cols-3 sm:gap-5 sm:px-8 sm:pb-8">
            {examples.map((example) => (
              <li key={example.query}>
                <button
                  type="button"
                  onClick={() => submit(example.query, example.budget)}
                  className="flex w-full cursor-pointer items-end justify-between gap-4 rounded-b-lg bg-white px-5 py-3 text-left [--focus:var(--color-shelf)] hover:bg-shelf max-sm:not-first:rounded-t-lg sm:py-5"
                >
                  <span className="leading-tight font-semibold">
                    {example.query} under
                  </span>{" "}
                  <span className="text-5xl leading-[0.8] font-black font-stretch-extra-condensed sm:text-7xl">
                    £{example.budget}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p role="status" className="sr-only">
        {state.status === "loading" && "Searching"}
        {state.status === "done" &&
          `${state.result.products.length} results for ${describe(state.request)}`}
      </p>

      {state.status !== "idle" && (
        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
          {state.status === "loading" && <ResultsSkeleton />}

          {state.status === "error" && (
            <section role="alert">
              <h2 className="text-5xl leading-none font-black text-alert font-stretch-extra-condensed">
                The search for {describe(state.request)} failed
              </h2>
              <p className="mt-4 text-lg">
                Check your connection, then run it again.
              </p>
              <button
                type="button"
                onClick={() => run(state.request)}
                className="mt-6 cursor-pointer rounded-md bg-ink px-6 py-4 text-lg font-bold text-white hover:bg-black"
              >
                Search again
              </button>
            </section>
          )}

          {state.status === "done" && state.result.products.length === 0 && (
            <section>
              <h2 className="text-5xl leading-none font-black font-stretch-extra-condensed">
                Nothing found for {describe(state.request)}
              </h2>
              <p className="mt-4 max-w-xl text-lg">
                {state.request.budget === null
                  ? "Try a broader product name."
                  : "Raise the budget or try a broader product name."}{" "}
                The sample data covers headphones, protein staples and SSDs.
              </p>
            </section>
          )}

          {state.status === "done" && state.result.products.length > 0 && (
            <section>
              <h2 className="sr-only">
                Best value for {describe(state.request)}
              </h2>
              <WinnerTicket
                products={state.result.products}
                budget={state.request.budget}
              />
              <div className="mt-10 mb-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                <h3 className="text-2xl font-bold">
                  {state.result.products.length === 1
                    ? "The only match"
                    : `How the ${state.result.products.length} compare`}
                </h3>
                <p className="text-muted">
                  {state.result.products[0].unitCost !== null
                    ? "Score out of 100: 70% unit cost, 30% rating."
                    : "Score out of 100: 60% rating, 40% price."}{" "}
                  Sample products, invented prices.
                </p>
              </div>
              <ResultsTable
                products={state.result.products}
                budget={state.request.budget}
              />
            </section>
          )}
        </main>
      )}
    </div>
  );
}
