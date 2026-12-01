/* PMM Toolkit: user interface. All calculations live in core.js (window.PMM). */
(function () {
  'use strict';
  const P = window.PMM;
  const STATE_KEY = 'pmm-toolkit-v1';
  const AI_KEY = 'pmm-toolkit-ai';

  // ------------------------------------------------------------ utilities
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  const getPath = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  function setPath(o, path, v) {
    const ks = path.split('.');
    const last = ks.pop();
    const parent = ks.reduce((x, k) => (x[k] ??= {}), o);
    parent[last] = v;
  }
  // Fill in anything missing from a saved or imported state with the example defaults.
  function merge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over : base;
    if (base && typeof base === 'object') {
      const out = { ...base };
      if (over && typeof over === 'object') for (const k of Object.keys(over)) out[k] = k in base ? merge(base[k], over[k]) : over[k];
      return out;
    }
    return over === undefined ? base : over;
  }
  const money = (v, c = '') => (Number.isFinite(v) ? c + Math.round(v).toLocaleString('en-IE') : 'n/a');
  const listHtml = (text, empty = 'Not filled in yet') => {
    const ls = P.lines(text);
    return ls.length ? `<ul>${ls.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : `<p class="empty">${empty}</p>`;
  };
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function download(name, text, type = 'text/markdown') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // --------------------------------------------------------------- state
  let S = merge(P.exampleState(), store.get(STATE_KEY) || {});
  let ai = merge({ apiKey: '', model: 'claude-sonnet-5-5' }, store.get(AI_KEY) || {});
  const save = () => store.set(STATE_KEY, S);

  // ------------------------------------------------------- form builders
  function field(path, label, opts = {}) {
    const { type = 'text', hint = '', rows = 3, placeholder = '', cls = '' } = opts;
    const v = getPath(S, path) ?? '';
    const ctl = type === 'textarea'
      ? `<textarea data-bind="${path}" rows="${rows}" placeholder="${esc(placeholder)}">${esc(v)}</textarea>`
      : `<input type="${type}" data-bind="${path}" value="${esc(v)}" placeholder="${esc(placeholder)}"${type === 'number' ? ' step="any"' : ''}>`;
    return `<label class="field ${cls}"><span class="lbl">${esc(label)}</span>${hint ? `<span class="hint">${esc(hint)}</span>` : ''}${ctl}</label>`;
  }
  const group = (title, body, note = '') => `<fieldset><legend>${esc(title)}</legend>${note ? `<p class="hint">${esc(note)}</p>` : ''}${body}</fieldset>`;

  // =============================================================== TOOLS
  const TOOLS = {};

  // ------------------------------------------------------------ positioning
  TOOLS.positioning = {
    name: 'Positioning canvas',
    blurb: 'Work through the five components of positioning from April Dunford’s “Obviously Awesome”. The statement on the right updates as you type.',
    form: () => `
      <details class="ai-box">
        <summary>✨ Draft the canvas with Claude (optional)</summary>
        ${field('positioning.aiBrief', 'Describe your product', { type: 'textarea', rows: 4, hint: 'A few sentences: what it does, who uses it, what it replaces.', placeholder: 'e.g. A time-tracking and budgeting tool for creative agencies that…' })}
        <label class="field"><span class="lbl">Anthropic API key</span><span class="hint">Stored only in this browser and sent only to api.anthropic.com.</span>
          <input type="password" data-ai="apiKey" value="${esc(ai.apiKey)}" placeholder="sk-ant-…" autocomplete="off"></label>
        <label class="field"><span class="lbl">Model</span><input type="text" data-ai="model" value="${esc(ai.model)}"></label>
        <button type="button" class="primary" data-act="ai-draft">Draft with Claude</button>
        <span id="ai-status" class="hint"></span>
      </details>
      ${field('positioning.product', 'Product name')}
      ${field('positioning.alternatives', '1. Competitive alternatives', { type: 'textarea', hint: 'What would customers use if you didn’t exist? One per line, written to follow “today they rely on…”.' })}
      ${field('positioning.attributes', '2. Unique attributes', { type: 'textarea', rows: 4, hint: 'Capabilities the alternatives lack. Start each line with a verb, e.g. “Tracks time against budgets”.' })}
      ${field('positioning.value', '3. Value', { type: 'textarea', hint: 'What those attributes let customers do. Start with a verb. The first line goes in the statement.' })}
      ${field('positioning.customers', '4. Best-fit customers', { type: 'textarea', rows: 2, hint: 'Who cares most about that value? Be specific about size, industry and situation.' })}
      ${field('positioning.category', '5. Market category', { hint: 'The frame of reference that makes your value obvious.' })}
      ${field('positioning.trend', 'Relevant trend (optional)', { type: 'textarea', rows: 2, hint: 'A shift in the market that makes this matter now.' })}
    `,
    preview: () => {
      const p = S.positioning;
      return `
        <div class="statement"><span class="kicker">Positioning statement</span><p>${esc(P.positioningStatement(p))}</p></div>
        <div class="canvas">
          <div class="cell"><h3>Competitive alternatives</h3>${listHtml(p.alternatives)}</div>
          <div class="cell"><h3>Unique attributes</h3>${listHtml(p.attributes)}</div>
          <div class="cell"><h3>Value</h3>${listHtml(p.value)}</div>
          <div class="cell"><h3>Best-fit customers</h3>${listHtml(p.customers)}</div>
          <div class="cell"><h3>Market category</h3>${p.category ? `<p>${esc(p.category)}</p>` : '<p class="empty">Not filled in yet</p>'}</div>
          <div class="cell"><h3>Relevant trend</h3>${p.trend ? `<p>${esc(p.trend)}</p>` : '<p class="empty">Optional</p>'}</div>
        </div>
        <p class="footnote">Read the chain left to right: alternatives → attributes they lack → the value those enable → who cares most → the category that makes it obvious.</p>`;
    },
    md: () => P.positioningMarkdown(S.positioning),
  };

  // -------------------------------------------------------------- messaging
  TOOLS.messaging = {
    name: 'Messaging house',
    blurb: 'One value proposition on the roof, three pillars holding it up, and proof under every pillar. Then tailor the lead message by persona.',
    form: () => `
      ${field('messaging.valueProp', 'Value proposition (the roof)', { type: 'textarea', rows: 2, hint: 'One sentence a customer would repeat to a colleague.' })}
      ${S.messaging.pillars.map((_, i) => group(`Pillar ${i + 1}`, `
        ${field(`messaging.pillars.${i}.title`, 'Headline')}
        ${field(`messaging.pillars.${i}.message`, 'Supporting message', { type: 'textarea', rows: 2 })}
        ${field(`messaging.pillars.${i}.proof`, 'Proof points', { type: 'textarea', rows: 2, hint: 'Features, data, quotes or case studies. One per line.' })}`)).join('')}
      ${group('Personas', S.messaging.personas.map((_, i) => `<div class="pair">
        ${field(`messaging.personas.${i}.name`, `Persona ${i + 1}`)}
        ${field(`messaging.personas.${i}.cares`, 'Cares about')}
        ${field(`messaging.personas.${i}.angle`, 'Lead with', { type: 'textarea', rows: 2 })}</div>`).join(''))}
    `,
    preview: () => {
      const m = S.messaging;
      return `
        <div class="house">
          <div class="roof"><span class="kicker">Value proposition</span><p>${esc(m.valueProp) || '<span class="empty">Add your value proposition</span>'}</p></div>
          <div class="pillars">${m.pillars.map((p) => `
            <div class="pillar"><h3>${esc(p.title) || '<span class="empty">Pillar</span>'}</h3><p>${esc(p.message)}</p>
              <div class="proof"><span class="kicker">Proof</span>${listHtml(p.proof, 'Add proof')}</div></div>`).join('')}
          </div>
          <div class="foundation">Foundation: positioning, voice and brand</div>
        </div>
        <h3 class="sub">By persona</h3>
        <table class="tbl"><thead><tr><th>Persona</th><th>Cares about</th><th>Lead with</th></tr></thead><tbody>
          ${m.personas.filter((p) => p.name).map((p) => `<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.cares)}</td><td>${esc(p.angle)}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">Add a persona</td></tr>'}
        </tbody></table>`;
    },
    md: () => P.messagingMarkdown(S.messaging),
  };

  // ----------------------------------------------------------------- launch
  TOOLS.launch = {
    name: 'Launch tier planner',
    blurb: 'Answer six questions to tier the launch, then get a dated checklist sized to match. Tick tasks off as you go.',
    form: () => `
      ${field('launch.name', 'What are you launching?')}
      ${field('launch.date', 'Launch date', { type: 'date' })}
      ${group('Tiering questions', P.TIER_QUESTIONS.map((q) => `
        <label class="check"><input type="checkbox" data-bind="launch.answers.${q.id}" ${S.launch.answers[q.id] ? 'checked' : ''}>
        <span>${esc(q.q)} <em>+${q.pts}</em></span></label>`).join(''), 'Tier 1 at 8+ points, Tier 2 at 4–7, Tier 3 below 4.')}
    `,
    preview: () => {
      const l = S.launch;
      const r = P.launchTier(l.answers);
      const plan = P.launchPlan(r.tier, l.date);
      const done = plan.filter((t) => l.done[t.id]).length;
      let phase = '';
      const rows = plan.map((t) => {
        const head = t.phase !== phase ? `<tr class="phase"><td colspan="4">${(phase = t.phase)}</td></tr>` : '';
        return `${head}<tr class="${l.done[t.id] ? 'done' : ''}">
          <td><input type="checkbox" aria-label="Done" data-bind="launch.done.${t.id}" ${l.done[t.id] ? 'checked' : ''}></td>
          <td class="nowrap">${t.when}<br><small>${t.date}</small></td><td>${esc(t.task)}</td><td class="muted">${esc(t.owner)}</td></tr>`;
      }).join('');
      return `
        <div class="tier tier${r.tier}">
          <div class="tier-badge">Tier ${r.tier}</div>
          <div><div class="meter"><span style="width:${(r.score / r.max) * 100}%"></span></div>
          <p><strong>${r.score}/${r.max} points.</strong> ${esc(r.info)}</p></div>
        </div>
        <p class="progress">${done} of ${plan.length} tasks done</p>
        <table class="tbl checklist"><thead><tr><th></th><th>When</th><th>Task</th><th>Owner</th></tr></thead><tbody>${rows}</tbody></table>`;
    },
    md: () => P.launchMarkdown(S.launch),
  };

  // ------------------------------------------------------------- battlecard
  TOOLS.battlecard = {
    name: 'Battlecard builder',
    blurb: 'A one-page card Sales can read in the minute before a call: why we win, where they’re strong, questions to ask and what to say back.',
    form: () => `
      ${field('battlecard.competitor', 'Competitor')}
      ${field('battlecard.theirPitch', 'Their pitch, in one line')}
      ${field('battlecard.advantages', 'Why we win', { type: 'textarea', rows: 4, hint: 'One per line. Specific and provable beats broad.' })}
      ${field('battlecard.theirStrengths', 'Where they are strong', { type: 'textarea', hint: 'Be honest; reps lose trust in cards that pretend otherwise.' })}
      ${field('battlecard.whenTheyWin', 'When they tend to win', { type: 'textarea', hint: 'Deal patterns from win/loss data. Helps reps qualify out early.' })}
      ${field('battlecard.landmines', 'Landmine questions', { type: 'textarea', hint: 'Questions that expose the gaps in their approach.' })}
      ${group('Objection handling', S.battlecard.objections.map((_, i) => `<div class="pair">
        ${field(`battlecard.objections.${i}.o`, 'They say')}${field(`battlecard.objections.${i}.r`, 'We say', { type: 'textarea', rows: 3 })}</div>`).join(''))}
      ${field('battlecard.proof', 'Proof', { type: 'textarea', rows: 2, hint: 'Customer quotes, switch stories, win rates.' })}
    `,
    preview: () => {
      const b = S.battlecard;
      const obj = b.objections.filter((o) => o.o);
      return `
        <div class="card-bc">
          <div class="bc-head"><span class="kicker">Battlecard</span><h2>Us vs ${esc(b.competitor) || 'competitor'}</h2><p>“${esc(b.theirPitch)}”</p></div>
          <div class="bc-grid">
            <div class="bc win"><h3>Why we win</h3>${listHtml(b.advantages)}</div>
            <div class="bc them"><h3>Where they’re strong</h3>${listHtml(b.theirStrengths)}</div>
          </div>
          <div class="bc"><h3>When they tend to win</h3>${listHtml(b.whenTheyWin)}</div>
          <div class="bc"><h3>Landmine questions</h3>${listHtml(b.landmines)}</div>
          ${obj.length ? `<div class="bc"><h3>Objection handling</h3><table class="tbl"><thead><tr><th>They say</th><th>We say</th></tr></thead><tbody>
            ${obj.map((o) => `<tr><td>${esc(o.o)}</td><td>${esc(o.r)}</td></tr>`).join('')}</tbody></table></div>` : ''}
          <div class="bc"><h3>Proof</h3>${listHtml(b.proof)}</div>
        </div>`;
    },
    md: () => P.battlecardMarkdown(S.battlecard),
  };

  // -------------------------------------------------------------------- ICP
  TOOLS.icp = {
    name: 'ICP account scorer',
    blurb: 'Weight what makes a great-fit customer, rate target accounts against it, and get a ranked list split into A, B and C tiers for ABM.',
    form: () => {
      const c = S.icp.criteria;
      const weightSel = (i) => `<select data-bind="icp.criteria.${i}.weight" data-num aria-label="Weight">${[1, 2, 3, 4, 5].map((w) => `<option ${+c[i].weight === w ? 'selected' : ''}>${w}</option>`).join('')}</select>`;
      return `
        ${group('Fit criteria', `
          <div class="crit-head"><span>Criterion</span><span>Weight</span><span></span></div>
          ${c.map((cr, i) => `<div class="crit"><input type="text" data-bind="icp.criteria.${i}.name" value="${esc(cr.name)}" aria-label="Criterion name">${weightSel(i)}
            <button type="button" class="icon" data-act="del-crit" data-i="${i}" aria-label="Remove criterion">×</button></div>`).join('')}
          <button type="button" data-act="add-crit">+ Add criterion</button>`, 'Weight 5 = must-have, 1 = nice-to-have.')}
        ${group('Accounts', `
          ${S.icp.accounts.map((a, ai) => `<div class="acct">
            <div class="acct-head"><input type="text" data-bind="icp.accounts.${ai}.name" value="${esc(a.name)}" placeholder="Account name" aria-label="Account name">
              <button type="button" class="icon" data-act="del-acct" data-i="${ai}" aria-label="Remove account">×</button></div>
            <div class="acct-grid">${c.map((cr, ci) => `<label><span>${esc(cr.name)}</span>
              <select data-bind="icp.accounts.${ai}.scores.${ci}" data-num>${P.ICP_LEVELS.map((lv, li) => `<option value="${li}" ${+(a.scores[ci] || 0) === li ? 'selected' : ''}>${lv}</option>`).join('')}</select></label>`).join('')}</div>
          </div>`).join('')}
          <button type="button" data-act="add-acct">+ Add account</button>`)}
      `;
    },
    preview: () => {
      const ranked = P.icpRank(S.icp.criteria, S.icp.accounts);
      return `
        <table class="tbl rank"><thead><tr><th>#</th><th>Account</th><th>Fit score</th><th>Tier</th></tr></thead><tbody>
          ${ranked.map((a, i) => `<tr><td>${i + 1}</td><td><strong>${esc(a.name) || 'Unnamed'}</strong></td>
            <td><div class="bar"><span class="g${a.grade}" style="width:${a.score}%"></span></div><small>${a.score}/100</small></td>
            <td><span class="grade g${a.grade}">${a.grade}</span></td></tr>`).join('') || '<tr><td colspan="4" class="empty">Add an account</td></tr>'}
        </tbody></table>
        <div class="legend">
          <p><span class="grade gA">A</span> 75+: prioritise for one-to-one or one-to-few ABM.</p>
          <p><span class="grade gB">B</span> 50–74: programmatic campaigns and nurture.</p>
          <p><span class="grade gC">C</span> under 50: deprioritise or disqualify.</p>
        </div>
        <p class="footnote">Score = Σ(weight × rating) ÷ the maximum possible, where ratings run from 0 (no fit) to 3 (strong).</p>`;
    },
    md: () => P.icpMarkdown(S.icp),
  };

  // ---------------------------------------------------------------- pricing
  function vwChart(r, cur) {
    const W = 640, H = 320, L = 44, R = 16, T = 16, B = 36;
    const x = (p) => L + ((p - r.min) / (r.max - r.min)) * (W - L - R);
    const y = (v) => T + (1 - v) * (H - T - B);
    const path = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(r.grid[i]).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const series = [
      ['tooCheap', 'Too cheap', 'var(--c1)', '6 4'],
      ['notCheap', 'Not a bargain', 'var(--c1)', ''],
      ['notExpensive', 'Not expensive', 'var(--c2)', ''],
      ['tooExpensive', 'Too expensive', 'var(--c2)', '6 4'],
    ];
    const ticks = 5;
    const xt = Array.from({ length: ticks + 1 }, (_, i) => r.min + ((r.max - r.min) * i) / ticks);
    const marker = (v, label, cls) => (v == null ? '' : `<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${H - B}" class="mk ${cls}"/><text x="${x(v) + 4}" y="${T + 12}" class="mk-t">${label}</text>`);
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Van Westendorp price sensitivity chart">
      ${r.pmc != null && r.pme != null ? `<rect x="${x(r.pmc)}" y="${T}" width="${Math.max(0, x(r.pme) - x(r.pmc))}" height="${H - T - B}" class="range"/>` : ''}
      ${[0, 0.25, 0.5, 0.75, 1].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" class="ax" text-anchor="end">${v * 100}%</text>`).join('')}
      ${xt.map((p) => `<text x="${x(p)}" y="${H - B + 16}" class="ax" text-anchor="middle">${esc(cur)}${Math.round(p)}</text>`).join('')}
      ${series.map(([k, , col, dash]) => `<path d="${path(r.curves[k])}" fill="none" stroke="${col}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`).join('')}
      ${marker(r.pmc, 'Floor', '')}${marker(r.opp, 'OPP', 'strong')}${marker(r.pme, 'Ceiling', '')}
    </svg>
    <div class="chart-legend">${series.map(([, name, col, dash]) => `<span><svg width="22" height="8"><line x1="0" x2="22" y1="4" y2="4" stroke="${col}" stroke-width="2" ${dash ? 'stroke-dasharray="4 3"' : ''}/></svg>${name}</span>`).join('')}<span><i class="sw"></i>Acceptable range</span></div>`;
  }

  TOOLS.pricing = {
    name: 'Pricing research',
    blurb: 'Van Westendorp price sensitivity: paste survey answers to the four price questions and get the acceptable price range and optimal price point.',
    form: () => `
      ${field('pricing.currency', 'Currency symbol', { cls: 'short' })}
      ${field('pricing.csv', 'Survey responses (CSV)', { type: 'textarea', rows: 14, hint: 'One respondent per row: too cheap, cheap (a bargain), expensive, too expensive. A header row is fine; rows that are out of order are skipped.' })}
      <div class="btns"><button type="button" data-act="sample-pricing">Load sample data</button><button type="button" data-act="clear-pricing" class="quiet">Clear</button></div>
      ${group('The four questions to ask', `<ol class="qs">
        <li>At what price would this be so cheap you’d doubt its quality?</li>
        <li>At what price would it be a bargain, a great buy for the money?</li>
        <li>At what price would it start to feel expensive, but you’d still consider it?</li>
        <li>At what price would it be too expensive to consider?</li></ol>`, 'Aim for 50+ responses from your target segment.')}
    `,
    preview: () => {
      const { rows, skipped } = P.parseSurveyCsv(S.pricing.csv);
      const r = P.vanWestendorp(rows);
      const c = S.pricing.currency || '';
      if (!r) return `<p class="empty big">Add at least two valid responses, or load the sample data.</p>`;
      const f = (v) => (v == null ? 'n/a' : `${esc(c)}${P.round(v, 2)}`);
      return `
        <div class="kpis">
          <div class="kpi wide"><span>Acceptable price range</span><strong>${f(r.pmc)} – ${f(r.pme)}</strong></div>
          <div class="kpi"><span>Optimal price point</span><strong>${f(r.opp)}</strong></div>
          <div class="kpi"><span>Indifference point</span><strong>${f(r.ipp)}</strong></div>
        </div>
        ${vwChart(r, c)}
        <p class="footnote">${r.n} responses used${skipped ? `, ${skipped} skipped as invalid` : ''}. The optimal price point is where equal numbers say “too cheap” and “too expensive”. The indifference point is where equal numbers find it a bargain and expensive. Treat the range as guardrails, then test packaging and willingness to pay with real offers.</p>`;
    },
    md: () => P.pricingMarkdown(S.pricing),
  };

  // ---------------------------------------------------------------- metrics
  TOOLS.metrics = {
    name: 'SaaS metrics',
    blurb: 'Unit economics for a pipeline or board conversation: CAC, LTV, LTV:CAC, payback and revenue retention, with common benchmarks.',
    form: () => `
      ${field('metrics.currency', 'Currency symbol', { cls: 'short' })}
      ${group('Acquisition (same period)', `<div class="row2">
        ${field('metrics.smSpend', 'Sales & marketing spend', { type: 'number' })}
        ${field('metrics.newCustomers', 'New customers won', { type: 'number' })}</div>`)}
      ${group('Per customer', `<div class="row3">
        ${field('metrics.arpa', 'ARPA / month', { type: 'number', hint: 'Avg revenue per account' })}
        ${field('metrics.grossMargin', 'Gross margin %', { type: 'number' })}
        ${field('metrics.churn', 'Monthly logo churn %', { type: 'number' })}</div>`)}
      ${group('Revenue retention (one cohort, one period)', `<div class="row2">
        ${field('metrics.startMrr', 'Starting MRR', { type: 'number' })}
        ${field('metrics.expansion', 'Expansion MRR', { type: 'number', hint: 'Upsells and cross-sells.' })}
        ${field('metrics.contraction', 'Contraction MRR', { type: 'number', hint: 'Downgrades.' })}
        ${field('metrics.churned', 'Churned MRR', { type: 'number' })}</div>`)}
    `,
    preview: () => {
      const m = P.saasMetrics(S.metrics);
      const c = S.metrics.currency || '';
      const fin = (v, f) => (Number.isFinite(v) ? f(v) : 'n/a');
      const cards = [
        ['CAC', fin(m.cac.value, (v) => money(v, c)), m.cac],
        ['LTV', fin(m.ltv.value, (v) => money(v, c)), m.ltv],
        ['LTV : CAC', fin(m.ltvCac.value, (v) => `${P.round(v, 1)} : 1`), m.ltvCac],
        ['CAC payback', fin(m.payback.value, (v) => `${P.round(v, 1)} mo`), m.payback],
        ['Net revenue retention', fin(m.nrr.value, (v) => `${P.round(v, 1)}%`), m.nrr],
        ['Gross revenue retention', fin(m.grr.value, (v) => `${P.round(v, 1)}%`), m.grr],
        ['Annualised logo churn', fin(m.annualChurn.value, (v) => `${P.round(v, 1)}%`), m.annualChurn],
      ];
      const label = { good: 'Healthy', ok: 'Watch', poor: 'Needs work', info: '', na: '' };
      return `<div class="metrics">${cards.map(([n, v, x]) => `
        <div class="metric ${x.status}"><div class="m-top"><span>${n}</span>${label[x.status] ? `<em>${label[x.status]}</em>` : ''}</div>
        <strong>${v}</strong><p>${esc(x.note)}</p></div>`).join('')}</div>
        <p class="footnote">Benchmarks are rules of thumb for B2B SaaS; they vary by stage, price point and motion (product-led vs sales-led).</p>`;
    },
    md: () => P.metricsMarkdown(S.metrics),
  };

  // ============================================================= rendering
  const toolId = () => {
    const h = (location.hash || '').slice(1);
    return TOOLS[h] ? h : 'positioning';
  };

  function render() {
    const id = toolId();
    const t = TOOLS[id];
    document.getElementById('nav').innerHTML = Object.entries(TOOLS)
      .map(([k, v], i) => `<a href="#${k}" class="${k === id ? 'active' : ''}"${k === id ? ' aria-current="page"' : ''}><span class="n">${i + 1}</span>${v.name}</a>`)
      .join('');
    document.getElementById('main').innerHTML = `
      <header class="tool-head">
        <div><h1>${t.name}</h1><p>${t.blurb}</p></div>
        <div class="actions">
          <button type="button" data-act="copy">Copy Markdown</button>
          <button type="button" data-act="download">Download .md</button>
          <button type="button" data-act="print">Print / PDF</button>
        </div>
      </header>
      <div class="cols">
        <section class="form" aria-label="Inputs">${t.form()}</section>
        <section class="preview" id="preview" aria-label="Output">${t.preview()}</section>
      </div>`;
    document.title = `${t.name} · PMM Toolkit`;
  }
  const refreshPreview = () => { document.getElementById('preview').innerHTML = TOOLS[toolId()].preview(); };

  // ================================================================ events
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.ai) {
      ai[el.dataset.ai] = el.value.trim();
      store.set(AI_KEY, ai);
      return;
    }
    const path = el.dataset.bind;
    if (!path) return;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if ('num' in el.dataset) v = Number(v);
    setPath(S, path, v);
    save();
    refreshPreview();
  });
  // Criterion names also label the account grid, so re-render the form once typing is finished.
  document.addEventListener('change', (e) => {
    if (/^icp\.criteria\.\d+\.name$/.test(e.target.dataset.bind || '')) render();
  });

  const actions = {
    copy() {
      const md = TOOLS[toolId()].md();
      (navigator.clipboard ? navigator.clipboard.writeText(md) : Promise.reject())
        .then(() => toast('Copied as Markdown'))
        .catch(() => { download(`${toolId()}.md`, md); toast('Clipboard blocked, so it was downloaded instead'); });
    },
    download() {
      download(`${toolId()}-${new Date().toISOString().slice(0, 10)}.md`, TOOLS[toolId()].md());
    },
    print() { window.print(); },
    'add-crit'() {
      S.icp.criteria.push({ name: 'New criterion', weight: 3 });
      S.icp.accounts.forEach((a) => a.scores.push(0));
      save(); render();
    },
    'del-crit'(el) {
      const i = +el.dataset.i;
      S.icp.criteria.splice(i, 1);
      S.icp.accounts.forEach((a) => a.scores.splice(i, 1));
      save(); render();
    },
    'add-acct'() {
      S.icp.accounts.push({ name: '', scores: S.icp.criteria.map(() => 0) });
      save(); render();
      const inputs = document.querySelectorAll('.acct-head input');
      inputs[inputs.length - 1]?.focus();
    },
    'del-acct'(el) { S.icp.accounts.splice(+el.dataset.i, 1); save(); render(); },
    'sample-pricing'() { S.pricing.csv = P.sampleSurvey(); save(); render(); },
    'clear-pricing'() { S.pricing.csv = 'too_cheap,cheap,expensive,too_expensive\n'; save(); render(); },
    'export-json'() {
      download(`pmm-toolkit-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(S, null, 2), 'application/json');
    },
    'import-json'() { document.getElementById('import-file').click(); },
    reset() {
      if (!confirm('Replace everything with the worked example? Save a JSON copy first if you want to keep your work.')) return;
      S = P.exampleState(); save(); render(); toast('Reset to the example');
    },
    'ai-draft'() { aiDraft(); },
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && actions[el.dataset.act]) actions[el.dataset.act](el);
  });

  document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then((txt) => {
      const data = JSON.parse(txt);
      if (!data || typeof data !== 'object' || !('positioning' in data || 'launch' in data)) throw new Error('not a toolkit file');
      S = merge(P.exampleState(), data);
      save(); render(); toast('Loaded');
    }).catch(() => toast('That file isn’t a PMM Toolkit JSON export'));
    e.target.value = '';
  });

  window.addEventListener('hashchange', () => { render(); document.getElementById('main').focus({ preventScroll: true }); window.scrollTo(0, 0); });

  // ============================================================ Claude draft
  async function aiDraft() {
    const status = document.getElementById('ai-status');
    const say = (m) => { if (status) status.textContent = m; };
    const brief = (S.positioning.aiBrief || '').trim();
    if (!ai.apiKey) return say('Add your Anthropic API key first.');
    if (brief.length < 20) return say('Describe the product in a sentence or two first.');
    say('Drafting…');
    const prompt = `You are an expert B2B product marketer who uses April Dunford's positioning method from "Obviously Awesome".
Draft a positioning canvas for this product.

Product name: ${S.positioning.product || '(unnamed)'}
Description: ${brief}

Return only a JSON object with these keys:
- "alternatives": 2-4 short phrases, lower case, for what customers would use if this product didn't exist (they must read naturally after "today they rely on").
- "attributes": 2-4 phrases, each starting with a present-tense verb, for capabilities the alternatives lack.
- "value": 2-3 phrases, each starting with a verb, for what those attributes let customers achieve.
- "customers": 1-2 specific descriptions of best-fit customers (size, industry, situation).
- "category": the market category that makes the value obvious.
- "trend": one sentence on a relevant market trend, or "".
Be concrete. No buzzwords, no exclamation marks.`;
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': ai.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({ model: ai.model || 'claude-sonnet-5-5', max_tokens: 1200, messages: [{ role: 'user', content: prompt }] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
      const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
      const j = P.extractJson(text);
      const asLines = (v) => (Array.isArray(v) ? v.join('\n') : String(v || ''));
      Object.assign(S.positioning, {
        alternatives: asLines(j.alternatives) || S.positioning.alternatives,
        attributes: asLines(j.attributes) || S.positioning.attributes,
        value: asLines(j.value) || S.positioning.value,
        customers: asLines(j.customers) || S.positioning.customers,
        category: asLines(j.category) || S.positioning.category,
        trend: asLines(j.trend),
      });
      save(); render();
      toast('Draft added. Edit it: it’s a starting point, not an answer.');
    } catch (err) {
      say(`Couldn’t draft: ${err.message}`);
    }
  }

  render();
})();
