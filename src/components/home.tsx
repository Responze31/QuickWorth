"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

type Mode = "same" | "alternative";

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
const modes: Mode[] = ["same", "alternative"];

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

/** Picks the scene from the scroll position. CSS transitions play it, so it always finishes. */
function useScenes() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current!;
    let current = 0;

    const pick = () => {
      const length = (root.offsetHeight - innerHeight) / (scenes.length - 1);
      const position = scrollY / length;
      // The extra 0.05 stops the scene flickering when the scroll rests on a boundary.
      if (Math.abs(position - current) < 0.55) return;
      root.dataset.from = scenes[current];
      current = Math.max(0, Math.min(scenes.length - 1, Math.round(position)));
      root.dataset.scene = scenes[current];
    };
    const drift = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || current > 0) return;
      root.style.setProperty("--mx", (event.clientX / innerWidth - 0.5).toFixed(3));
      root.style.setProperty("--my", (event.clientY / innerHeight - 0.5).toFixed(3));
    };

    pick();
    addEventListener("scroll", pick, { passive: true });
    addEventListener("resize", pick);
    addEventListener("pointermove", drift, { passive: true });
    return () => {
      removeEventListener("scroll", pick);
      removeEventListener("resize", pick);
      removeEventListener("pointermove", drift);
    };
  }, []);

  return ref;
}

export function Home() {
  const scene = useScenes();
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("same");
  const [message, setMessage] = useState("");

  function startSearch() {
    input.current?.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div ref={scene} className="scene" data-mode={mode} data-scene="search">
      <div className="stage">
        <div className="sheet" aria-hidden />

        <header className="brand">QuickWorth</header>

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
                  "--drift": tile.drift,
                  "--shape": tile.shape,
                  "--turn": `${tile.turn}deg`,
                } as CSSProperties
              }
            >
              <div className="tile-drift">
                <div className="tile-face">
                  <div className="tile-shape" />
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
              // shortcut: no backend yet, replace with a call to /api/search on Day 2.
              setMessage("Live search isn't connected yet.");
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
                onChange={() => setMessage("")}
              />
              <label className="search-price">
                <span aria-hidden>£</span>
                <input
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
            <p
              role="status"
              className="search-message"
              data-show={message !== ""}
            >
              {message}
            </p>
          </form>

          <ol className="steps">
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
