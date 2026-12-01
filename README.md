# PMM Toolkit

**A free, browser-based workspace for product marketers.** Seven tools that take you from strategy to launch: positioning, messaging, launch planning, competitive battlecards, ICP scoring, pricing research and SaaS unit economics. Every tool exports to Markdown, so the output drops straight into Notion, Confluence, Google Docs or a slide.

**[Try it live →](https://anjaleemohanaan-sudo.github.io/pmm-toolkit/)**

![Positioning canvas](docs/positioning.png)

## Why I built this

Product marketing frameworks usually live in scattered slide templates and spreadsheets. Most of them are blank pages, and very few show you the finished output as you work. I wanted one place that:

- turns each framework into a guided form with a **live, shareable output**
- opens on a **worked example**, a fictional agency SaaS product called *Tallyboard*, so you can see what “good” looks like before starting
- does the **maths** that PMMs often do by hand: launch tiering, weighted ICP scores, Van Westendorp curves, LTV:CAC and payback
- keeps everything **private**: no account, no backend, and data stays in your browser

## The tools

| # | Tool | What it does |
|---|---|---|
| 1 | **Positioning canvas** | April Dunford’s five components (alternatives → unique attributes → value → best-fit customers → market category). Writes a draft positioning statement as you type. Optional: draft the canvas with Claude from a product description. |
| 2 | **Messaging house** | Value proposition, three pillars with proof points, and the lead message for each persona. |
| 3 | **Launch tier planner** | Six weighted questions tier the launch (Tier 1, 2 or 3), then generate a dated checklist sized to that tier, from T−56 days to the T+30 retrospective. Tick tasks off as you go. |
| 4 | **Battlecard builder** | Why we win, where they’re strong, when they win, landmine questions and objection handling, laid out as a one-page card for Sales. |
| 5 | **ICP account scorer** | Weighted fit criteria, accounts rated against them, and a ranked list split into A/B/C tiers for ABM. |
| 6 | **Pricing research** | Van Westendorp price sensitivity: paste survey responses and get the acceptable price range, optimal price point and indifference point, with a chart. |
| 7 | **SaaS metrics** | CAC, LTV, LTV:CAC, CAC payback, NRR, GRR and annualised churn, each with a benchmark rating. |

| Launch tiering | Van Westendorp pricing |
|---|---|
| ![Launch planner](docs/launch.png) | ![Pricing research](docs/pricing.png) |

## Product decisions

- **Example first, blank second.** An empty framework is intimidating, so every tool opens with a realistic example. “Reset to example” brings it back at any time.
- **Opinionated, but transparent.** The launch tier thresholds, ICP grades and metric benchmarks are visible in the UI and easy to change in `js/core.js`. They are rules of thumb, not laws.
- **AI as a first draft, not the answer.** Claude can fill the positioning canvas from a short description, but the output lands in editable fields and the app says plainly that it’s a starting point. It uses your own API key, stored only in your browser.
- **Markdown out.** PMM work ends up in docs, decks and wikis, so every tool exports clean Markdown, prints to PDF, and the whole workspace saves and loads as JSON.
- **No build step, no dependencies.** It’s plain HTML, CSS and JavaScript, so it is easy to fork, audit and host for free.

## Run it

**Online:** use the live link above.

**Locally:**

```bash
git clone https://github.com/anjaleemohanaan-sudo/pmm-toolkit.git
cd pmm-toolkit
npm start          # serves the folder at http://localhost:3000
```

You can also open `index.html` directly, but some browsers don’t keep saved work for files opened that way.

**Tests** (Node 18+, no installs needed):

```bash
npm test
```

The tests cover the calculations: positioning statement grammar, tier thresholds, launch dates, ICP weighting, CSV parsing, Van Westendorp intersections, SaaS metrics and every Markdown export.

## Deploy your own copy (free)

1. Fork this repo.
2. In **Settings → Pages**, set the source to **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Your copy will be live at `https://<your-username>.github.io/pmm-toolkit/` in a minute or two.

## Templates

The [`templates/`](templates) folder has interview guides and a retrospective format that pair with the tools:

- [Win/loss interview guide](templates/win-loss-interview-guide.md): feeds the battlecard
- [Customer discovery interview guide](templates/customer-discovery-interview.md): feeds positioning and messaging
- [Launch retrospective](templates/launch-retrospective.md): closes the loop on the launch planner

## How it’s built

```
index.html          app shell
css/style.css       styles, including print and mobile layouts
js/core.js          all frameworks and calculations as pure functions (shared by the browser and the tests)
js/app.js           UI: forms, live previews, export, save/load, optional Claude drafting
tests/              Node test runner tests for core.js
templates/          Markdown templates
```

## Roadmap ideas

- Persona builder and buying-committee map
- Win/loss tagging that feeds battlecards automatically
- Message testing scorecard
- Export straight to Google Docs or Notion

## Licence

MIT. See [LICENSE](LICENSE). Frameworks are credited to their authors: positioning components from April Dunford’s *Obviously Awesome*, and the price sensitivity meter from Peter van Westendorp.
