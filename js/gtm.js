/*
 * PMM Toolkit: go-to-market, strategy and planning logic.
 * Extends core.js. Pure functions, no DOM. Browser: adds to window.PMM. Node: require('./js/gtm.js').
 *
 * Frameworks are summarised in our own words and credited to their authors:
 *  - Sales pitch structure: April Dunford, "Sales Pitch" (2023)
 *  - Beachhead segment and Early Customer Profile: Maja Voje, "Go-To-Market Strategist" (2023)
 *  - SWOT / TOWS, product life cycle, product classification: standard marketing frameworks
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const base = require('./core.js');
    module.exports = Object.assign({}, base, factory(base));
  } else {
    Object.assign(root.PMM, factory(root.PMM));
  }
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';
  const { lines, round, num, addDays } = P;
  const bullets = (arr, empty = '_(not filled in)_') => (arr.length ? arr.map((x) => `- ${x}`).join('\n') : empty);
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n+/g, '<br>');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function daysBetween(fromIso, toIso) {
    const a = new Date(fromIso + 'T00:00:00Z'), b = new Date(toIso + 'T00:00:00Z');
    if (isNaN(a) || isNaN(b)) return NaN;
    return Math.round((b - a) / 86400000);
  }

  // ===================================================================== SWOT
  function swotMarkdown(s) {
    const q = (t, v) => [`## ${t}`, bullets(lines(v)), ''];
    const j = (v) => cell(lines(v).join('; ')) || '—';
    return [
      `# SWOT analysis: ${s.subject || 'Untitled'}`, '',
      ...q('Strengths (internal)', s.strengths),
      ...q('Weaknesses (internal)', s.weaknesses),
      ...q('Opportunities (external)', s.opportunities),
      ...q('Threats (external)', s.threats),
      '## Strategy options (TOWS)', '',
      '| | Opportunities | Threats |', '|---|---|---|',
      `| **Strengths** | **SO, attack:** ${j(s.so)} | **ST, defend:** ${j(s.st)} |`,
      `| **Weaknesses** | **WO, improve:** ${j(s.wo)} | **WT, avoid:** ${j(s.wt)} |`, '',
    ].join('\n');
  }

  // ====================================================== Competitor analysis
  const FEATURE_LEVELS = ['No', 'Partial', 'Yes'];
  const FEATURE_ICONS = ['✗', '◐', '✓'];
  function featureCoverage(features, pick) {
    if (!features || !features.length) return 0;
    const got = features.reduce((s, f) => s + Math.min(2, Math.max(0, num(pick(f)) || 0)), 0);
    return Math.round((got / (features.length * 2)) * 100);
  }
  function competitorMarkdown(ca, ourName) {
    const us = ourName || 'Us';
    const comps = ca.competitors || [];
    const out = ['# Competitor analysis', '', '## Landscape', '', '| Company | Target segment | Pricing | How they position |', '|---|---|---|---|'];
    out.push(`| **${cell(us)}** | ${cell(ca.us.segment)} | ${cell(ca.us.pricing)} | ${cell(ca.us.positioning)} |`);
    comps.forEach((c) => out.push(`| ${cell(c.name)} | ${cell(c.segment)} | ${cell(c.pricing)} | ${cell(c.positioning)} |`));
    out.push('', '## Capability comparison', '', `| Capability | ${cell(us)} | ${comps.map((c) => cell(c.name)).join(' | ')} |`, `|---|---|${comps.map(() => '---').join('|')}|`);
    (ca.features || []).forEach((f) => out.push(`| ${cell(f.name)} | ${FEATURE_ICONS[+f.us || 0]} | ${comps.map((_, i) => FEATURE_ICONS[+(f.scores || [])[i] || 0]).join(' | ')} |`));
    out.push(`| **Coverage** | **${featureCoverage(ca.features, (f) => f.us)}%** | ${comps.map((_, i) => `${featureCoverage(ca.features, (f) => (f.scores || [])[i])}%`).join(' | ')} |`);
    out.push('', `## Positioning map (${ca.xLabel || 'X'} × ${ca.yLabel || 'Y'}, scored 1–10)`, '');
    out.push(`- ${us}: ${ca.us.x}, ${ca.us.y}`);
    comps.forEach((c) => out.push(`- ${c.name}: ${c.x}, ${c.y}`));
    comps.forEach((c) => {
      out.push('', `## ${c.name}`, '', '**Where we are stronger**', bullets(lines(c.ourEdge)), '', '**Where they are stronger**', bullets(lines(c.theirEdge)), '', '**Counterpoints for Sales**', bullets(lines(c.counter)));
    });
    return out.join('\n') + '\n';
  }

  // ========================================================= Product portfolio
  const LIFECYCLE = [
    { id: 'development', name: 'Development', what: 'Not yet on sale. Cost is high and revenue is zero while you validate the problem and build.', focus: 'Customer discovery, positioning, a beta programme and the launch plan.' },
    { id: 'introduction', name: 'Introduction', what: 'Newly launched. Awareness is low, sales are slow and buyers need educating.', focus: 'Education, early adopters, a launch campaign and the first case studies.' },
    { id: 'growth', name: 'Growth', what: 'Demand is accelerating and competitors are starting to notice.', focus: 'Scale the channels that work, sharpen differentiation and open new segments.' },
    { id: 'maturity', name: 'Maturity', what: 'Growth is levelling off and there is more pressure on price.', focus: 'Retention, expansion revenue, efficiency and defending share.' },
    { id: 'saturation', name: 'Saturation', what: 'The market is full; share mostly moves between rivals.', focus: 'Brand preference, loyalty, and packaging or pricing changes.' },
    { id: 'decline', name: 'Decline', what: 'Demand is falling as needs or technology move on.', focus: 'Harvest, reposition or bundle, or plan retirement and customer migration.' },
  ];
  const CLASSES = [
    { id: 'convenience', group: 'Consumer', name: 'Convenience', what: 'Bought often and with little thought.', focus: 'Availability, habit and price.' },
    { id: 'shopping', group: 'Consumer', name: 'Shopping', what: 'Compared on price, quality and features before buying.', focus: 'Clear differentiation and comparison content.' },
    { id: 'specialty', group: 'Consumer', name: 'Specialty', what: 'Strong brand preference; buyers seek it out.', focus: 'Brand, community and exclusivity.' },
    { id: 'unsought', group: 'Consumer', name: 'Unsought', what: 'Not top of mind until a trigger or a risk appears.', focus: 'Education, urgency and trust.' },
    { id: 'platform', group: 'Business', name: 'Core platform', what: 'A large, considered purchase with several stakeholders.', focus: 'ROI, risk reduction and proof for the buying committee.' },
    { id: 'addon', group: 'Business', name: 'Add-on / module', what: 'Extends something the customer already uses.', focus: 'Integration, attach rate and in-product discovery.' },
    { id: 'service', group: 'Business', name: 'Service / consumable', what: 'Recurring and operational.', focus: 'Reliability, convenience and renewals.' },
  ];
  const byId = (list, id) => list.find((x) => x.id === id) || null;
  function portfolioMarkdown(pf) {
    const out = ['# Product portfolio: classification and life cycle', '', '| Product | Class | Stage | Buying behaviour | Competing options | Price position | Next move |', '|---|---|---|---|---|---|---|'];
    (pf.products || []).forEach((p) => {
      const c = byId(CLASSES, p.cls), s = byId(LIFECYCLE, p.stage);
      out.push(`| **${cell(p.name)}** | ${c ? c.name : ''} | ${s ? s.name : ''} | ${cell(p.buying)} | ${cell(p.competing)} | ${cell(p.price)} | ${cell(p.next)} |`);
    });
    out.push('', '## What each stage means', '');
    LIFECYCLE.forEach((s) => out.push(`- **${s.name}:** ${s.what} Focus: ${s.focus}`));
    return out.join('\n') + '\n';
  }

  // ================================================================ Roadmap
  const ROADMAP_STATUS = ['Planned', 'In progress', 'Done', 'At risk'];
  const quarterOf = (m) => `Q${Math.ceil(m / 3)}`;
  function roadmapMarkdown(r) {
    const items = [...(r.items || [])].sort((a, b) => String(a.team).localeCompare(String(b.team)) || a.start - b.start);
    const out = [`# Roadmap ${r.year || ''}: ${r.title || ''}`.trim(), '', '| Team | Initiative | Timing | Status | Notes |', '|---|---|---|---|---|'];
    items.forEach((i) => {
      const s = +i.start || 1, e = Math.max(s, +i.end || s);
      const when = s === e ? `${MONTHS[s - 1]} (${quarterOf(s)})` : `${MONTHS[s - 1]}–${MONTHS[e - 1]} (${quarterOf(s)}${quarterOf(s) !== quarterOf(e) ? `–${quarterOf(e)}` : ''})`;
      out.push(`| ${cell(i.team)} | ${cell(i.title)} | ${when} | ${i.status || ''} | ${cell(i.notes)} |`);
    });
    return out.join('\n') + '\n';
  }

  // ================================================================= Funnel
  // Each stage's rate is the % of the previous stage that converts into it.
  function funnelPlan(f) {
    const stages = f.stages || [];
    const n = stages.length;
    const acv = num(f.acv), target = num(f.target);
    const rates = stages.map((s, i) => (i === 0 ? 1 : num(s.rate) / 100));
    const required = new Array(n).fill(NaN);
    if (n) {
      required[n - 1] = acv > 0 && target > 0 ? Math.ceil(target / acv) : NaN;
      for (let i = n - 1; i > 0; i--) required[i - 1] = rates[i] > 0 ? Math.ceil(required[i] / rates[i]) : NaN;
    }
    const overall = rates.slice(1).reduce((p, r) => p * r, 1);
    const actual = stages.map((s) => (String(s.actual ?? '').trim() === '' ? NaN : num(s.actual)));
    const actualRates = actual.map((a, i) => (i === 0 || !(actual[i - 1] > 0) || !Number.isFinite(a) ? NaN : a / actual[i - 1]));
    // The leakiest step is the one where the real conversion falls furthest below plan.
    let leak = null;
    actualRates.forEach((ar, i) => {
      if (i === 0 || !Number.isFinite(ar) || !(rates[i] > 0)) return;
      const ratio = ar / rates[i];
      if (ratio < 1 && (!leak || ratio < leak.ratio)) leak = { index: i, ratio, planned: rates[i] * 100, actual: ar * 100 };
    });
    const projectedCustomers = Number.isFinite(actual[0]) ? actual[0] * overall : NaN;
    return {
      required, actual, actualRates, overall, leak,
      customersNeeded: required[n - 1],
      projectedCustomers, projectedRevenue: Math.round(projectedCustomers * acv),
    };
  }
  function funnelMarkdown(f) {
    const r = funnelPlan(f);
    const c = f.currency || '';
    const fmt = (v) => (Number.isFinite(v) ? Math.round(v).toLocaleString('en-IE') : '—');
    const out = [
      `# Funnel plan: ${f.period || ''}`.trim(), '',
      `**Revenue target:** ${c}${fmt(num(f.target))} · **Average deal size:** ${c}${fmt(num(f.acv))} · **Customers needed:** ${fmt(r.customersNeeded)}`, '',
      '| Stage | Planned conversion | Needed | Actual | Actual conversion |', '|---|---|---|---|---|',
    ];
    (f.stages || []).forEach((s, i) => out.push(`| ${cell(s.name)} | ${i ? `${s.rate}%` : '—'} | ${fmt(r.required[i])} | ${fmt(r.actual[i])} | ${Number.isFinite(r.actualRates[i]) ? round(r.actualRates[i] * 100, 1) + '%' : '—'} |`));
    out.push('', `Top-to-bottom conversion: ${round(r.overall * 100, 2)}%`);
    if (Number.isFinite(r.projectedRevenue)) out.push(`At current volume and planned rates, projected revenue is ${c}${fmt(r.projectedRevenue)}.`);
    if (r.leak) out.push(`Biggest leak: ${f.stages[r.leak.index - 1].name} → ${f.stages[r.leak.index].name} converts at ${round(r.leak.actual, 1)}% against a plan of ${round(r.leak.planned, 1)}%.`);
    return out.join('\n') + '\n';
  }

  // ======================================================== Customer journey
  const JOURNEY_ROWS = [
    ['goal', 'Customer goal'], ['actions', 'What they do'], ['touchpoints', 'Touchpoints'],
    ['thoughts', 'What they think or feel'], ['pains', 'Pain points'], ['opportunities', 'Opportunities for us'], ['owner', 'Owner'],
  ];
  const EMOTIONS = ['', 'Frustrated', 'Uneasy', 'Neutral', 'Positive', 'Delighted'];
  function journeyMarkdown(j) {
    const st = j.stages || [];
    const out = [`# Customer journey: ${j.persona || 'Persona'}`, '', j.scenario ? `**Scenario:** ${j.scenario}` : '', '',
      `| | ${st.map((s) => `**${cell(s.name)}**`).join(' | ')} |`, `|---|${st.map(() => '---').join('|')}|`];
    JOURNEY_ROWS.forEach(([k, label]) => out.push(`| **${label}** | ${st.map((s) => cell(lines(s[k]).join('; '))).join(' | ')} |`));
    out.push(`| **Emotion** | ${st.map((s) => `${s.emotion}/5 ${EMOTIONS[+s.emotion] || ''}`).join(' | ')} |`);
    return out.join('\n') + '\n';
  }

  // ======================================================= Beachhead (Voje)
  const BEACHHEAD_CRITERIA = [
    { id: 'pain', name: 'Burning pain', hint: 'How acute and urgent is the problem for them right now?' },
    { id: 'wtp', name: 'Willingness to pay', hint: 'Do they have budget, and will they pay for a fix now rather than later?' },
    { id: 'growth', name: 'Growth potential', hint: 'Is the segment big enough and growing?' },
    { id: 'access', name: 'Ease of access', hint: 'Can you reach them through people, channels or communities you already have?' },
    { id: 'expand', name: 'Expansion path', hint: 'Is it a foothold into larger, adjacent segments?' },
    { id: 'proof', name: 'Existing proof', hint: 'Traction, references or expertise that make you credible to them today.' },
  ];
  const VALIDATION = [
    { id: 'desirability', name: 'Desirability', q: 'Do they want it badly enough to change what they do today?' },
    { id: 'feasibility', name: 'Feasibility', q: 'Can we deliver it, and reach and serve them, with what we have?' },
    { id: 'viability', name: 'Viability', q: 'Will they pay enough, and can we acquire them cheaply enough, to make money?' },
  ];
  const VALIDATION_STATUS = ['Untested', 'Testing', 'Validated', 'Invalidated'];
  function beachheadRank(b) {
    const w = b.weights || {};
    const max = BEACHHEAD_CRITERIA.reduce((s, c) => s + (num(w[c.id]) || 0) * 5, 0);
    return (b.segments || [])
      .map((s, idx) => {
        const got = BEACHHEAD_CRITERIA.reduce((t, c) => t + (num(w[c.id]) || 0) * Math.min(5, Math.max(0, num((s.ratings || {})[c.id]) || 0)), 0);
        return { ...s, idx, score: max ? Math.round((got / max) * 100) : 0 };
      })
      .sort((a, z) => z.score - a.score);
  }
  function beachheadMarkdown(b) {
    const ranked = beachheadRank(b);
    const out = ['# Beachhead segment and Early Customer Profile', '', '_Method: Maja Voje, “Go-To-Market Strategist”._', '', '## Segment ranking', '',
      `| Rank | Segment | ${BEACHHEAD_CRITERIA.map((c) => `${c.name} (×${b.weights[c.id]})`).join(' | ')} | Score |`,
      `|---|---|${BEACHHEAD_CRITERIA.map(() => '---').join('|')}|---|`];
    ranked.forEach((s, i) => out.push(`| ${i + 1} | ${cell(s.name)} | ${BEACHHEAD_CRITERIA.map((c) => s.ratings[c.id]).join(' | ')} | **${s.score}** |`));
    const e = b.ecp || {};
    out.push('', `## Early Customer Profile${ranked[0] ? `: ${ranked[0].name}` : ''}`, '',
      `- **Who exactly:** ${e.who || ''}`, `- **Trigger that makes them buy now:** ${e.trigger || ''}`, `- **Pain in their words:** ${e.pain || ''}`,
      `- **What they use today:** ${e.today || ''}`, `- **Where to find them:** ${lines(e.where).join('; ')}`, `- **Evidence so far:** ${lines(e.evidence).join('; ')}`,
      '', '## Validation', '', '| Test | Question | Status | Evidence |', '|---|---|---|---|');
    VALIDATION.forEach((v) => out.push(`| ${v.name} | ${v.q} | ${(b.validation[v.id] || {}).status || 'Untested'} | ${cell((b.validation[v.id] || {}).evidence)} |`));
    return out.join('\n') + '\n';
  }

  // ===================================================== Sales pitch (Dunford)
  const PITCH_STEPS = [
    { id: 'insight', part: 'Setup', name: 'Insight', hint: 'Your point of view on the market: what has changed, and what best-fit buyers need to understand to see why your value matters.' },
    { id: 'alternatives', part: 'Setup', name: 'Alternatives and their trade-offs', hint: 'The real options buyers weigh, including doing nothing. Be fair: what each does well, and where it falls short.' },
    { id: 'perfectWorld', part: 'Setup', name: 'The perfect world', hint: 'Given that insight and those trade-offs, what an ideal solution would do. These become the buying criteria.' },
    { id: 'intro', part: 'Follow-through', name: 'Introduction', hint: 'Who you are and the market category you compete in, in a sentence or two.' },
    { id: 'value', part: 'Follow-through', name: 'Differentiated value', hint: 'The two or three value themes only you deliver, each tied to the capabilities behind it. This is the heart of the pitch.' },
    { id: 'proof', part: 'Follow-through', name: 'Proof', hint: 'Demo moments, customer stories, data and third-party validation for each value theme.' },
    { id: 'objections', part: 'Follow-through', name: 'Objection handling', hint: 'The concerns you know will come up, answered before they are raised.' },
    { id: 'ask', part: 'Follow-through', name: 'The ask', hint: 'A specific, low-friction next step.' },
  ];
  function pitchFromState(S) {
    const p = S.positioning || {}, m = S.messaging || {}, b = S.battlecard || {};
    const alts = lines(p.alternatives);
    return {
      insight: p.trend || '',
      alternatives: alts.map((a) => `${a}: good at [what it does well], but [where it falls short]`).join('\n'),
      perfectWorld: lines(p.value).map((v) => `In a perfect world you could ${P.smartLc(v).replace(/[.]+$/, '')}`).join('\n'),
      intro: `${p.product || 'We'} is ${/^[aeiou]/i.test(p.category || '') ? 'an' : 'a'} ${P.smartLc(p.category || 'solution')}. It works best for ${P.smartLc(lines(p.customers)[0] || 'teams like yours').replace(/[.]+$/, '')}.`,
      value: (m.pillars || []).filter((x) => x.title).map((x) => `${x.title}: ${x.message}`).join('\n'),
      proof: (m.pillars || []).flatMap((x) => lines(x.proof)).join('\n'),
      objections: (b.objections || []).filter((o) => o.o).map((o) => `“${o.o}” → ${o.r}`).join('\n'),
      ask: 'Book a 30-minute working session to map your current process against this.',
    };
  }
  function pitchMarkdown(pitch) {
    const out = [`# Sales pitch: ${pitch.title || 'Untitled'}`, '', '_Structure: April Dunford, “Sales Pitch”._', ''];
    let part = '';
    PITCH_STEPS.forEach((s, i) => {
      if (s.part !== part) out.push(`## ${(part = s.part)}`, '');
      out.push(`### ${i + 1}. ${s.name}`, bullets(lines(pitch[s.id])), '');
    });
    return out.join('\n');
  }

  // ================================================================== Comms
  const READINESS_STATUS = ['Ready', 'On track', 'At risk', 'Blocked', 'Not started'];
  function productUpdateEmail(c) {
    const subject = `${c.tag ? `[${c.tag}] ` : ''}${c.headline || 'Product update'}`;
    const steps = lines(c.how).map((l, i) => `${i + 1}. ${l}`).join('\n');
    const body = [
      'Hi team,', '',
      `${c.summary || ''}`, '',
      'WHAT IT IS', c.what || '', '',
      'WHY IT MATTERS', c.why || '', '',
      'HOW IT WORKS', steps || '', '',
      'WHO GETS IT', c.who || '', '',
      'WHERE IT’S AVAILABLE', c.where || '', '',
      'QUESTIONS', c.contact || '', '',
      'Thanks,', c.from || '',
    ].join('\n');
    return { subject, body };
  }
  function countdownEmail(S, today) {
    const l = S.launch || {}, c = S.comms || {};
    const days = daysBetween(today, l.date);
    const when = !Number.isFinite(days) ? 'Launch date to be confirmed' : days > 0 ? `${days} days to go` : days === 0 ? 'Launch day' : `${-days} days since launch`;
    const subject = `${Number.isFinite(days) && days > 0 ? `${days} days to launch` : 'Launch update'}: ${l.name || 'our launch'}`;
    const plan = P.launchPlan(P.launchTier(l.answers).tier, l.date);
    const done = plan.filter((t) => (l.done || {})[t.id]).length;
    const next = plan.filter((t) => !(l.done || {})[t.id]).slice(0, 3);
    const team = (l.readiness || []).filter((r) => r.team).map((r) => `- ${r.team}${r.owner ? ` (${r.owner})` : ''}: ${r.status || 'Not started'}${r.blockers ? `. Blocker: ${r.blockers}` : ''}`);
    const body = [
      'Hi team,', '',
      `${l.name || 'Launch'}: ${l.date || 'date TBC'}. ${when}.`, '',
      'GOALS', ...lines(c.goals).map((g, i) => `${i + 1}. ${g}`), '',
      'NEED TO KNOW', ...lines(c.notes).map((n) => `- ${n}`), '',
      'STATUS BY TEAM', ...(team.length ? team : ['- No team updates yet']), '',
      `CHECKLIST: ${done} of ${plan.length} tasks done. Coming up next:`, ...next.map((t) => `- ${t.date}: ${t.task} (${t.owner})`), '',
      'RESOURCES', ...lines(c.resources).map((r) => `- ${r}`), '',
      'Reply here with questions or blockers.', '', 'Thanks,', c.from || '',
    ].join('\n');
    return { subject, body, days };
  }
  function commsMarkdown(S, today) {
    const a = productUpdateEmail(S.comms.update), b = countdownEmail(S, today);
    return ['# Launch communications', '', '## Internal product update email', '', `**Subject:** ${a.subject}`, '', '```', a.body, '```', '',
      '## Launch countdown email', '', `**Subject:** ${b.subject}`, '', '```', b.body, '```', ''].join('\n');
  }

  // ============================================================= Sales plan
  function salesPlanMarkdown(S) {
    const sp = S.salesPlan, c = sp.currency || '';
    const ranked = beachheadRank(S.beachhead);
    const sec = (t, ...body) => [`## ${t}`, '', ...body, ''];
    const sub = (t, v) => [`**${t}**`, '', v || '_(not filled in)_', ''];
    const rows = (head, list, f) => (list.length ? [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...list.map((x) => `| ${f(x).map(cell).join(' | ')} |`)] : ['_(none yet)_']);
    const budgetTotal = (sp.budget || []).reduce((s, x) => s + (num(x.cost) || 0), 0);
    const f = funnelPlan(S.funnel);
    return [
      `# Sales plan: ${sp.period || ''}`.trim(), '', `Prepared by ${sp.author || '[name]'}`, '',
      ...sec('1. Mission and background', ...sub('Mission', sp.mission), ...sub('Vision', sp.vision), ...sub('Our story', sp.story)),
      ...sec('2. Team', ...sub('Leadership', sp.leadership), ...sub('Structure', sp.structure), ...sub('Hiring plan', sp.hiring)),
      ...sec('3. Target market',
        ...sub('Beachhead segment (from Beachhead tool)', ranked[0] ? `${ranked[0].name}: ${S.beachhead.ecp.who || ''}` : ''),
        ...sub('ICP fit criteria (from ICP scorer)', bullets(S.icp.criteria.filter((x) => +x.weight >= 4).map((x) => x.name))),
        ...sub('Personas (from Messaging house)', bullets(S.messaging.personas.filter((x) => x.name).map((x) => `${x.name}: cares about ${P.smartLc(x.cares)}`))),
        ...sub('Regions', sp.regions), ...sub('Who we will not target', sp.omissions)),
      ...sec('4. Positioning',
        ...sub('Positioning statement (from Positioning canvas)', `> ${P.positioningStatement(S.positioning)}`),
        ...sub('Market conditions', sp.market), ...sub('Pricing and discounting', sp.pricing)),
      ...sec('5. Competitors (from Competitor analysis)', ...rows(['Competitor', 'Our edge', 'Their edge', 'Counterpoint'], S.competitors.competitors, (x) => [x.name, lines(x.ourEdge).join('; '), lines(x.theirEdge).join('; '), lines(x.counter).join('; ')])),
      ...sec('6. Marketing support', ...rows(['Channel', 'How it supports Sales', 'Contact'], sp.channels.filter((x) => x.channel), (x) => [x.channel, x.plan, x.owner])),
      ...sec('7. Prospecting strategy', sp.prospecting || '_(not filled in)_'),
      ...sec('8. Tools and resources', sp.tools || '_(not filled in)_'),
      ...sec('9. Action plan', ...rows(['Action', 'Owner', 'Due'], sp.actions.filter((x) => x.action), (x) => [x.action, x.owner, x.due])),
      ...sec('10. Goals', ...rows(['Goal', 'Target', 'Due'], sp.goals.filter((x) => x.goal), (x) => [x.goal, x.target, x.due]),
        '', Number.isFinite(f.customersNeeded) ? `Funnel check (from Funnel builder): hitting ${S.funnel.currency || ''}${Math.round(num(S.funnel.target)).toLocaleString('en-IE')} needs ${f.customersNeeded} customers, ${S.funnel.stages.slice(1, -1).map((s, i) => `${f.required[i + 1].toLocaleString('en-IE')} ${s.name}`).join(', ')}.` : ''),
      ...sec('11. Budget', ...rows(['Item', 'Cost'], sp.budget.filter((x) => x.item), (x) => [x.item, `${c}${(num(x.cost) || 0).toLocaleString('en-IE')}`]), '', `**Total: ${c}${budgetTotal.toLocaleString('en-IE')}**`),
    ].join('\n');
  }

  // ================================================================== Brand
  const BRAND_STATUS = ['To do', 'In progress', 'Done', 'N/A'];
  const BRAND_SECTIONS = [
    { id: 'foundations', name: 'Foundations', items: [
      ['purpose', 'Purpose: why the company exists beyond making money'],
      ['mission', 'Mission and vision written down and agreed by leadership'],
      ['values', '3–5 values, each with what it looks like in practice'],
      ['positioning', 'Positioning agreed (see the Positioning canvas)'],
      ['personality', 'Brand personality described in 3–5 traits'],
      ['name', 'Name and tagline checked for meaning in every target market and language'],
    ] },
    { id: 'voice', name: 'Voice and messaging', items: [
      ['voice', 'Voice principles with “we are / we are not” examples'],
      ['tone', 'Tone guidance by situation: marketing, support, errors, bad news'],
      ['messaging', 'Messaging house agreed (see the Messaging house)'],
      ['boilerplate', 'Company descriptions at 25, 50 and 100 words'],
      ['wordlist', 'Word list: preferred terms, terms to avoid, product name spelling and capitalisation'],
    ] },
    { id: 'visual', name: 'Visual identity', items: [
      ['logo', 'Logo files: primary, secondary, icon/favicon, one-colour and reversed'],
      ['logorules', 'Logo rules: clear space, minimum size and examples of misuse'],
      ['colour', 'Colour palette with HEX, RGB and CMYK values'],
      ['contrast', 'Text colours pass WCAG AA contrast (checked in this tool)'],
      ['type', 'Fonts for headings and body, licensed for web and desktop, with fallbacks'],
      ['imagery', 'Photography and illustration style, with examples'],
      ['icons', 'Icon style and chart colours defined'],
    ] },
    { id: 'assets', name: 'Assets and templates', items: [
      ['guidelines', 'Brand guidelines published in one place everyone can find'],
      ['library', 'Shared asset library with current files only; old versions removed'],
      ['templates', 'Templates: slide deck, documents, email signature, social posts'],
      ['product', 'Product UI uses the same colours, type and voice'],
    ] },
    { id: 'touchpoints', name: 'Touchpoint audit', items: [
      ['web', 'Website and landing pages'],
      ['social', 'Social profiles: handles, bios, profile images and banners'],
      ['sales', 'Sales materials: deck, one-pagers, proposals, battlecards'],
      ['inproduct', 'Product: onboarding, emails, in-app copy and error messages'],
      ['support', 'Support: help centre, saved replies and status page'],
      ['people', 'Careers page, events, merchandise and office'],
    ] },
    { id: 'governance', name: 'Legal and governance', items: [
      ['trademark', 'Trademark searched and registered in key markets'],
      ['domains', 'Domains and social handles secured, including common misspellings'],
      ['owner', 'Brand owner named, with an approval process for new assets'],
      ['presskit', 'Press and partner kit with usage rules'],
      ['review', 'Review cadence set (e.g. yearly) and a channel for brand questions'],
    ] },
    { id: 'measure', name: 'Measurement', items: [
      ['awareness', 'Baseline brand awareness (aided and unaided recall survey)'],
      ['search', 'Branded search volume and direct traffic tracked monthly'],
      ['sov', 'Share of voice against competitors'],
      ['perception', 'Customers describe you the way your positioning does (check interviews and reviews)'],
    ] },
  ];
  const BRAND_ITEMS = BRAND_SECTIONS.flatMap((s) => s.items.map(([id, text]) => ({ id, text, section: s.id })));

  function brandProgress(b) {
    const st = (id) => ((b.items || {})[id] || {}).status || 'To do';
    const calc = (items) => {
      const applicable = items.filter((i) => st(i.id) !== 'N/A');
      const done = applicable.filter((i) => st(i.id) === 'Done').length;
      const doing = applicable.filter((i) => st(i.id) === 'In progress').length;
      return { done, doing, total: applicable.length, pct: applicable.length ? Math.round((done / applicable.length) * 100) : 0 };
    };
    return {
      overall: calc(BRAND_ITEMS),
      sections: BRAND_SECTIONS.map((s) => ({ id: s.id, name: s.name, ...calc(BRAND_ITEMS.filter((i) => i.section === s.id)) })),
    };
  }

  // WCAG 2.x contrast ratio between two hex colours.
  function hexToRgb(hex) {
    let h = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  function luminance(rgb) {
    const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrastRatio(a, b) {
    const x = hexToRgb(a), y = hexToRgb(b);
    if (!x || !y) return NaN;
    const [hi, lo] = [luminance(x), luminance(y)].sort((m, n) => n - m);
    return (hi + 0.05) / (lo + 0.05);
  }
  // AA: 4.5 for body text, 3 for large text (18pt+, or 14pt+ bold).
  const contrastGrade = (r) => (!Number.isFinite(r) ? 'n/a' : r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'Large text only' : 'Fail');

  function brandMarkdown(b, S) {
    const pr = brandProgress(b);
    const out = [`# Brand checklist: ${b.name || 'Untitled'}`, '', `**Progress:** ${pr.overall.done} of ${pr.overall.total} done (${pr.overall.pct}%)`, '',
      '## Brand profile', '', `- **Purpose:** ${b.purpose || ''}`, `- **Tagline:** ${b.tagline || ''}`,
      `- **Personality:** ${lines(b.personality).join(', ')}`, `- **Fonts:** headings ${b.headingFont || '—'}; body ${b.bodyFont || '—'}`];
    if (S && S.positioning) out.push(`- **Positioning:** ${P.positioningStatement(S.positioning)}`);
    out.push('', '### Voice', '', '| We are | We are not |', '|---|---|');
    const are = lines(b.weAre), not = lines(b.weAreNot);
    for (let i = 0; i < Math.max(are.length, not.length); i++) out.push(`| ${cell(are[i] || '')} | ${cell(not[i] || '')} |`);
    out.push('', '### Colours', '', '| Colour | HEX | Use | Contrast on white | Contrast on black |', '|---|---|---|---|---|');
    (b.colors || []).forEach((c) => {
      const w = contrastRatio(c.hex, '#ffffff'), k = contrastRatio(c.hex, '#000000');
      out.push(`| ${cell(c.name)} | ${c.hex} | ${cell(c.use)} | ${Number.isFinite(w) ? `${round(w, 2)}:1 ${contrastGrade(w)}` : 'n/a'} | ${Number.isFinite(k) ? `${round(k, 2)}:1 ${contrastGrade(k)}` : 'n/a'} |`);
    });
    BRAND_SECTIONS.forEach((s) => {
      const sp = pr.sections.find((x) => x.id === s.id);
      out.push('', `## ${s.name} (${sp.done}/${sp.total})`, '', '| Status | Item | Owner | Notes |', '|---|---|---|---|');
      s.items.forEach(([id, text]) => {
        const it = (b.items || {})[id] || {};
        const icon = { Done: '✅', 'In progress': '🟡', 'N/A': '➖' }[it.status] || '⬜';
        out.push(`| ${icon} ${it.status || 'To do'} | ${cell(text)} | ${cell(it.owner)} | ${cell(it.note)} |`);
      });
    });
    return out.join('\n') + '\n';
  }
  function brandExample() {
    const done = (owner, note = '') => ({ status: 'Done', owner, note });
    const doing = (owner, note = '') => ({ status: 'In progress', owner, note });
    const todo = (owner = '', note = '') => ({ status: 'To do', owner, note });
    return {
      name: 'Tallyboard',
      purpose: 'Help agencies make money on every project.',
      tagline: 'Know your margin while it still matters.',
      personality: 'Straight-talking\nPractical\nCalm under pressure\nOn the agency’s side',
      weAre: 'Plain-spoken\nConfident with numbers\nWarm\nSpecific',
      weAreNot: 'Jargon-heavy\nSmug or preachy\nOver-familiar\nVague',
      headingFont: 'Fraunces (serif)', bodyFont: 'Inter (sans-serif)',
      colors: [
        { name: 'Deep teal', hex: '#1F5F5B', use: 'Primary: buttons, links, headings' },
        { name: 'Ink', hex: '#1D2330', use: 'Body text, dark backgrounds' },
        { name: 'Coral', hex: '#E07A5F', use: 'Accent: highlights, charts' },
        { name: 'Sand', hex: '#F6F4EF', use: 'Page backgrounds' },
      ],
      items: {
        purpose: done('CEO'), mission: done('CEO'), values: doing('People lead', 'Draft shared with leadership'),
        positioning: done('PMM'), personality: done('PMM'), name: todo('PMM', 'Check Irish and German meanings before the UK/DE push'),
        voice: done('Content lead'), tone: doing('Content lead', 'Support and error states still to do'), messaging: done('PMM'),
        boilerplate: doing('PMM', '25 and 50 words done'), wordlist: todo('Content lead'),
        logo: done('Design'), logorules: done('Design'), colour: done('Design'), contrast: doing('Design', 'Coral fails on white for body text'),
        type: done('Design'), imagery: todo('Design'), icons: todo('Design'),
        guidelines: doing('Design', 'Draft in Notion'), library: todo('Design'), templates: doing('PMM', 'Deck done; social templates next'), product: todo('Product design'),
        web: done('Web'), social: doing('Social', 'LinkedIn banner outdated'), sales: doing('PMM'), inproduct: todo('Product'), support: todo('Support'), people: { status: 'N/A', owner: '', note: 'No office or merch yet' },
        trademark: doing('Legal', 'EU filing submitted'), domains: done('Ops'), owner: done('Head of Marketing'), presskit: todo('Comms'), review: todo('Head of Marketing'),
        awareness: todo('Marketing'), search: done('Growth'), sov: todo('PMM'), perception: doing('PMM', 'Tagging review sites quarterly'),
      },
    };
  }

  // ======================================================= Brand marketing plan
  const BRAND_AREAS = [
    { id: 'strategy', name: 'Strategy & foundations', tasks: ['Refresh the brand platform: purpose, mission, values, personality, promise', 'Align the brand story with product positioning', 'Run audience perception research against competitors', 'Define brand architecture: company, products, sub-brands'] },
    { id: 'identity', name: 'Identity & guidelines', tasks: ['Update visual identity: logo, colour, type, imagery', 'Write verbal identity: voice, tone, word list, boilerplate', 'Publish brand guidelines and refresh the asset library', 'Brief and manage design agency or freelancers'] },
    { id: 'campaigns', name: 'Campaigns & content', tasks: ['Plan and run a brand awareness campaign', 'Publish a flagship research report or point-of-view piece', 'Set the brand voice and consistency for social channels', 'Choose sponsorships, events and partnerships that fit the brand'] },
    { id: 'governance', name: 'Consistency & governance', tasks: ['Set up a review and approval process for brand materials', 'Audit every touchpoint for consistency', 'Train teams on the brand guidelines', 'Protect trademarks, domains and social handles with Legal'] },
    { id: 'reputation', name: 'Reputation & PR', tasks: ['Plan press, analyst relations and awards with Comms', 'Build founder and executive visibility', 'Monitor sentiment and reviews', 'Write a brand crisis plan'] },
    { id: 'employer', name: 'Employer & internal brand', tasks: ['Refresh the careers site and recruiting content with HR', 'Launch an employee advocacy programme', 'Make sure every employee can explain what we do and why it matters'] },
    { id: 'measure', name: 'Measurement', tasks: ['Set a brand-health baseline: awareness, consideration, share of voice', 'Track branded search, direct traffic, NPS and sentiment monthly', 'Connect brand work to pipeline and win rates', 'Report brand health to leadership each quarter'] },
  ];
  const PLAN_QUARTERS = ['Backlog', 'Q1', 'Q2', 'Q3', 'Q4'];
  const PLAN_STATUS = ['Not started', 'In progress', 'Done', 'Blocked'];
  const PLAN_PRIORITY = ['High', 'Medium', 'Low'];

  function starterTasks(existing) {
    const have = new Set((existing || []).map((t) => String(t.task).trim().toLowerCase()));
    return BRAND_AREAS.flatMap((a) => a.tasks.filter((t) => !have.has(t.toLowerCase()))
      .map((t) => ({ area: a.id, task: t, owner: '', quarter: 'Backlog', status: 'Not started', priority: 'Medium' })));
  }

  // Metric status against a straight-line path from baseline (start of year) to target (end of Q4).
  function metricStatus(m) {
    const qs = ['q1', 'q2', 'q3', 'q4'];
    const isSet = (v) => v !== '' && v != null && Number.isFinite(num(v));
    let k = 0;
    qs.forEach((q, i) => { if (isSet(m[q])) k = i + 1; });
    const base = num(m.baseline), target = num(m.target);
    if (!k || !Number.isFinite(base) || !Number.isFinite(target)) return { quarter: k, latest: NaN, status: 'No data', progress: NaN };
    const latest = num(m[qs[k - 1]]);
    const expected = base + ((target - base) * k) / 4;
    const progress = target === base ? 1 : (latest - base) / (target - base);
    const ratio = expected === base ? 1 : (latest - base) / (expected - base);
    const status = ratio >= 1 ? 'On track' : ratio >= 0.5 ? 'Behind' : 'Off track';
    return { quarter: k, latest, expected, progress, status };
  }

  function brandPlanSummary(bp) {
    const tasks = bp.tasks || [];
    return BRAND_AREAS.map((a) => {
      const t = tasks.filter((x) => x.area === a.id);
      return { id: a.id, name: a.name, total: t.length, done: t.filter((x) => x.status === 'Done').length, planned: t.filter((x) => x.quarter && x.quarter !== 'Backlog').length };
    });
  }

  function brandPlanMarkdown(bp) {
    const area = (id) => (BRAND_AREAS.find((a) => a.id === id) || {}).name || id;
    const fmt = (v) => (v === '' || v == null ? '—' : v);
    const out = [`# Brand marketing plan ${bp.year || ''}`.trim(), '', bp.owner ? `Owner: ${bp.owner}` : '', '', '## Brand health scorecard', '',
      '| Metric | Baseline | Q1 | Q2 | Q3 | Q4 | Target | Status |', '|---|---|---|---|---|---|---|---|'];
    (bp.metrics || []).forEach((m) => {
      const s = metricStatus(m);
      out.push(`| ${cell(m.name)}${m.unit ? ` (${cell(m.unit)})` : ''} | ${fmt(m.baseline)} | ${fmt(m.q1)} | ${fmt(m.q2)} | ${fmt(m.q3)} | ${fmt(m.q4)} | ${fmt(m.target)} | ${s.status} |`);
    });
    out.push('', '## Plan by quarter');
    PLAN_QUARTERS.slice(1).concat('Backlog').forEach((q) => {
      const t = (bp.tasks || []).filter((x) => (x.quarter || 'Backlog') === q);
      if (!t.length) return;
      out.push('', `### ${q}`, '', '| Area | Task | Owner | Priority | Status |', '|---|---|---|---|---|');
      t.forEach((x) => out.push(`| ${area(x.area)} | ${cell(x.task)} | ${cell(x.owner)} | ${x.priority || ''} | ${x.status || ''} |`));
    });
    out.push('', '## Coverage by area', '', '| Area | Tasks | Scheduled | Done |', '|---|---|---|---|');
    brandPlanSummary(bp).forEach((a) => out.push(`| ${a.name} | ${a.total} | ${a.planned} | ${a.done} |`));
    return out.join('\n') + '\n';
  }

  function brandPlanExample(year) {
    const T = (area, task, owner, quarter, status, priority = 'Medium') => ({ area, task, owner, quarter, status, priority });
    return {
      year: String(year), owner: 'Brand marketing',
      metrics: [
        { name: 'Aided awareness in target segment', unit: '%', baseline: 12, target: 25, q1: 14, q2: 18, q3: '', q4: '' },
        { name: 'Branded search', unit: 'per month', baseline: 900, target: 1600, q1: 980, q2: 1100, q3: '', q4: '' },
        { name: 'Share of voice vs top 3 rivals', unit: '%', baseline: 8, target: 15, q1: 9, q2: 9, q3: '', q4: '' },
        { name: 'Direct website traffic', unit: 'per month', baseline: 4000, target: 6000, q1: 4500, q2: 5100, q3: '', q4: '' },
        { name: 'NPS', unit: '', baseline: 32, target: 40, q1: 34, q2: 33, q3: '', q4: '' },
        { name: 'Average review rating', unit: 'out of 5', baseline: 4.3, target: 4.6, q1: 4.4, q2: 4.5, q3: '', q4: '' },
      ],
      tasks: [
        T('strategy', 'Run audience perception research against competitors', 'Brand lead', 'Q1', 'Done', 'High'),
        T('strategy', 'Align the brand story with product positioning', 'Brand + PMM', 'Q1', 'Done', 'High'),
        T('identity', 'Write verbal identity: voice, tone, word list, boilerplate', 'Content lead', 'Q1', 'Done'),
        T('identity', 'Publish brand guidelines and refresh the asset library', 'Design', 'Q2', 'In progress', 'High'),
        T('measure', 'Set a brand-health baseline: awareness, consideration, share of voice', 'Brand lead', 'Q1', 'Done', 'High'),
        T('campaigns', 'Publish a flagship research report: the agency margin benchmark', 'Content lead', 'Q2', 'In progress', 'High'),
        T('campaigns', 'Plan and run a brand awareness campaign: “Know your margin”', 'Brand lead', 'Q3', 'Not started', 'High'),
        T('governance', 'Set up a review and approval process for brand materials', 'Brand lead', 'Q2', 'Blocked', 'Medium'),
        T('governance', 'Train teams on the brand guidelines', 'Brand lead', 'Q3', 'Not started'),
        T('reputation', 'Build founder and executive visibility', 'Comms', 'Q2', 'In progress'),
        T('reputation', 'Write a brand crisis plan', 'Comms', 'Q4', 'Not started', 'Low'),
        T('employer', 'Refresh the careers site and recruiting content with HR', 'People + Design', 'Q3', 'Not started'),
        T('measure', 'Report brand health to leadership each quarter', 'Brand lead', 'Q4', 'Not started'),
        T('campaigns', 'Choose sponsorships, events and partnerships that fit the brand', '', 'Backlog', 'Not started', 'Low'),
      ],
    };
  }

  // ============================================================ Example data
  function exampleExtra(today) {
    const base = today || new Date().toISOString().slice(0, 10);
    const year = +base.slice(0, 4) + 1;
    return {
      brand: brandExample(),
      brandPlan: brandPlanExample(year),
      beachhead: {
        weights: { pain: 5, wtp: 4, growth: 3, access: 4, expand: 3, proof: 3 },
        segments: [
          { name: 'Digital agencies, 20–80 people, mostly fixed-fee work', ratings: { pain: 5, wtp: 4, growth: 3, access: 4, expand: 4, proof: 4 } },
          { name: 'IT consultancies, 100–200 people, time and materials', ratings: { pain: 3, wtp: 5, growth: 3, access: 2, expand: 4, proof: 2 } },
          { name: 'Architecture practices', ratings: { pain: 4, wtp: 3, growth: 2, access: 2, expand: 2, proof: 1 } },
          { name: 'Freelancers and micro-studios', ratings: { pain: 3, wtp: 1, growth: 4, access: 5, expand: 2, proof: 3 } },
        ],
        ecp: {
          who: 'Operations or delivery lead at a 20–80 person digital agency in Ireland or the UK, where most projects are fixed-fee',
          trigger: 'A big project ran over budget last quarter and the founders want to know why',
          pain: '“We only find out we lost money on a project when we do the books.”',
          today: 'A timesheet tool plus a spreadsheet the ops lead updates monthly',
          where: 'Agency owner communities and Slack groups\nIndustry association events\nAccountants who specialise in agencies',
          evidence: '6 of 8 discovery interviews named overruns as a top-3 problem\n2 agencies asked to join the beta',
        },
        validation: {
          desirability: { status: 'Validated', evidence: 'Interviews plus 2 beta requests' },
          feasibility: { status: 'Testing', evidence: 'Integrations with the two most common timesheet tools in progress' },
          viability: { status: 'Untested', evidence: 'Need to test €49/seat pricing with 5 prospects' },
        },
      },
      swot: {
        subject: 'Tallyboard',
        strengths: 'Margin forecasting no general PM tool offers\nBuilt with agencies, so the workflow fits from day one\nFast onboarding: live in a week',
        weaknesses: 'Small brand; little awareness outside early customers\nFew integrations so far\nNo enterprise features (SSO, audit logs)',
        opportunities: 'Clients pushing agencies towards fixed fees\nAccountants looking for tools to recommend to agency clients\nAI-assisted forecasting is now affordable to build',
        threats: 'General work-management apps adding time tracking\nAgency budgets tighten in a downturn\nCheap point tools competing on price',
        so: 'Partner with agency accountants and lead with fixed-fee margin protection',
        wo: 'Build the top 5 integrations to remove a common objection',
        st: 'Make margin forecasting the hero of every comparison against general PM tools',
        wt: 'Offer a starter plan so price-led buyers do not go elsewhere',
      },
      competitors: {
        xLabel: 'Ease of setup',
        yLabel: 'Depth for client work',
        us: { segment: 'Agencies, 20–200 people', pricing: '€49 per user / month', positioning: 'Profitability for client work', x: 8, y: 9 },
        competitors: [
          { name: 'Plannr (fictional)', segment: 'Any team', pricing: '€12–24 per user / month', positioning: 'Flexible work management', x: 7, y: 3,
            ourEdge: 'Budgets, time and invoicing in one place\nMargin forecasting', theirEdge: 'Brand recognition\nBroader use cases', counter: 'Compare total cost including the time-tracking and invoicing add-ons they need' },
          { name: 'ProjectSuite (fictional)', segment: 'Large professional services firms', pricing: 'Custom; typically €60k+ per year', positioning: 'Enterprise PSA', x: 2, y: 8,
            ourEdge: 'Live in a week, not 6 months\nPriced for mid-sized agencies', theirEdge: 'Resource planning at scale\nEnterprise compliance', counter: 'Most agencies under 200 people never use 80% of an enterprise PSA' },
          { name: 'Spreadsheets', segment: 'Everyone', pricing: 'Free', positioning: 'The default', x: 9, y: 2,
            ourEdge: 'Live data instead of month-end updates\nNo manual reconciling', theirEdge: 'Free and infinitely flexible', counter: 'Ask how many hours a month go into keeping the sheet up to date' },
        ],
        features: [
          { name: 'Time tracking', us: 2, scores: [1, 2, 0] },
          { name: 'Budget vs actual per project', us: 2, scores: [0, 2, 1] },
          { name: 'Margin forecasting', us: 2, scores: [0, 1, 0] },
          { name: 'Invoicing', us: 2, scores: [0, 2, 0] },
          { name: 'Resource planning', us: 1, scores: [1, 2, 0] },
          { name: 'Enterprise security (SSO, audit)', us: 0, scores: [2, 2, 0] },
        ],
      },
      portfolio: {
        products: [
          { name: 'Tallyboard Core', cls: 'platform', stage: 'growth', buying: 'Ops lead champions it; founder signs off. 4–6 week cycle.', competing: 'General PM apps, spreadsheets', price: 'Mid-market', next: 'Expand into the UK; add the top integrations' },
          { name: 'Margin forecasting', cls: 'addon', stage: 'development', buying: 'Upsell to existing Core customers', competing: 'Manual spreadsheet models', price: 'Premium add-on', next: 'Beta with 10 customers, then a Tier 1 launch' },
          { name: 'Timesheets Lite', cls: 'service', stage: 'decline', buying: 'Self-serve, monthly card payment', competing: 'Free timesheet apps', price: 'Low end', next: 'Stop new sales; migrate users to Core' },
        ],
      },
      roadmap: {
        title: 'Tallyboard',
        year: String(year),
        items: [
          { team: 'Product', title: 'Margin forecasting beta', start: 1, end: 3, status: 'In progress', notes: '' },
          { team: 'Product', title: 'Accounting integrations', start: 3, end: 6, status: 'Planned', notes: 'Top 2 first' },
          { team: 'Product', title: 'SSO and audit log', start: 8, end: 11, status: 'Planned', notes: 'Unlocks 200+ person agencies' },
          { team: 'Marketing', title: 'Margin forecasting launch (Tier 1)', start: 3, end: 4, status: 'Planned', notes: '' },
          { team: 'Marketing', title: 'UK agency partner programme', start: 5, end: 9, status: 'Planned', notes: '' },
          { team: 'Sales', title: 'Enablement: new pitch and battlecards', start: 2, end: 3, status: 'In progress', notes: '' },
          { team: 'Customer Success', title: 'Migrate Timesheets Lite users', start: 6, end: 10, status: 'At risk', notes: 'Needs pricing decision' },
        ],
      },
      funnel: {
        period: `FY${year}`, currency: '€', target: 600000, acv: 9000,
        stages: [
          { name: 'Website visitors', rate: '', actual: 90000 },
          { name: 'Leads', rate: 2.5, actual: 2100 },
          { name: 'MQLs', rate: 40, actual: 700 },
          { name: 'SQLs', rate: 50, actual: 380 },
          { name: 'Opportunities', rate: 60, actual: 170 },
          { name: 'Customers', rate: 25, actual: 41 },
        ],
      },
      journey: {
        persona: 'Head of delivery at a 40-person agency',
        scenario: 'Looking for a way to stop fixed-fee projects running over budget',
        stages: [
          { name: 'Awareness', emotion: 2, goal: 'Understand why projects keep running over', actions: 'Searches for “agency project profitability”\nAsks peers in a Slack community', touchpoints: 'Search, blog, peer communities', thoughts: 'Is this just us?', pains: 'Generic advice that ignores how agencies bill', opportunities: 'Agency-specific benchmark report', owner: 'Content' },
          { name: 'Consideration', emotion: 3, goal: 'Compare ways to fix it', actions: 'Reads comparisons\nWatches a demo video', touchpoints: 'Website, comparison pages, webinars', thoughts: 'Do I need a whole new tool?', pains: 'Hard to compare tools like for like', opportunities: 'Honest comparison pages and a margin calculator', owner: 'PMM' },
          { name: 'Decision', emotion: 3, goal: 'Get the founders to agree', actions: 'Runs a trial on one live project\nBuilds a business case', touchpoints: 'Trial, sales call, ROI deck', thoughts: 'Will the team actually use it?', pains: 'Needs proof for a sceptical founder', opportunities: 'ROI template and a founder-facing case study', owner: 'Sales' },
          { name: 'Onboarding', emotion: 4, goal: 'Get live without disrupting projects', actions: 'Imports projects\nInvites the team', touchpoints: 'Onboarding emails, CSM call', thoughts: 'This is quicker than expected', pains: 'Timesheet migration takes effort', opportunities: 'One-click import from popular tools', owner: 'CS' },
          { name: 'Adoption', emotion: 5, goal: 'Catch overruns early', actions: 'Gets the first budget alert\nReviews margin weekly', touchpoints: 'Product, alerts, weekly digest', thoughts: 'We caught it in time', pains: 'Some PMs still log time late', opportunities: 'Nudges and a manager digest', owner: 'Product' },
          { name: 'Advocacy', emotion: 4, goal: 'Share the win', actions: 'Mentions it to peers\nAgrees to a case study', touchpoints: 'Community, referrals, reviews', thoughts: 'Others should know about this', pains: 'No easy way to refer', opportunities: 'Referral programme with agency partners', owner: 'Marketing' },
        ],
      },
      pitch: {
        title: 'Tallyboard first-call pitch',
        insight: 'Clients are moving agencies to fixed fees, so every hour over budget now comes straight out of margin\nMost agencies only see a project’s real margin at month-end, when it is too late to act',
        alternatives: 'Spreadsheets: flexible and free, but always out of date and only as good as the person maintaining them\nGeneral work-management apps: great for tasks, but blind to budgets and cost\nEnterprise PSA suites: powerful, but take months to roll out and are priced for 500-person firms',
        perfectWorld: 'In a perfect world you would see each project’s margin while the work is happening\nYou would get warned weeks before a project goes over, not after\nIt would take days to set up, not months, and fit how agencies already bill',
        intro: 'Tallyboard is a project profitability platform built for agencies of 20–200 people.',
        value: 'See profit in real time: every hour is costed against the budget as it is logged\nCatch scope creep early: margin forecasts flag at-risk projects weeks ahead\nBill faster: approved time turns into accurate invoices in one click',
        proof: 'Demo: a live project going amber, then the alert that caught it\n[Customer story: agency that recovered an overrun]\n[Stat: time saved on month-end reporting]',
        objections: '“We already use a PM tool” → Keep it for tasks; Tallyboard connects to it and adds the budget view it lacks\n“Our team won’t log time” → Timers, reminders and a manager digest; most teams hit 90%+ logging in a month',
        ask: 'Pick one live fixed-fee project and we will set it up together in a 30-minute session this week',
      },
      comms: {
        from: 'Product Marketing',
        goals: '40 margin-forecasting add-on deals in the first 90 days\n30% of active customers try forecasting within 60 days\n€120k new pipeline from the launch campaign',
        notes: 'Pricing for the add-on is now final: €15 per user per month\nThe launch webinar moves to a Thursday',
        resources: 'Launch plan (link)\nMessaging house (link)\nBattlecards (link)',
        update: {
          tag: 'Beta', headline: 'Margin forecasting is live for beta customers',
          summary: 'Margin forecasting is now switched on for our 10 beta customers. Here is what it does and what it means for your accounts.',
          what: 'Tallyboard now predicts each project’s final margin from the time logged so far and the work remaining.',
          why: 'Overruns are the top reason agencies lose money on fixed-fee work, and today most only find out after the project ends. Forecasting flags at-risk projects weeks earlier, while there is still time to act.',
          how: 'Open any project and select the Forecast tab\nSet the remaining effort, or accept the suggested estimate\nTurn on alerts to be notified when forecast margin drops below target',
          who: 'Beta customers only for now. General availability is planned for the launch date as a paid add-on.',
          where: 'All regions; English only during the beta.',
          contact: 'Questions to the PMM team in #launch-forecasting, or email the product lead directly.',
        },
      },
      salesPlan: {
        period: `H1 ${year}`, author: 'Product Marketing', currency: '€',
        mission: 'Help agencies make money on every project.',
        vision: 'Every agency knows, in real time, which work is profitable.',
        story: 'Started by former agency operators who were tired of finding out about overruns at month-end.',
        leadership: 'Head of Sales; Sales Manager (EMEA)',
        structure: '2 SDRs feeding 3 account executives, organised by region (Ireland, UK).',
        hiring: 'One UK-based AE in Q2 once pipeline coverage passes 3×.',
        regions: 'Ireland first, then the UK (London and Manchester agency clusters).',
        omissions: 'Freelancers and micro-studios (low willingness to pay); in-house marketing teams (no client billing).',
        market: 'Fixed-fee pricing is spreading and agency margins are under pressure, which makes profitability visibility a board-level topic.',
        pricing: 'List price per user. Annual prepay earns up to 15% off; anything more needs the Head of Sales to approve.',
        prospecting: 'SDRs target A-tier accounts from the ICP scorer with a 3-step sequence tied to a recent trigger (new ops hire, funding, a public overrun story). Partners refer warm leads.',
        tools: 'CRM with deal stages matching the funnel; call recording; battlecards; ROI template; case-study library.',
        channels: [
          { channel: 'Content and SEO', plan: 'Comparison pages and the margin benchmark report create inbound demand', owner: 'Content lead' },
          { channel: 'Events', plan: 'Two agency-association events per quarter, with SDR follow-up within 48 hours', owner: 'Field marketing' },
          { channel: 'Partners', plan: 'Agency accountants refer clients; joint webinars each month', owner: 'Partnerships' },
          { channel: 'Customer marketing', plan: 'Case studies and referral programme', owner: 'PMM' },
        ],
        actions: [
          { action: 'Roll out new pitch and battlecards', owner: 'PMM', due: `${year}-02-15` },
          { action: 'Launch partner referral programme', owner: 'Partnerships', due: `${year}-04-01` },
          { action: 'Hire UK account executive', owner: 'Head of Sales', due: `${year}-06-30` },
        ],
        goals: [
          { goal: 'New ARR', target: '€300k', due: 'End of H1' },
          { goal: 'Win rate on qualified opportunities', target: '25%', due: 'End of H1' },
          { goal: 'Average sales cycle', target: '< 45 days', due: 'End of H1' },
        ],
        budget: [
          { item: 'Events and travel', cost: 18000 },
          { item: 'Paid search and LinkedIn', cost: 24000 },
          { item: 'Partner incentives', cost: 8000 },
          { item: 'Sales tools', cost: 6000 },
        ],
      },
    };
  }

  return {
    MONTHS, daysBetween,
    swotMarkdown,
    FEATURE_LEVELS, FEATURE_ICONS, featureCoverage, competitorMarkdown,
    LIFECYCLE, CLASSES, portfolioMarkdown,
    ROADMAP_STATUS, quarterOf, roadmapMarkdown,
    funnelPlan, funnelMarkdown,
    JOURNEY_ROWS, EMOTIONS, journeyMarkdown,
    BEACHHEAD_CRITERIA, VALIDATION, VALIDATION_STATUS, beachheadRank, beachheadMarkdown,
    PITCH_STEPS, pitchFromState, pitchMarkdown,
    READINESS_STATUS, productUpdateEmail, countdownEmail, commsMarkdown,
    salesPlanMarkdown,
    BRAND_STATUS, BRAND_SECTIONS, BRAND_ITEMS, brandProgress, contrastRatio, contrastGrade, brandMarkdown,
    BRAND_AREAS, PLAN_QUARTERS, PLAN_STATUS, PLAN_PRIORITY, starterTasks, metricStatus, brandPlanSummary, brandPlanMarkdown,
    exampleExtra,
  };
});
