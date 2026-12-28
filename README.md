# SwiftWorth

Type a product and a budget, get the five best-value options ranked by price, rating and cost per unit.

The app currently runs on invented sample products. Live prices are the next step.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The sample data needs no API keys. `npm run check-env` lists the ones live search will need.

## How the value score works

Each product gets a score out of 100 from its price and its rating.

- When every result has a comparable size, price means cost per unit and counts for 70%. Rating counts for 30%.
- Otherwise price means the full price and counts for 40%. Rating counts for 60%.

The code is in `src/lib/rank.ts`.
