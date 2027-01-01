"use client";

import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import type { Preview, SearchMode, SearchReply, SearchStep } from "@/lib/types";
import { Checking } from "./checking";
import { Results } from "./results";

const copy = {
  same: {
    label: "Same product, lower price",
    headline: "Find it for less",
    steps: ["Search any product", "Line up every price", "Buy the cheapest"],
  },
  alternative: {
    label: "Cheaper alternative",
    headline: "Find one like it",
    steps: ["Search any product", "Line up similar specs", "Buy the better deal"],
  },
};
const modes: SearchMode[] = ["same", "alternative"];

// Scattered positions are offsets from the centre in vw and svh. `phone` clears the taller form.
// Tiles are in price order, cheapest first. Both x columns also ascend, so no two paths cross.
const tiles = [
  { price: 0.2, x: -43, y: 9, phone: [-38, -32], drift: 1.4, shape: "50%", turn: 0 },
  { price: 0.34, x: -34, y: -27, phone: [-25, 39], drift: 1, shape: "12%", turn: 45 },
  { price: 0.46, x: -25, y: 33, phone: [-12, -38], drift: 0.7, shape: "50% 50% 12% 12%", turn: 0 },
  { price: 0.6, x: 3, y: 36, phone: [1, 41], drift: 1, shape: "12% 50% 50% 50%", turn: 0 },
  { price: 0.72, x: 26, y: -34, phone: [14, -39], drift: 0.8, shape: "50% 12%", turn: 0 },
  { price: 0.86, x: 35, y: 26, phone: [27, 38], drift: 0.6, shape: "12% 12% 50% 50%", turn: 90 },
  { price: 1, x: 44, y: -6, phone: [40, -31], drift: 1.2, shape: "18%", turn: 0 },
];

const scenes = ["search", "gather", "prices", "end"];

/** What the page shows once someone searches. Null while it is the scrolling home page. */
type View =
  | { status: "loading" }
  | { status: "checking"; listings: Preview[]; kept: number[] | null }
  | { status: "done"; reply: SearchReply; mode: SearchMode }
  | { status: "failed"; error: string };

const broken = "Search isn't working right now. Try again in a minute.";

/** Reads the reply line by line, passing each step on as it arrives. The last line is the result. */
async function fetchResults(
  query: string,
  budget: number | null,
  mode: SearchMode,
  signal: AbortSignal,
  onStep: (step: SearchStep) => void,
) {
  const response = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, budget, mode }),
    signal,
  }).catch((error) => {
    if (signal.aborted) throw error;
    throw new Error("We couldn't connect. Check your internet and try again.");
  });
  if (!response.ok || !response.body)
    throw new Error((await response.json().catch(() => null))?.error ?? broken);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  while (true) {
    const { done, value } = await reader.read().catch((error) => {
      if (signal.aborted) throw error;
      throw new Error("The connection dropped. Check your internet and try again.");
    });
    if (done) throw new Error(broken);
    const lines = (text + value).split("\n");
    text = lines.pop()!;
    for (const line of lines) {
      const message = JSON.parse(line) as SearchStep | SearchReply | { error: string };
      if ("error" in message) throw new Error(message.error);
      if ("products" in message) return message;
      onStep(message);
    }
  }
}

/**
 * Picks the scene from the scroll position, or from the search while there is one.
 * CSS transitions play it, so it always finishes.
 */
function useScenes(status: View["status"] | null) {
  const ref = useRef<HTMLDivElement>(null);
  const searching = status !== null;

  useEffect(() => {
    if (status) ref.current!.dataset.scene = status === "loading" ? "gather" : "results";
  }, [status]);

  useEffect(() => {
    if (searching) return;
    const root = ref.current!;
    root.dataset.scene = scenes[0];
    let current = 0;
    let length = 1;
    let down = true;
    let turn = 0;

    const pick = () => {
      const position = scrollY / length;
      // A new direction counts after a tenth of a scene, so a resting finger can't flip the scene.
      if (down ? position > turn : position < turn) turn = position;
      else if (Math.abs(position - turn) > 0.1) {
        down = !down;
        turn = position;
      }
      // The next scene starts a third of the way there, whichever way the scroll is going.
      const next = down
        ? Math.max(current, Math.ceil(position - 0.35))
        : Math.min(current, Math.floor(position + 0.35));
      if (next === current) return;
      root.dataset.from = scenes[current];
      current = Math.max(0, Math.min(scenes.length - 1, next));
      root.dataset.scene = scenes[current];
      wake();
    };
    const measure = () => {
      length = (root.offsetHeight - innerHeight) / (scenes.length - 1);
      pick();
    };

    // Tiles lean away from the mouse. Only the tiles are written to, once a frame, until they settle.
    const leaning = [...root.querySelectorAll<HTMLElement>(".tile-drift")];
    const mouse = { x: 0, y: 0 };
    const lean = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      const goal = current === 0 ? mouse : { x: 0, y: 0 };
      const amount = 1 - Math.exp(-Math.min(now - last, 50) / 110);
      last = now;
      lean.x += (goal.x - lean.x) * amount;
      lean.y += (goal.y - lean.y) * amount;
      const settled = Math.hypot(goal.x - lean.x, goal.y - lean.y) < 0.001;
      if (settled) Object.assign(lean, goal);
      leaning.forEach((tile, i) => {
        const reach = tiles[i].drift * -48;
        tile.style.transform = `translate(${lean.x * reach}px, ${lean.y * reach}px)`;
      });
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || current > 0 || still.matches) return;
      mouse.x = event.clientX / innerWidth - 0.5;
      mouse.y = event.clientY / innerHeight - 0.5;
      wake();
    };

    measure();
    addEventListener("scroll", pick, { passive: true });
    addEventListener("resize", measure);
    addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", pick);
      removeEventListener("resize", measure);
      removeEventListener("pointermove", move);
      for (const tile of leaning) tile.style.transform = "";
    };
  }, [searching]);

  return ref;
}

export function Home() {
  const [view, setView] = useState<View | null>(null);
  const scene = useScenes(view?.status ?? null);
  const input = useRef<HTMLInputElement>(null);
  const price = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController>(null);
  const [mode, setMode] = useState<SearchMode>("same");

  /** Shows what the address says: a search, or the home page. */
  const open = useCallback(async () => {
    request.current?.abort();
    const params = new URLSearchParams(location.search);
    const query = params.get("q")?.trim() ?? "";
    const budget = Number(params.get("max")) || null;
    const find = params.get("find") === "alternative" ? "alternative" : "same";
    input.current!.value = query;
    price.current!.value = budget ? String(budget) : "";
    setMode(find);
    if (!query) return setView(null);

    const { signal } = (request.current = new AbortController());
    setView({ status: "loading" });
    scrollTo(0, 0);
    try {
      let shownAt = 0;
      let checkedAt = 0;
      const reply = await fetchResults(query, budget, find, signal, (step) => {
        if (signal.aborted) return;
        if ("listings" in step) {
          shownAt = performance.now();
          if (step.listings.length) setView({ status: "checking", listings: step.listings, kept: null });
          return;
        }
        checkedAt = performance.now();
        setView((now) => (now?.status === "checking" ? { ...now, kept: step.kept } : now));
      });
      // Long enough to see the wrong listings leave. Saved searches arrive at once, so they skip it.
      const seen = checkedAt - shownAt > 300;
      const wait = seen ? 900 - (performance.now() - checkedAt) : 0;
      if (wait > 0) await new Promise((done) => setTimeout(done, wait));
      if (!signal.aborted) setView({ status: "done", reply, mode: find });
    } catch (error) {
      if (!signal.aborted) setView({ status: "failed", error: (error as Error).message });
    }
  }, []);

  // Searches live in the address, so Back, refresh and shared links all work.
  useEffect(() => {
    const first = setTimeout(() => {
      if (new URLSearchParams(location.search).has("q")) void open();
    });
    addEventListener("popstate", open);
    return () => {
      clearTimeout(first);
      removeEventListener("popstate", open);
      request.current?.abort();
    };
  }, [open]);

  function go(address: string) {
    if (address !== location.pathname + location.search) history.pushState(null, "", address);
    void open();
  }

  function submit(find: SearchMode) {
    const params = new URLSearchParams({ q: input.current!.value.trim(), find });
    if (price.current!.value) params.set("max", price.current!.value);
    go(`/?${params}`);
  }

  function startSearch() {
    input.current?.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div
      ref={scene}
      className="scene"
      data-mode={mode}
      data-scene="search"
      data-view={view?.status}
    >
      <div className="stage">
        <div className="sheet" aria-hidden />

        <header className="brand">
          <Link
            href="/"
            prefetch={false}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              go("/");
            }}
          >
            QuickWorth
          </Link>
        </header>

        <div className="tiles" aria-hidden>
          {tiles.map((tile, i) => (
            <div
              key={tile.price}
              className="tile"
              data-winner={i === 0 || undefined}
              style={
                {
                  "--i": i,
                  "--price": tile.price,
                  "--x": tile.x,
                  "--y": tile.y,
                  "--phone-x": tile.phone[0],
                  "--phone-y": tile.phone[1],
                  "--shape": tile.shape,
                  "--turn": `${tile.turn}deg`,
                } as CSSProperties
              }
            >
              <div className="tile-drift">
                <div className="tile-face">
                  <div className="tile-shape" />
                  <div className="tile-shape" data-other />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bars" aria-hidden>
          {tiles.map((tile, i) => (
            <div
              key={tile.price}
              className="bar"
              style={{ "--i": i, "--price": tile.price } as CSSProperties}
            />
          ))}
        </div>

        <main>
          <div className="intro">
            <h1 className="headline">
              {modes.map((name) => (
                <span key={name} data-name={name} aria-hidden={name !== mode}>
                  {copy[name].headline}
                </span>
              ))}
            </h1>
            <div role="group" aria-label="What to find" className="switch">
              <span className="switch-thumb" aria-hidden />
              {modes.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === mode}
                  onClick={() => setMode(name)}
                >
                  {copy[name].label}
                </button>
              ))}
            </div>
          </div>

          <form
            role="search"
            className="search"
            onFocus={() => {
              // On small screens the bar scrolls away, so bring it back for keyboard users.
              if (matchMedia("(max-width: 63.9rem)").matches && scrollY > 0)
                scrollTo({ top: 0, behavior: "smooth" });
            }}
            onSubmit={(event) => {
              event.preventDefault();
              (document.activeElement as HTMLElement | null)?.blur();
              submit(mode);
            }}
          >
            <div className="search-bar">
              <input
                ref={input}
                type="search"
                required
                maxLength={300}
                placeholder="Product name or link"
                aria-label="Product name or link"
              />
              <label className="search-price">
                <span aria-hidden>£</span>
                <input
                  ref={price}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  placeholder="Max price"
                  aria-label="Max price in pounds, optional"
                />
              </label>
              <button type="submit">Search</button>
            </div>
          </form>

          <p
            role="status"
            className="searching"
            data-show={view?.status === "loading" || view?.status === "checking"}
          >
            {view?.status === "loading" && "Finding prices"}
            {view?.status === "checking" &&
              (view.kept
                ? `${view.kept.length} of ${view.listings.length} match`
                : `Checking ${view.listings.length} listings`)}
          </p>
          {view?.status === "checking" && <Checking listings={view.listings} kept={view.kept} />}
          {view?.status === "done" && (
            <Results
              reply={view.reply}
              mode={view.mode}
              onSwitch={() => submit(view.mode === "same" ? "alternative" : "same")}
            />
          )}
          {view?.status === "failed" && (
            <section className="results results-empty" role="alert">
              <div>
                <h1>{view.error}</h1>
                <div className="results-actions">
                  <button type="button" className="action" onClick={() => void open()}>
                    Try again
                  </button>
                </div>
              </div>
            </section>
          )}

          <ol className="steps" hidden={view !== null}>
            {copy[mode].steps.map((step, i) => (
              <li key={i}>
                <h2>{step}</h2>
              </li>
            ))}
          </ol>
          <button type="button" className="restart" onClick={startSearch}>
            Start a search
          </button>
        </main>
      </div>
    </div>
  );
}
