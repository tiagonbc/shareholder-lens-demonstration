# Shareholder Lens Demonstration

A working demonstration of shareholder analysis for an investor relations client, built by Tiago Costa as a work sample for a Capital Markets Analyst role.

**Everything in it is invented**: the company (Northlake Renewables), its five peers, all 60 investors, every holding and every price. It is not affiliated with, or endorsed by, Nasdaq. No logo or wordmark is used.

## What it answers

| Page | Question | What is on it |
|---|---|---|
| Owners | Who owns the company? | Ownership map by investor type or by change, mix over eight quarters, top 10 holders, three things to tell the client |
| Movers | Who moved this quarter? | Buyers and sellers, how many investors did what, and a next step for each holder (defend, win back, welcome, reinforce) |
| Peers & targets | How do we compare, and who should we meet? | Six ownership measures against five peers, and a 0 to 100 fit score for investors who own the peers but not the client |
| Market | What did the stock do? | Price against the peer median, daily volume, events, and a short commentary written by fixed rules |
| Client brief | What do we send? | A one-page brief built from the same numbers; prints or saves as PDF |

Click any investor to open a card with its position history and what else it owns. The quarter selector in the header moves every page.

## How it is built

- `docs/assets/data.js` builds the world from one seed, so every visit and every test sees the same numbers. Eight stories are written into the data on purpose (for example, an income fund selling three quarters in a row).
- `docs/assets/engine.js` is the analysis: shareholder list, changes, investor mix, peer measures, targeting score, commentary. Pure functions, no page code.
- `docs/assets/charts.js` and `app.js` draw the pages. No libraries, no build step.
- `tests/engine.test.mjs` has 15 tests. They check that the numbers reconcile and that the analysis finds each planted story without being told where it is.

## Run it

```
python -m http.server 8797 --directory docs
node --test tests/engine.test.mjs
```

## Limits

The data is simulated. A real desk would read regulatory filings (13F, fund reports, insider and early-warning reports), shareholder identification work and the client's own meeting log. Trading days are weekdays only; holidays are not modelled.
