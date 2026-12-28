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
// Tiles are in price order, so the first one is the cheapest.
const tiles = [
  { price: 0.2, x: -36, y: -27, phone: [-34, -33], depth: 1, shape: "50%", turn: 0 },
  { price: 0.34, x: 37, y: 25, phone: [32, 41], depth: 0.6, shape: "12%", turn: 45 },
  { price: 0.46, x: -41, y: 9, phone: [4, -39], depth: 1.4, shape: "50% 50% 12% 12%", turn: 0 },
  { price: 0.6, x: 34, y: -32, phone: [36, -30], depth: 0.8, shape: "12% 50% 50% 50%", turn: 0 },
  { price: 0.72, x: -27, y: 34, phone: [-32, 39], depth: 0.7, shape: "50% 12%", turn: 0 },
  { price: 0.86, x: 42, y: -5, phone: [-10, 43], depth: 1.2, shape: "12% 12% 50% 50%", turn: 90 },
  { price: 1, x: 6, y: 38, phone: [12, 36], depth: 1, shape: "18%", turn: 0 },
];

function sceneAt(progress: number) {
  if (progress < 0.06) return "search";
  if (progress < 0.24) return "leaving";
  return progress < 0.88 ? "prices" : "end";
}

/** Writes scroll progress and pointer position to CSS variables, outside React so scrolling never re-renders. */
function useSceneMotion() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = ref.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let progress = 0;
    let frame = 0;

    const target = () => {
      const raw = scrollY / Math.max(1, scene.offsetHeight - innerHeight);
      const clamped = Math.min(1, Math.max(0, raw));
      // With reduced motion the scene cuts between its four still states.
      return reduced.matches
        ? [0, 0.36, 0.64, 1][Math.round(clamped * 3)]
        : clamped;
    };
    const step = () => {
      const goal = target();
      progress += (goal - progress) * (reduced.matches ? 1 : 0.14);
      if (Math.abs(goal - progress) < 0.0005) progress = goal;
      scene.style.setProperty("--p", progress.toFixed(4));
      scene.dataset.scene = sceneAt(progress);
      frame = progress === goal ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      frame ||= requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      if (reduced.matches || event.pointerType !== "mouse") return;
      scene.style.setProperty("--mx", (event.clientX / innerWidth - 0.5).toFixed(3));
      scene.style.setProperty("--my", (event.clientY / innerHeight - 0.5).toFixed(3));
    };

    wake();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      removeEventListener("pointermove", move);
    };
  }, []);

  return ref;
}

export function Home() {
  const scene = useSceneMotion();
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
                  "--depth": tile.depth,
                  "--shape": tile.shape,
                  "--turn": `${tile.turn}deg`,
                } as CSSProperties
              }
            >
              <div className="tile-face">
                <div className="tile-shape" />
              </div>
              <div className="tile-bar" />
            </div>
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
