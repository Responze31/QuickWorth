"use client";

import { useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { splitBudget } from "@/lib/query";
import { searchProducts } from "@/lib/search-products";
import type { SearchResult } from "@/lib/types";
import { ResultsTable } from "./results-table";
import { ResultsSkeleton } from "./results-skeleton";
import { SearchForm } from "./search-form";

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
  budget === null ? query : `${query} under ${formatPrice(budget).replace(".00", "")}`;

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

  return (
    <>
      <header className="bg-shelf">
        <div className="mx-auto max-w-5xl px-5 pt-5 pb-9 sm:px-8 sm:pb-12">
          <p className="text-lg font-extrabold font-stretch-semi-condensed">
            SwiftWorth
          </p>
          <h1 className="mt-8 max-w-2xl text-lg leading-snug sm:mt-12">
            Type a product and a budget. Get five options ranked by what you get
            for the money.
          </h1>
          <SearchForm
            query={query}
            budget={budget}
            onQueryChange={setQuery}
            onBudgetChange={setBudget}
            onSubmit={() => submit(query, budget)}
          />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <p role="status" className="sr-only">
          {state.status === "loading" && "Searching"}
          {state.status === "done" &&
            `${state.result.products.length} results for ${describe(state.request)}`}
        </p>

        {state.status === "idle" && (
          <section>
            <h2 className="text-xl font-bold">Try one of these</h2>
            <ul className="mt-3 flex flex-col items-start">
              {examples.map((example) => (
                <li key={example.query}>
                  <button
                    type="button"
                    onClick={() => submit(example.query, example.budget)}
                    className="cursor-pointer py-2 text-left text-lg underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
                  >
                    {example.query} under £{example.budget}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {state.status === "loading" && <ResultsSkeleton />}

        {state.status === "error" && (
          <section role="alert">
            <h2 className="text-xl font-bold text-alert">
              The search for {describe(state.request)} failed
            </h2>
            <p className="mt-2">Check your connection, then run it again.</p>
            <button
              type="button"
              onClick={() => run(state.request)}
              className="mt-5 cursor-pointer rounded-md bg-ink px-5 py-3 font-bold text-white"
            >
              Search again
            </button>
          </section>
        )}

        {state.status === "done" && state.result.products.length === 0 && (
          <section>
            <h2 className="text-xl font-bold">
              Nothing found for {describe(state.request)}
            </h2>
            <p className="mt-2">
              {state.request.budget === null
                ? "Try a broader product name."
                : "Raise the budget or try a broader product name."}{" "}
              The sample data covers headphones, protein staples and SSDs.
            </p>
          </section>
        )}

        {state.status === "done" && state.result.products.length > 0 && (
          <ResultsTable
            title={describe(state.request)}
            result={state.result}
          />
        )}
      </main>
    </>
  );
}
