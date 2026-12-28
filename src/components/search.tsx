"use client";

import { useRef, useState } from "react";
import { splitBudget } from "@/lib/query";
import { example, searchProducts } from "@/lib/search-products";
import type { Product } from "@/lib/types";
import { Results } from "./results";
import { ResultsSkeleton } from "./results-skeleton";
import { SearchForm } from "./search-form";

type State =
  | { status: "loading" | "error"; query: string }
  | { status: "done"; query: string; products: Product[] };

const examples = [
  { query: "wireless headphones", budget: "50" },
  { query: "high-protein staples", budget: "10" },
  { query: "SSD", budget: "100" },
];

const message = "mx-auto max-w-7xl px-4 py-12 sm:px-8";
const messageHeading = "text-3xl font-bold tracking-tight md:text-5xl";

export function Search() {
  const [query, setQuery] = useState(example.query);
  const [budgetText, setBudgetText] = useState(String(example.budget));
  const [budget, setBudget] = useState<number | null>(example.budget);
  const [state, setState] = useState<State>({ status: "done", ...example });
  const latest = useRef(0);

  async function run(query: string) {
    const id = ++latest.current;
    setState({ status: "loading", query });
    let next: State;
    try {
      next = { status: "done", query, products: await searchProducts(query) };
    } catch {
      next = { status: "error", query };
    }
    // A newer search may have started while this one was running.
    if (id === latest.current) setState(next);
  }

  function changeBudget(amount: number | null) {
    setBudget(amount);
    setBudgetText(amount === null ? "" : String(amount));
  }

  function submit(text: string, amountText: string) {
    const typed = splitBudget(text);
    if (!typed.query) return;
    setQuery(typed.query);
    changeBudget(typed.budget ?? (amountText ? Number(amountText) : null));
    // The same listings answer any budget, so a new budget alone needs no search.
    if (state.status !== "done" || state.query !== typed.query) run(typed.query);
  }

  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end gap-x-12 gap-y-4 px-4 py-4 sm:px-8">
          <h1 className="text-xl font-bold tracking-tight md:pb-2">QuickWorth</h1>
          <SearchForm
            query={query}
            budget={budgetText}
            onQueryChange={setQuery}
            onBudgetChange={setBudgetText}
            onSubmit={() => submit(query, budgetText)}
          />
          <p className="flex basis-full flex-wrap gap-x-5 text-sm text-muted">
            Try
            {examples.map((item) => (
              <button
                key={item.query}
                type="button"
                onClick={() => submit(item.query, item.budget)}
                className="cursor-pointer text-text underline decoration-line decoration-2 underline-offset-4 hover:decoration-text"
              >
                {item.query} under £{item.budget}
              </button>
            ))}
          </p>
        </div>
      </header>

      <main>
        <p role="status" className="sr-only">
          {state.status === "loading" && `Searching for ${state.query}`}
          {state.status === "done" &&
            `${state.products.length} products found for ${state.query}`}
        </p>

        {state.status === "loading" && <ResultsSkeleton />}

        {state.status === "error" && (
          <section role="alert" className={message}>
            <h2 className={`${messageHeading} text-alert`}>
              The search for {state.query} failed
            </h2>
            <p className="mt-3 text-lg text-muted">
              Check your connection, then search again.
            </p>
            <button
              type="button"
              onClick={() => run(state.query)}
              className="mt-6 h-11 cursor-pointer bg-text px-6 font-bold text-ground hover:bg-black"
            >
              Search again
            </button>
          </section>
        )}

        {state.status === "done" && state.products.length === 0 && (
          <section className={message}>
            <h2 className={messageHeading}>
              No products found for {state.query}
            </h2>
            <p className="mt-3 text-lg text-muted">
              Try a broader product name. The sample data covers headphones,
              protein staples and SSDs.
            </p>
          </section>
        )}

        {state.status === "done" && state.products.length > 0 && (
          <Results
            products={state.products}
            budget={budget}
            onBudgetChange={changeBudget}
          />
        )}
      </main>
    </>
  );
}
