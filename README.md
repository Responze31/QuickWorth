# QuickWorth

[![Tests](https://github.com/Responze31/QuickWorth/actions/workflows/test.yml/badge.svg)](https://github.com/Responze31/QuickWorth/actions/workflows/test.yml)

Search any product. QuickWorth finds the same one at a lower price, or a cheaper alternative with similar specs. It searches UK shops.

**Try it at https://quick-worth.vercel.app**

![A search finds listings, drops the ones that don't match, then lines up the prices](docs/demo.gif)

## The problem

Sort a shopping search by price and the top results are rarely the product. They are cases, used items, monthly payments and raffle tickets. An early version of this app said the cheapest PS5 was £1.97. It was a prize draw entry.

QuickWorth removes those listings before it compares prices.

## How it works

```mermaid
flowchart LR
  A[Search] --> B{Searched today?}
  B -- yes --> C[Upstash Redis]
  B -- no --> D[Google Shopping, via Serper]
  C --> E[LLM labels each title]
  D --> E
  E --> F[Code checks the labels and removes bad listings]
  F --> G[Code ranks by price, size and rating]
  G --> H[Top 5]
```

The LLM only reads titles. It says whether each listing is the product, an accessory, used or something else, and copies out sizes and specs. It never sees a price. Code does every calculation, and it ignores any size or spec that isn't in the title, because the LLM sometimes invents them.

The page shows the listings as soon as Google returns them, then drops the wrong ones once they are checked. The server streams each step as a line of JSON.

## How accurate it is

The accuracy test has 428 listings from 15 real searches, each labelled right, wrong or unclear. The app removes 92% of the wrong listings and keeps 92% of the right ones.

| | Wrong listings removed | Right listings kept |
|---|---|---|
| LLM only | 87 of 148 (59%) | 232 of 235 (99%) |
| LLM and code | 136 of 148 (92%) | 217 of 235 (92%) |

Ten of the searches were used to improve the filters. The other five were saved afterwards as a fair check. On those, the first run removed all 59 wrong listings and kept 55 of 64 right ones. That is a small sample, and it was easier than the first ten, where the app removes 77 of 89. Twin packs and special editions are still the most common mistakes.

The test changed the design. The first model called an iPhone 16 Pro the same product as an iPhone 16. Switching to a larger model, with the small one as a backup, made the LLM far better at catching wrong listings by itself. It also showed that one of my new rules hid good results, so I removed it. That happened after the first run on the five new searches, and it brought one result back.

Run `npm run eval` to see the current scores and every mistake. It needs no API keys. The labels and rules are in [`evals/`](evals).

## When something fails

- **The LLM is down:** a second model takes over.
- **Both models fail, or the daily search credits run out:** the page shows the last checked results for that search, with their date.
- **Nothing is saved:** the page shows unchecked listings and says so, or asks you to try again later.
- **Someone floods the site:** each visitor gets 20 searches an hour, and the whole site has a daily credit limit.

## What breaks first at scale

Everything runs on free plans. The LLM's limit per minute goes first, because one search uses a large share of it. A paid plan fixes that. Search credits come next. Results are shared between visitors for a day, so popular products cost nothing extra.

## Limits

- Google returns about 40 listings for a search, and they change. QuickWorth finds the cheapest of those, not of every shop.
- Some buttons open the Google listing, because the shop's own page couldn't be found.
- Alternatives are matched by product type, so some are looser swaps than others.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Searching needs the free API keys listed in `.env.example`. `npm run check-env` shows any that are missing.

`npm test` runs the unit tests and `npm run eval` runs the accuracy test.

Built with Next.js, TypeScript, Tailwind CSS, Upstash Redis, Serper, Groq and Vitest.
