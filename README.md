# Halcyon Consumer Group — Global Growth Intelligence

A self-contained, browser-based commercial intelligence application for a fictional $36B global
consumer goods conglomerate. It identifies, quantifies, prioritizes and models the activation of
untapped revenue opportunities toward a **$1B incremental annual revenue** ambition over 36 months.

## Open

Open `dist/index.html` (or the root `index.html`) in any modern browser. No server, network,
database, credentials or build step is required at runtime — everything is bundled into one file,
including fonts and the world map geometry. All calculations run locally in the browser.

## Views

| # | View | What it answers |
|---|------|-----------------|
| 01 | Growth Command Center | Where the next billion comes from, probability-weighted |
| 02 | Global Opportunity Atlas | Country → category → brand → product → channel drill-down |
| 03 | Consumer Demand Intelligence | Emerging segments, unmet needs, innovation headroom |
| 04 | Competitive Intelligence | Share shifts, vulnerable rivals, price gaps |
| 05 | Revenue Architecture | Seven growth levers, de-duplicated into one opportunity pool |
| 06 | Commercial Investment Optimizer | Reallocate the $2.4B investment for contribution profit |
| 07 | Growth Simulator | Stress-test price, launch, distribution, response, marketing |
| 08 | Opportunity Activation | Governed initiatives, approvals, milestones, outcomes |
| +  | Signal → Revenue | Watch an emerging signal become an executed initiative |
| +  | Build the next billion | Constrained portfolio optimization vs. a manual selection |

## Enterprise model (synthetic, reconciles)

- $36.0B annual revenue · 28 brands · 6 categories · 75 countries
- 320 product lines · 18,000 retail partners · $2.4B commercial & marketing investment
- All figures are deterministic, industry-representative synthetic data.
- Opportunity estimates are de-duplicated across the seven growth levers so no revenue is
  counted twice; gross potential, capturable revenue, net incremental revenue and contribution
  profit are kept separate; historicals, forecasts, assumptions and simulations are labelled.

## Source layout

```
src/            modular source (data, engine, charts, views, styles)
assets/         woff2 fonts embedded at build time
build.py        bundles src → dist/index.html (single self-contained file)
dist/index.html the deliverable
```

Rebuild after editing `src/`:

```bash
python3 build.py
```

## Data & disclaimer

Halcyon Consumer Group and all of its brands, markets, competitors, consumers, financials and
initiatives are fictional. Everything shown is demonstration data and simulated execution,
built for strategy exploration — not investment advice.

*Built with HeartBeatAgents.*
