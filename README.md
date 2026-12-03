# Service Dashboard

A one-page dashboard that shows which service needs attention this morning.

## Run (single command)

```bash
npm install && npm start     # open http://localhost:3000
```

## Run

```bash
npm install
npm start     # open http://localhost:3000
npm test
```

## Files

| File | What it does |
|---|---|
| `data.js` | Cleans the raw data |
| `stats.js` | Totals, plus this week vs last week per service |
| `server.js` | Express API: `/api/dashboard`, `/api/services`, `/api/issues` |
| `public/index.html` | The page |
| `test/data.test.js` | Tests |

## What the page shows

- **Alert**: any service whose error rate or p95 is up 1.5x compared with the week before.
  With this data it flags **search** (error rate 0.84% → 2.70%, p95 264 → 1102 ms).
- **3 numbers**: error rate, median p95, total cost.
- **Table**: each service, last 7 days vs the 7 days before.
- **Chart**: daily error rate per service.
- **Filters**: service and date range.

I compare week against week, not day against day, because traffic drops about 40% every weekend.

## Data problems and what I did

| Problem | What I did |
|---|---|
| Duplicate row (payments-api, Oct 12) | Removed |
| `"Payments-API"` on Oct 19 | Renamed to **web-gateway**. Its numbers match web-gateway, and web-gateway had no row that day. Just lowercasing it would have counted payments-api twice. |
| Negative cost (search, Oct 9) | Ignored in the total cost |
| Missing p95 (2 rows) | Left empty, not 0, so the median isn't pulled down |
| Rows out of date order | Sorted by date |

## One thing I'd change

Check the data when it comes in (known service names, no negative costs) and reject bad rows,
instead of fixing them afterwards. Renaming "Payments-API" is a reasoned guess, but still a guess.
