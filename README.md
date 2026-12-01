# PMM Toolkit

**A free, browser-based go-to-market workspace for product marketers.** Nineteen connected tools take you from picking a beachhead segment to launching and pricing: segment selection, ICP scoring, customer journeys, funnel planning, SWOT, competitor analysis, positioning, messaging, brand marketing plan, brand checklist, sales pitch, battlecards, sales plan, roadmap, launch planning, launch comms, pricing research and SaaS metrics.

Every tool opens with a worked example, shows a live output as you type, and exports to Markdown or PDF.

**[Try it live →](https://anjaleemohanaan-sudo.github.io/pmm-toolkit/)**

![Positioning canvas](docs/positioning.png)

## Why I built this

Product marketing frameworks usually live in scattered slide templates and spreadsheets. Most are blank pages, they don’t talk to each other, and few show what “good” looks like. I wanted one place that:

- turns the frameworks I use most into **guided forms with live, shareable outputs**
- **connects the work**: the sales pitch is drafted from your positioning, messaging and battlecard; the sales plan pulls in your beachhead segment, ICP, personas, competitors and funnel targets; the launch countdown email pulls team status from the launch planner
- opens on a **worked example**, a fictional agency SaaS product called *Tallyboard*, so every tool shows a finished answer before you start
- does the **maths** PMMs often do by hand: segment and account scoring, funnel back-planning, launch tiering, Van Westendorp curves, LTV:CAC and payback
- keeps everything **private**: no account, no backend, and data stays in your browser

## The tools

### Market & customers
| Tool | What it does |
|---|---|
| **Beachhead segment** | Score candidate segments on burning pain, willingness to pay, growth, ease of access, expansion path and existing proof. Then write the Early Customer Profile and track desirability, feasibility and viability. *Based on Maja Voje’s* Go-To-Market Strategist. |
| **ICP account scorer** | Weighted fit criteria, accounts rated against them, and a ranked A/B/C list for ABM. |
| **Customer journey map** | Stages × goals, actions, touchpoints, thoughts, pain points, opportunities and owners, with an emotion curve. |
| **Funnel builder** | Works backwards from a revenue target and deal size to the volume needed at each stage, then compares it with actuals to find the biggest leak. |

### Strategy & positioning
| Tool | What it does |
|---|---|
| **SWOT analysis** | The classic grid, plus a TOWS matrix that turns it into SO / WO / ST / WT strategy options. |
| **Competitor analysis** | Landscape table, a capability matrix with coverage scores, a 2×2 positioning map, and head-to-head counterpoints. |
| **Positioning canvas** | April Dunford’s five components, a draft positioning statement and a market-category strategy (head-to-head, big fish in a small pond, or creating a new game). It can optionally draft the canvas with Claude. *Based on* Obviously Awesome. |
| **Messaging house** | Value proposition, three pillars with proof points, and a lead message for each persona. |
| **Brand marketing plan** | A year of brand work across the seven areas a brand marketer owns (strategy, identity, campaigns, governance, reputation, employer brand, measurement), shown as a quarterly board with a one-click starter task list. A brand-health scorecard tracks each metric against a straight-line path to target and flags it on track, behind or off track. A coverage view shows any area with no work planned. |
| **Brand checklist** | Brand profile (purpose, personality, voice, colours, fonts) with an automatic WCAG contrast check for every brand colour, plus a 36-item checklist from foundations to measurement, with owners, notes and progress by section. |
| **Product portfolio** | Classifies each product by how it’s bought and places it on the product life cycle, with marketing focus by stage. |

### Sales
| Tool | What it does |
|---|---|
| **Sales pitch** | April Dunford’s pitch structure. The setup covers insight, alternatives and trade-offs, and the perfect world. The follow-through covers introduction, differentiated value, proof, objections and the ask. It drafts itself from your positioning, messaging and battlecard. *Based on* Sales Pitch. |
| **Battlecard builder** | A one-page card: why we win, where they’re strong, when they win, landmine questions and objection handling. |
| **Sales plan** | Mission, team, target market, positioning, competitors, marketing support, prospecting, action plan, goals and budget. Pulls from six other tools. |

### Plan & launch
| Tool | What it does |
|---|---|
| **Product roadmap** | A twelve-month, quarter-by-quarter Gantt by team, with status. |
| **Launch planner** | Six weighted questions tier the launch (1, 2 or 3) and generate a dated checklist. It also tracks team readiness (red/amber/green) and a social and PR schedule. |
| **Launch comms** | Generates two internal emails: a product update (what it is, why it matters, how it works, who gets it) and a launch countdown with status by team. |

### Pricing & metrics
| Tool | What it does |
|---|---|
| **Pricing research** | Van Westendorp price sensitivity: acceptable range, optimal price point and indifference point, with a chart. |
| **SaaS metrics** | CAC, LTV, LTV:CAC, payback, NRR, GRR and annualised churn, each with a benchmark rating. |

| Beachhead segment (Maja Voje) | Sales pitch (April Dunford) |
|---|---|
| ![Beachhead segment](docs/beachhead.png) | ![Sales pitch](docs/pitch.png) |

| Funnel builder | Competitor analysis |
|---|---|
| ![Funnel builder](docs/funnel.png) | ![Competitor analysis](docs/competitors.png) |

| Customer journey map | Launch planner |
|---|---|
| ![Customer journey](docs/journey.png) | ![Launch planner](docs/launch.png) |

| Brand marketing plan | Brand checklist |
|---|---|
| ![Brand marketing plan](docs/brandplan.png) | ![Brand checklist](docs/brand.png) |

## Product decisions

- **Start narrow.** The toolkit begins with the beachhead segment, not the positioning canvas, because who you sell to first shapes everything else.
- **Example first, blank second.** An empty framework is intimidating, so every tool opens with a realistic example. “Reset to example” brings it back.
- **One source of truth.** Information entered once (positioning, personas, competitors, launch status) flows into the pitch, sales plan and emails instead of being retyped.
- **Opinionated, but transparent.** Thresholds and benchmarks (launch tiers, ICP grades, metric ratings) are visible in the UI and easy to change in the code. They’re rules of thumb, not laws.
- **AI as a first draft, not the answer.** Claude can draft the positioning canvas from a short description, using your own API key stored only in your browser. The output lands in editable fields.
- **No build step, no dependencies.** It’s plain HTML, CSS and JavaScript, so it’s easy to fork, audit and host for free.

## Run it

**Online:** use the live link above.

**Locally:**

```bash
git clone https://github.com/anjaleemohanaan-sudo/pmm-toolkit.git
cd pmm-toolkit
npm start          # serves the folder at http://localhost:3000
```

**Tests** (Node 18+, nothing to install):

```bash
npm test
```

The 22 tests cover the calculations and generators: positioning grammar, launch tiers and dates, ICP and beachhead weighting, funnel back-planning and leak detection, Van Westendorp intersections, SaaS metrics, WCAG colour contrast, brand-health status, pitch and email drafting, and every Markdown export.

## Deploy your own copy (free)

1. Fork this repo.
2. In **Settings → Pages**, set the source to **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Your copy will be live at `https://<your-username>.github.io/pmm-toolkit/`.

## Templates

[`templates/`](templates) has interview guides and a retrospective format that pair with the tools:

- [Win/loss interview guide](templates/win-loss-interview-guide.md): feeds the battlecard and competitor analysis
- [Customer discovery interview guide](templates/customer-discovery-interview.md): feeds the beachhead segment, positioning and journey map
- [Launch retrospective](templates/launch-retrospective.md): closes the loop on the launch planner

## How it’s built

```
index.html            app shell
css/style.css         styles, including print and mobile layouts
js/core.js            positioning, messaging, launch, battlecard, ICP, pricing and metrics logic (pure functions)
js/gtm.js             beachhead, SWOT, brand, brand plan, competitors, portfolio, roadmap, funnel, journey, pitch, comms and sales plan logic
js/ui.js              shared state, form helpers and a small Markdown renderer
js/tools/*.js         one file per tool group: forms and live previews
js/app.js             navigation, events, save/load, optional Claude drafting
tests/                Node test runner tests for core.js and gtm.js
templates/            Markdown templates
```

## Credits

Frameworks are summarised in my own words and credited to their authors:

- **April Dunford**, *Obviously Awesome* (2019) and *Sales Pitch* (2023): positioning components, market-category strategies and the sales pitch structure
- **Maja Voje**, *Go-To-Market Strategist* (2023): beachhead segment selection and the Early Customer Profile
- **Peter van Westendorp**: the price sensitivity meter
- SWOT/TOWS, the product life cycle and product classification are standard marketing frameworks

These books are worth reading in full. This toolkit is a companion to them, not a substitute.

## Licence

MIT. See [LICENSE](LICENSE).
