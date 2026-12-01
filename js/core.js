/*
 * PMM Toolkit: core logic.
 * Pure functions with no DOM access, so the same file runs in the browser (window.PMM)
 * and in Node for tests (require('./js/core.js')).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PMM = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- helpers
  const lines = (s) => String(s || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const joinList = (arr) =>
    arr.length <= 1 ? arr[0] || '' : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  const round = (n, d = 1) => (Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : null);
  const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
    return Number.isFinite(n) ? n : NaN;
  };
  // Lower-case the first letter of a phrase so it reads mid-sentence, but leave
  // acronyms and brand-style words ("SaaS", "B2B", "HubSpot") alone.
  const smartLc = (s) => {
    s = String(s || '').trim();
    if (s.length > 1 && /^[A-Z][a-z]/.test(s) && !/^[A-Z][a-z]+[A-Z]/.test(s.split(/\s/)[0])) {
      return s.charAt(0).toLowerCase() + s.slice(1);
    }
    return s;
  };
  const stripDot = (s) => String(s || '').replace(/[.\s]+$/, '');
  const bullets = (arr, empty = '_(not filled in)_') => (arr.length ? arr.map((x) => `- ${x}`).join('\n') : empty);
  function addDays(iso, days) {
    const d = new Date(iso + 'T00:00:00Z');
    if (isNaN(d)) return '';
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  const mdCell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

  // ------------------------------------------------------------ positioning
  // Based on April Dunford's components from "Obviously Awesome".
  function positioningStatement(p) {
    const product = (p.product || '').trim() || '[product]';
    const customers = stripDot(smartLc(lines(p.customers)[0])) || '[best-fit customers]';
    const alts = joinList(lines(p.alternatives).map(stripDot)) || '[competitive alternatives]';
    const category = stripDot(smartLc(p.category)) || '[market category]';
    const value = stripDot(smartLc(lines(p.value)[0])) || '[key value]';
    const attrs = joinList(lines(p.attributes).map((a) => stripDot(smartLc(a)))) || '[unique attributes]';
    const article = /^[aeiou]/i.test(category) ? 'an' : 'a';
    return (
      `For ${customers} who today rely on ${alts}, ${product} is ${article} ${category} ` +
      `that helps them ${value}. Unlike ${alts}, ${product} ${attrs}.`
    );
  }

  // Three ways to frame a market category (April Dunford, "Obviously Awesome").
  const CATEGORY_STYLES = [
    { id: 'headtohead', name: 'Head-to-head', when: 'Win in an existing category that buyers already understand.', fit: 'Best when you can credibly beat the leader on the things the category is judged on.' },
    { id: 'subcategory', name: 'Big fish, small pond', when: 'Own a sub-segment of an existing category.', fit: 'Best when a specific group of buyers is poorly served by the category leader.' },
    { id: 'newgame', name: 'Create a new game', when: 'Define a new category.', fit: 'Powerful but slow and expensive: you must teach the market why the category should exist.' },
  ];

  function positioningMarkdown(p) {
    return [
      `# Positioning: ${p.product || 'Untitled product'}`,
      '',
      '## Positioning statement',
      '',
      `> ${positioningStatement(p)}`,
      '',
      '## 1. Competitive alternatives',
      bullets(lines(p.alternatives)),
      '',
      '## 2. Unique attributes',
      bullets(lines(p.attributes)),
      '',
      '## 3. Value (and proof)',
      bullets(lines(p.value)),
      '',
      '## 4. Best-fit customers',
      bullets(lines(p.customers)),
      '',
      '## 5. Market category',
      p.category || '_(not filled in)_',
      ...(CATEGORY_STYLES.find((c) => c.id === p.categoryStyle) ? ['', `Category strategy: **${CATEGORY_STYLES.find((c) => c.id === p.categoryStyle).name}**. ${CATEGORY_STYLES.find((c) => c.id === p.categoryStyle).when}`] : []),
      '',
      '## Relevant trend (optional)',
      p.trend || '_(none)_',
      '',
    ].join('\n');
  }

  // ---------------------------------------------------------- messaging house
  function messagingMarkdown(m) {
    const out = [`# Messaging house`, '', `**Value proposition:** ${m.valueProp || '_(not filled in)_'}`, ''];
    (m.pillars || []).forEach((p, i) => {
      out.push(`## Pillar ${i + 1}: ${p.title || 'Untitled'}`, '', p.message || '', '', '**Proof points**', bullets(lines(p.proof)), '');
    });
    const personas = (m.personas || []).filter((p) => p.name);
    if (personas.length) {
      out.push('## By persona', '', '| Persona | What they care about | Lead with |', '|---|---|---|');
      personas.forEach((p) => out.push(`| ${mdCell(p.name)} | ${mdCell(p.cares)} | ${mdCell(p.angle)} |`));
      out.push('');
    }
    return out.join('\n');
  }

  // --------------------------------------------------------------- launches
  const TIER_QUESTIONS = [
    { id: 'revenue', q: 'Will it drive new revenue, change pricing or open an upsell?', pts: 3 },
    { id: 'segment', q: 'Is it a new product, or does it open a new segment or market?', pts: 3 },
    { id: 'competitive', q: 'Does it close a competitive gap or create a clear differentiator?', pts: 2 },
    { id: 'breadth', q: 'Will most existing customers notice or use it?', pts: 2 },
    { id: 'story', q: 'Is there a story worth telling press, analysts or the market?', pts: 2 },
    { id: 'enablement', q: 'Will Sales or CS need training to sell or support it?', pts: 1 },
  ];
  const TIER_MAX = TIER_QUESTIONS.reduce((s, q) => s + q.pts, 0);
  const TIER_INFO = {
    1: 'Major launch: full campaign, press and analyst outreach, sales training and a launch event. Start about 8 weeks out.',
    2: 'Notable launch: targeted campaign to the customers and prospects it matters to, plus a sales and CS update. Start about 6 weeks out.',
    3: 'Minor update: release notes, a help article and an in-app note. Start about 3 weeks out.',
  };

  function launchTier(answers) {
    const a = answers || {};
    const score = TIER_QUESTIONS.reduce((s, q) => s + (a[q.id] ? q.pts : 0), 0);
    const tier = score >= 8 ? 1 : score >= 4 ? 2 : 3;
    return { score, max: TIER_MAX, tier, info: TIER_INFO[tier] };
  }

  // tiers: which launch tiers include the task. offset: days relative to launch day.
  const LAUNCH_TASKS = [
    { id: 'goals', offset: -56, tiers: [1], owner: 'PMM', task: 'Agree launch goals and success metrics with Product, Sales and leadership' },
    { id: 'interviews', offset: -49, tiers: [1, 2], owner: 'PMM', task: 'Validate the problem and messaging with 5+ customer or prospect interviews' },
    { id: 'messaging', offset: -42, tiers: [1, 2], owner: 'PMM', task: 'Finalise positioning and messaging; review with Product and Sales leads' },
    { id: 'analysts', offset: -35, tiers: [1], owner: 'PMM / Comms', task: 'Brief analysts and key partners under embargo' },
    { id: 'enablement', offset: -35, tiers: [1, 2], owner: 'PMM', task: 'Build sales enablement: pitch slide, demo script, FAQ, objection handling' },
    { id: 'press', offset: -28, tiers: [1], owner: 'Comms', task: 'Draft press release and media pitch; line up a customer reference' },
    { id: 'web', offset: -28, tiers: [1, 2], owner: 'Web / Design', task: 'Build the launch page and update website messaging' },
    { id: 'training', offset: -21, tiers: [1, 2], owner: 'PMM / Enablement', task: 'Train Sales and CS; record a short enablement video' },
    { id: 'docs', offset: -21, tiers: [1, 2, 3], owner: 'PMM / Docs', task: 'Write release notes and the help-centre article' },
    { id: 'content', offset: -14, tiers: [1, 2], owner: 'Marketing', task: 'Prepare launch email, in-app announcement and social posts' },
    { id: 'beta', offset: -14, tiers: [1], owner: 'PMM / CS', task: 'Brief beta customers; secure quotes or a case study' },
    { id: 'dashboard', offset: -7, tiers: [1, 2], owner: 'Marketing Ops', task: 'Set up the launch dashboard: adoption, traffic, pipeline' },
    { id: 'gonogo', offset: -7, tiers: [1, 2, 3], owner: 'Product / PMM', task: 'Go / no-go check with Product and Engineering' },
    { id: 'ship', offset: 0, tiers: [1, 2, 3], owner: 'Product', task: 'Ship it and publish the changelog' },
    { id: 'announce', offset: 0, tiers: [1, 2], owner: 'Marketing', task: 'Send launch email, in-app announcement and social posts' },
    { id: 'pressday', offset: 0, tiers: [1], owner: 'Comms', task: 'Issue the press release; post founder / exec announcement' },
    { id: 'webinar', offset: 7, tiers: [1], owner: 'PMM', task: 'Run a launch webinar or live demo' },
    { id: 'feedback', offset: 7, tiers: [1, 2], owner: 'PMM', task: 'Share early results and field feedback with Sales and Product' },
    { id: 'measure', offset: 30, tiers: [1, 2, 3], owner: 'PMM', task: 'Measure against launch goals: adoption, pipeline, revenue' },
    { id: 'retro', offset: 30, tiers: [1, 2], owner: 'PMM', task: 'Run a launch retrospective and update the playbook' },
  ];
  const offsetLabel = (o) => (o === 0 ? 'Launch day' : o < 0 ? `T−${-o}d` : `T+${o}d`);
  const phaseOf = (o) => (o < 0 ? 'Before launch' : o === 0 ? 'Launch day' : 'After launch');

  function launchPlan(tier, launchDate) {
    return LAUNCH_TASKS.filter((t) => t.tiers.includes(tier))
      .map((t) => ({ ...t, when: offsetLabel(t.offset), date: launchDate ? addDays(launchDate, t.offset) : '', phase: phaseOf(t.offset) }))
      .sort((a, b) => a.offset - b.offset);
  }

  function launchMarkdown(l) {
    const r = launchTier(l.answers);
    const plan = launchPlan(r.tier, l.date);
    const out = [
      `# Launch plan: ${l.name || 'Untitled launch'}`,
      '',
      `**Launch date:** ${l.date || 'not set'}  `,
      `**Tier:** ${r.tier} (score ${r.score}/${r.max}). ${r.info}`,
      '',
      '| Done | When | Date | Owner | Task |',
      '|---|---|---|---|---|',
    ];
    plan.forEach((t) => out.push(`| ${l.done && l.done[t.id] ? '✅' : '⬜'} | ${t.when} | ${t.date} | ${t.owner} | ${mdCell(t.task)} |`));
    const ready = (l.readiness || []).filter((r) => r.team);
    if (ready.length) {
      out.push('', '## Team readiness', '', '| Team | Owner | What they are delivering | Status | Blockers |', '|---|---|---|---|---|');
      ready.forEach((r) => out.push(`| ${mdCell(r.team)} | ${mdCell(r.owner)} | ${mdCell(r.assets)} | ${r.status || ''} | ${mdCell(r.blockers)} |`));
    }
    const promos = (l.promos || []).filter((x) => x.channel).sort((a, b) => String(a.date + a.time).localeCompare(String(b.date + b.time)));
    if (promos.length) {
      out.push('', '## Social and PR schedule', '', '| Date | Time | Channel | Owner | Copy | Creative | Status |', '|---|---|---|---|---|---|---|');
      promos.forEach((x) => out.push(`| ${x.date || ''} | ${x.time || ''} | ${mdCell(x.channel)} | ${mdCell(x.owner)} | ${x.copy ? '✅' : '⬜'} | ${x.creative ? '✅' : '⬜'} | ${x.status || ''} |`));
    }
    return out.join('\n') + '\n';
  }

  // --------------------------------------------------------------- battlecard
  function battlecardMarkdown(b) {
    const out = [
      `# Battlecard: us vs ${b.competitor || 'competitor'}`,
      '',
      `**Their pitch:** ${b.theirPitch || '_(not filled in)_'}`,
      '',
      '## Why we win',
      bullets(lines(b.advantages)),
      '',
      '## Where they are strong (be honest)',
      bullets(lines(b.theirStrengths)),
      '',
      '## When they tend to win',
      bullets(lines(b.whenTheyWin)),
      '',
      '## Landmine questions to ask',
      bullets(lines(b.landmines)),
      '',
    ];
    const obj = (b.objections || []).filter((o) => o.o);
    if (obj.length) {
      out.push('## Objection handling', '', '| They say | We say |', '|---|---|');
      obj.forEach((o) => out.push(`| ${mdCell(o.o)} | ${mdCell(o.r)} |`));
      out.push('');
    }
    out.push('## Proof', bullets(lines(b.proof)), '');
    return out.join('\n');
  }

  // --------------------------------------------------------------------- ICP
  const ICP_LEVELS = ['No fit', 'Partial', 'Good', 'Strong'];
  function icpScore(criteria, scores) {
    const max = criteria.reduce((s, c) => s + num(c.weight || 0) * 3, 0);
    if (!max) return { score: 0, grade: 'C' };
    const got = criteria.reduce((s, c, i) => s + num(c.weight || 0) * Math.min(3, Math.max(0, num((scores || [])[i]) || 0)), 0);
    const score = Math.round((got / max) * 100);
    return { score, grade: score >= 75 ? 'A' : score >= 50 ? 'B' : 'C' };
  }
  function icpRank(criteria, accounts) {
    return (accounts || [])
      .map((a, idx) => ({ ...a, idx, ...icpScore(criteria, a.scores) }))
      .sort((a, b) => b.score - a.score);
  }
  function icpMarkdown(icp) {
    const ranked = icpRank(icp.criteria, icp.accounts);
    const out = ['# ICP account scoring', '', '## Criteria', '', '| Criterion | Weight (1–5) |', '|---|---|'];
    icp.criteria.forEach((c) => out.push(`| ${mdCell(c.name)} | ${c.weight} |`));
    out.push('', '## Ranked accounts', '', '| Rank | Account | Score | Tier |', '|---|---|---|---|');
    ranked.forEach((a, i) => out.push(`| ${i + 1} | ${mdCell(a.name || 'Unnamed')} | ${a.score} | ${a.grade} |`));
    out.push('', 'Tier A ≥ 75: prioritise for ABM. Tier B 50–74: programmatic nurture. Tier C < 50: deprioritise.', '');
    return out.join('\n');
  }

  // ---------------------------------------------------- Van Westendorp pricing
  function parseSurveyCsv(text) {
    const rows = [];
    let skipped = 0;
    String(text || '')
      .split(/\r?\n/)
      .forEach((line) => {
        if (!line.trim()) return;
        const cells = line.split(/[,;\t]/).map(num);
        if (cells.length < 4 || cells.slice(0, 4).some((n) => !Number.isFinite(n))) {
          if (/[0-9]/.test(line)) skipped++; // a header line is ignored silently
          return;
        }
        const [a, b, c, d] = cells;
        if (!(a <= b && b <= c && c <= d)) { skipped++; return; } // inconsistent answers
        rows.push([a, b, c, d]);
      });
    return { rows, skipped };
  }

  function crossing(grid, a, b) {
    for (let i = 0; i < grid.length; i++) {
      const d = a[i] - b[i];
      if (d === 0) {
        let j = i;
        while (j + 1 < grid.length && a[j + 1] - b[j + 1] === 0) j++;
        return (grid[i] + grid[j]) / 2;
      }
      if (i > 0) {
        const prev = a[i - 1] - b[i - 1];
        if (prev !== 0 && Math.sign(prev) !== Math.sign(d)) {
          const t = prev / (prev - d);
          return grid[i - 1] + t * (grid[i] - grid[i - 1]);
        }
      }
    }
    return null;
  }

  function vanWestendorp(rows, steps = 400) {
    const n = rows.length;
    if (n < 2) return null;
    const all = rows.flat();
    const min = Math.min(...all), max = Math.max(...all);
    if (max === min) return null;
    const grid = [], tooCheap = [], notCheap = [], notExpensive = [], tooExpensive = [];
    for (let i = 0; i <= steps; i++) {
      const p = min + ((max - min) * i) / steps;
      grid.push(p);
      let tc = 0, ch = 0, ex = 0, te = 0;
      for (const r of rows) {
        if (r[0] >= p) tc++; // p is at or below their "too cheap" price
        if (r[1] >= p) ch++; // p still feels like a bargain
        if (r[2] <= p) ex++; // p feels expensive
        if (r[3] <= p) te++; // p is too expensive
      }
      tooCheap.push(tc / n);
      notCheap.push(1 - ch / n);
      notExpensive.push(1 - ex / n);
      tooExpensive.push(te / n);
    }
    const pmc = crossing(grid, tooCheap, notCheap);
    const pme = crossing(grid, tooExpensive, notExpensive);
    const opp = crossing(grid, tooCheap, tooExpensive);
    const ipp = crossing(grid, notCheap, notExpensive);
    return { n, min, max, grid, curves: { tooCheap, notCheap, notExpensive, tooExpensive }, pmc, pme, opp, ipp };
  }

  // Deterministic sample survey so the demo looks the same every time.
  function sampleSurvey(n = 60, seed = 7) {
    let s = seed >>> 0;
    const rand = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const out = ['too_cheap,cheap,expensive,too_expensive'];
    for (let i = 0; i < n; i++) {
      const anchor = 30 + rand() * 40; // each respondent's sense of a "fair" monthly price
      const j = () => 0.85 + rand() * 0.3;
      const a = Math.round(anchor * 0.45 * j());
      const b = Math.max(a + 1, Math.round(anchor * 0.75 * j()));
      const c = Math.max(b + 1, Math.round(anchor * 1.3 * j()));
      const d = Math.max(c + 1, Math.round(anchor * 1.8 * j()));
      out.push([a, b, c, d].join(','));
    }
    return out.join('\n');
  }

  function pricingMarkdown(pr) {
    const { rows, skipped } = parseSurveyCsv(pr.csv);
    const r = vanWestendorp(rows);
    const c = pr.currency || '';
    const f = (v) => (v == null ? 'n/a' : `${c}${round(v, 2)}`);
    if (!r) return '# Van Westendorp price sensitivity\n\nNot enough valid responses yet.\n';
    return [
      '# Van Westendorp price sensitivity',
      '',
      `Responses used: ${r.n}${skipped ? ` (${skipped} skipped as invalid)` : ''}`,
      '',
      '| Measure | Price |',
      '|---|---|',
      `| Point of marginal cheapness (floor) | ${f(r.pmc)} |`,
      `| Optimal price point | ${f(r.opp)} |`,
      `| Indifference price point | ${f(r.ipp)} |`,
      `| Point of marginal expensiveness (ceiling) | ${f(r.pme)} |`,
      '',
      `**Acceptable price range:** ${f(r.pmc)} to ${f(r.pme)}`,
      '',
    ].join('\n');
  }

  // ------------------------------------------------------------ SaaS metrics
  function saasMetrics(i) {
    const sm = num(i.smSpend), nc = num(i.newCustomers), arpa = num(i.arpa), gm = num(i.grossMargin) / 100;
    const churn = num(i.churn) / 100;
    const start = num(i.startMrr), exp = num(i.expansion) || 0, con = num(i.contraction) || 0, lost = num(i.churned) || 0;

    const cac = nc > 0 ? sm / nc : NaN;
    const ltv = churn > 0 ? (arpa * gm) / churn : NaN;
    const ltvCac = ltv / cac;
    const payback = cac / (arpa * gm);
    const nrr = start > 0 ? ((start + exp - con - lost) / start) * 100 : NaN;
    const grr = start > 0 ? Math.min(100, ((start - con - lost) / start) * 100) : NaN;
    const annualChurn = churn >= 0 ? (1 - Math.pow(1 - churn, 12)) * 100 : NaN;

    const rate = (v, good, ok, higherIsBetter = true) => {
      if (!Number.isFinite(v)) return 'na';
      if (higherIsBetter) return v >= good ? 'good' : v >= ok ? 'ok' : 'poor';
      return v <= good ? 'good' : v <= ok ? 'ok' : 'poor';
    };
    return {
      cac: { value: cac, status: 'info', note: 'Sales & marketing spend ÷ new customers in the same period.' },
      ltv: { value: ltv, status: 'info', note: 'Monthly ARPA × gross margin ÷ monthly churn.' },
      ltvCac: { value: ltvCac, status: rate(ltvCac, 3, 1), note: '3:1 or better is the usual benchmark; below 1:1 you lose money on each customer.' },
      payback: { value: payback, status: rate(payback, 12, 18, false), note: 'Months of gross profit to earn back CAC. Under 12 is strong, 12–18 is typical.' },
      nrr: { value: nrr, status: rate(nrr, 100, 90), note: 'Over 100% means expansion outweighs churn. 120%+ is best-in-class.' },
      grr: { value: grr, status: rate(grr, 90, 80), note: 'Revenue kept before expansion. 90%+ is healthy for B2B SaaS.' },
      annualChurn: { value: annualChurn, status: rate(annualChurn, 10, 20, false), note: 'Monthly logo churn compounded over 12 months.' },
    };
  }

  function metricsMarkdown(i) {
    const m = saasMetrics(i);
    const c = i.currency || '';
    const fmt = {
      cac: (v) => `${c}${Math.round(v).toLocaleString('en-IE')}`,
      ltv: (v) => `${c}${Math.round(v).toLocaleString('en-IE')}`,
      ltvCac: (v) => `${round(v, 1)} : 1`,
      payback: (v) => `${round(v, 1)} months`,
      nrr: (v) => `${round(v, 1)}%`,
      grr: (v) => `${round(v, 1)}%`,
      annualChurn: (v) => `${round(v, 1)}%`,
    };
    const names = { cac: 'CAC', ltv: 'LTV', ltvCac: 'LTV : CAC', payback: 'CAC payback', nrr: 'Net revenue retention', grr: 'Gross revenue retention', annualChurn: 'Annualised logo churn' };
    const out = ['# SaaS unit economics', '', '| Metric | Value | Status | Note |', '|---|---|---|---|'];
    Object.keys(names).forEach((k) => {
      const v = m[k].value;
      out.push(`| ${names[k]} | ${Number.isFinite(v) ? fmt[k](v) : 'n/a'} | ${m[k].status === 'info' ? '' : m[k].status} | ${mdCell(m[k].note)} |`);
    });
    return out.join('\n') + '\n';
  }

  // -------------------------------------------------------------- AI helper
  function extractJson(text) {
    const s = String(text || '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('No JSON object found in the response.');
    return JSON.parse(s.slice(a, b + 1));
  }

  // ---------------------------------------------------------- example state
  // A fictional product ("Tallyboard") so every tool opens with a worked example.
  function exampleState(today) {
    const base = today || new Date().toISOString().slice(0, 10);
    return {
      positioning: {
        product: 'Tallyboard',
        aiBrief: '',
        alternatives: 'spreadsheets plus a separate timesheet tool\ngeneral-purpose project management apps',
        attributes: 'Tracks time against each project budget as the work happens\nForecasts margin per client before a project goes over\nTurns approved time into invoices in one click',
        value: 'See which clients and projects make money while there is still time to act\nStop scope creep from quietly eating margin',
        customers: 'Digital agencies with 20–200 people that bill by the hour or on retainer',
        category: 'Project profitability platform for agencies',
        categoryStyle: 'subcategory',
        trend: 'Clients are pushing agencies towards fixed fees, so overruns now come straight out of margin.',
      },
      messaging: {
        valueProp: "Know which projects make money, while there's still time to fix the ones that don't.",
        pillars: [
          { title: 'See profit in real time', message: 'Every hour tracked is costed against the project budget instantly.', proof: 'Live budget burn per project and per client\nAlerts at 50%, 80% and 100% of budget' },
          { title: 'Catch scope creep early', message: 'Spot projects drifting over budget weeks before the invoice goes out.', proof: 'Margin forecast on every project\n[Add a customer quote or case-study metric]' },
          { title: 'Bill faster with less admin', message: 'Turn approved time into accurate invoices in one click.', proof: 'Accounting integrations\nInvoice drafts generated from timesheets' },
        ],
        personas: [
          { name: 'Agency owner / MD', cares: 'Margin, cash flow, growth', angle: 'See which clients are profitable and which to reprice.' },
          { name: 'Head of delivery', cares: 'On-time, on-budget delivery', angle: 'Catch overruns while you can still fix them.' },
          { name: 'Project manager', cares: 'Less admin, fewer surprises', angle: 'Budgets and timesheets where you already plan the work.' },
        ],
      },
      launch: {
        name: 'Tallyboard margin forecasting',
        date: addDays(base, 60),
        answers: { revenue: true, segment: false, competitive: true, breadth: true, story: false, enablement: true },
        done: {},
        readiness: [
          { team: 'Website', owner: 'Jordan', assets: 'Launch page, pricing page update', status: 'On track', blockers: '' },
          { team: 'Product', owner: 'Priya', assets: 'Forecasting feature, in-app announcement', status: 'At risk', blockers: 'Alert emails still in QA' },
          { team: 'Sales enablement', owner: 'Sam', assets: 'Pitch update, demo script, battlecard', status: 'Ready', blockers: '' },
          { team: 'Legal', owner: 'Aoife', assets: 'Terms update for the paid add-on', status: 'Not started', blockers: 'Waiting on final pricing page copy' },
        ],
        promos: [
          { date: addDays(base, 60), time: '09:00', channel: 'LinkedIn (company page)', owner: 'Social', copy: true, creative: true, status: 'Scheduled' },
          { date: addDays(base, 60), time: '10:00', channel: 'Press release', owner: 'Comms', copy: true, creative: false, status: 'Drafting' },
          { date: addDays(base, 61), time: '12:00', channel: 'Founder LinkedIn post', owner: 'CEO / PMM', copy: false, creative: false, status: 'Not started' },
          { date: addDays(base, 67), time: '15:00', channel: 'Launch webinar', owner: 'PMM', copy: true, creative: true, status: 'Scheduled' },
        ],
      },
      battlecard: {
        competitor: 'Plannr (a fictional general work-management app)',
        theirPitch: 'One flexible workspace for every team’s projects.',
        advantages: 'Budgets, time and invoices in one place; Plannr needs add-ons for time tracking\nMargin forecasting per project and per client\nBuilt for agency work: retainers, rate cards, client approvals',
        theirStrengths: 'Broader use cases beyond client work\nLarge template library and strong brand recognition',
        whenTheyWin: 'The buyer wants one tool for the whole company, not just client delivery\nThe agency does not bill by time or track retainers',
        landmines: 'How do you know today which clients are profitable?\nWhat happens when a fixed-fee project runs over?\nHow many tools does it take to get from timesheet to invoice?',
        objections: [
          { o: 'Plannr is cheaper per seat.', r: 'Compare total cost: Plannr plus a time-tracking add-on plus invoicing. One recovered overrun usually covers the difference.' },
          { o: 'We already use Plannr across the company.', r: 'Keep it for internal work. Tallyboard connects to it and gives delivery teams the budget view Plannr lacks.' },
          { o: '', r: '' },
          { o: '', r: '' },
        ],
        proof: '[Add a customer quote]\n[Add a win-rate or switching stat from your own data]',
      },
      icp: {
        criteria: [
          { name: 'Agency or professional services', weight: 5 },
          { name: '20–200 employees', weight: 4 },
          { name: 'Bills by the hour or on retainer', weight: 5 },
          { name: 'Visible pain: margin or overruns', weight: 4 },
          { name: 'Recent trigger (funding, new COO, growth)', weight: 2 },
          { name: 'Compatible stack (accounting, CRM)', weight: 2 },
        ],
        accounts: [
          { name: 'Northlight Digital', scores: [3, 3, 3, 2, 1, 2] },
          { name: 'Brightpath Studio', scores: [3, 2, 2, 1, 0, 3] },
          { name: 'Kestrel Consulting', scores: [2, 3, 3, 3, 3, 1] },
          { name: 'Oakline Retail', scores: [0, 2, 0, 1, 2, 2] },
        ],
      },
      pricing: { currency: '€', csv: sampleSurvey() },
      metrics: {
        currency: '€', smSpend: 120000, newCustomers: 40, arpa: 450, grossMargin: 80, churn: 1.5,
        startMrr: 150000, expansion: 12000, contraction: 3000, churned: 4500,
      },
    };
  }

  return {
    lines, joinList, round, num, addDays, smartLc,
    CATEGORY_STYLES, positioningStatement, positioningMarkdown,
    messagingMarkdown,
    TIER_QUESTIONS, TIER_INFO, LAUNCH_TASKS, launchTier, launchPlan, launchMarkdown,
    battlecardMarkdown,
    ICP_LEVELS, icpScore, icpRank, icpMarkdown,
    parseSurveyCsv, vanWestendorp, sampleSurvey, pricingMarkdown,
    saasMetrics, metricsMarkdown,
    extractJson, exampleState,
  };
});
