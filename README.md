# QuickWorth

Type a product and a budget. QuickWorth shows five options ranked by price, rating and cost per unit.

The app runs on invented sample products. It does not fetch live prices yet.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The sample data needs no API keys. `npm run check-env` lists the keys that live search will need.

## How the value score works

Each product gets a score out of 100 from its price and its rating.

- If every result has a size in the same unit, the score is 70% cost per unit and 30% rating.
- If not, the score is 40% full price and 60% rating.

A product with no rating is scored as 3.5 stars.

The code is in `src/lib/rank.ts`.
