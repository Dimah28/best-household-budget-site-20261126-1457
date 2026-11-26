# Hearth Budget

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Dimah28/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Dimah28/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

**Hearth Budget** is a household budget site that runs entirely offline in your browser — no account, no server, no network requests. It was built for make.fun's ["Make the best household budget site"](https://make.fun/bounty/best-household-budget-site-20261126-1457) bounty ($50 in USDC).

## What it does

- **Dashboard** — monthly income vs spending, money left, savings-goal progress, a spending-by-category donut chart, and recent transactions.
- **Transactions** — the full ledger: add, edit and delete entries (amount, category, date, note), filter by category, search by payee, running balance.
- **Budgets** — a monthly limit per category with progress bars, over/under amounts, and editable limits.
- **Goals** — savings goals with progress, one-click contributions, and a form to start a new goal.
- **Reports** — income vs spending over the last 3 months, top spending categories, and insights in plain language (what changed, what to do about it).

Everything is preloaded with realistic sample data for the Alvarez household (November 2026: $4,850 income, $3,146.42 spending, $1,703.58 left), and every change you make is saved in your browser (localStorage) — add a transaction and the dashboard, budgets and reports all update at once. Works on desktop and phone widths.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `app/` with any static file server. No build step, no dependencies, no network requests at runtime — just static files under `app/`.

## Hand in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22+, standard library only) copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `vendor/makefun-frontend.ts`.

## License

MIT — see [LICENSE](LICENSE).
