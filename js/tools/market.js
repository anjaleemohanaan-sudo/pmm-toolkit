/* Market & customers: beachhead segment, ICP scorer, customer journey, funnel builder. */
(function () {
  'use strict';
  const { P, esc, field, select, group, listHtml, rows, n, money, statusClass } = window.UI;
  const UI = window.UI;

  // ---------------------------------------------------------------- beachhead
  UI.register('beachhead', {
    name: 'Beachhead segment',
    blurb: 'Pick the one narrow segment to win first, then describe your Early Customer Profile and check desirability, feasibility and viability. Method: Maja Voje, “Go-To-Market Strategist”.',
    form: () => {
      const C = P.BEACHHEAD_CRITERIA;
      const scale = [1, 2, 3, 4, 5].map(String);
      return `
        ${group('1. How much each criterion matters', C.map((c) => `<div class="crit2">${select(`beachhead.weights.${c.id}`, c.name, scale, { num: true, hint: c.hint })}</div>`).join(''), 'Weight 5 = decisive, 1 = minor.')}
        ${group('2. Candidate segments', rows('beachhead.segments', 'segment', (s, i, p) => `
          ${field(`${p}.name`, `Segment ${i + 1}`, { placeholder: 'Who, how big, what situation' })}
          <div class="acct-grid">${C.map((c) => `<label><span>${esc(c.name)}</span>${select(`${p}.ratings.${c.id}`, c.name, scale, { num: true, bare: true })}</label>`).join('')}</div>`, '+ Add segment'),
          'Rate each segment 1–5 on every criterion. Be specific: “agencies” is a market; “20–80 person agencies on fixed fees” is a segment.')}
        ${group('3. Early Customer Profile', `
          ${field('beachhead.ecp.who', 'Who exactly', { type: 'textarea', rows: 2, hint: 'Role, company type and size, location. Narrow enough to list 100 of them.' })}
          ${field('beachhead.ecp.trigger', 'Trigger to buy now', { type: 'textarea', rows: 2, hint: 'The event that makes this urgent this quarter, not “someday”.' })}
          ${field('beachhead.ecp.pain', 'The pain, in their words', { type: 'textarea', rows: 2 })}
          ${field('beachhead.ecp.today', 'What they use today', { type: 'textarea', rows: 2 })}
          ${field('beachhead.ecp.where', 'Where to find them', { type: 'textarea', rows: 3, hint: 'Ask customers where they go for ideas: communities, events, people they trust. One per line.' })}
          ${field('beachhead.ecp.evidence', 'Evidence so far', { type: 'textarea', rows: 2, hint: 'Interviews, pilots, pre-orders, references.' })}`,
          'Before you can win your ideal customers, win early ones who need you most and are easiest to reach.')}
        ${group('4. Validate before scaling', P.VALIDATION.map((v) => `<div class="pair">
          <p class="vq"><strong>${v.name}:</strong> ${esc(v.q)}</p>
          <div class="row2">${select(`beachhead.validation.${v.id}.status`, 'Status', P.VALIDATION_STATUS)}${field(`beachhead.validation.${v.id}.evidence`, 'Evidence')}</div></div>`).join(''))}
      `;
    },
    preview: () => {
      const S = UI.S;
      const ranked = P.beachheadRank(S.beachhead);
      const top = ranked[0];
      const e = S.beachhead.ecp;
      return `
        ${top ? `<div class="statement"><span class="kicker">Recommended beachhead · ${top.score}/100</span><p>${esc(top.name)}</p></div>` : ''}
        <table class="tbl rank"><thead><tr><th>#</th><th>Segment</th>${P.BEACHHEAD_CRITERIA.map((c) => `<th class="c" title="${esc(c.hint)}">${esc(c.name)}</th>`).join('')}<th>Score</th></tr></thead><tbody>
          ${ranked.map((s, i) => `<tr class="${i === 0 ? 'win-row' : ''}"><td>${i + 1}</td><td><strong>${esc(s.name) || 'Unnamed'}</strong></td>
            ${P.BEACHHEAD_CRITERIA.map((c) => `<td class="c"><span class="dot d${s.ratings[c.id]}">${s.ratings[c.id]}</span></td>`).join('')}
            <td><div class="bar sm"><span class="gA" style="width:${s.score}%"></span></div><small>${s.score}</small></td></tr>`).join('')}
        </tbody></table>
        <h3 class="sub">Early Customer Profile</h3>
        <div class="canvas c2">
          <div class="cell"><h3>Who exactly</h3><p>${esc(e.who)}</p></div>
          <div class="cell"><h3>Trigger to buy now</h3><p>${esc(e.trigger)}</p></div>
          <div class="cell"><h3>The pain</h3><p>${esc(e.pain)}</p></div>
          <div class="cell"><h3>What they use today</h3><p>${esc(e.today)}</p></div>
          <div class="cell"><h3>Where to find them</h3>${listHtml(e.where)}</div>
          <div class="cell"><h3>Evidence so far</h3>${listHtml(e.evidence)}</div>
        </div>
        <h3 class="sub">Validation</h3>
        <div class="vgrid">${P.VALIDATION.map((v) => { const x = S.beachhead.validation[v.id] || {}; return `<div class="vcard st-${statusClass(x.status)}"><span class="pill">${esc(x.status || 'Untested')}</span><h4>${v.name}</h4><p>${esc(v.q)}</p><small>${esc(x.evidence)}</small></div>`; }).join('')}</div>
        <p class="footnote">Framework: beachhead segment and Early Customer Profile from Maja Voje’s <em>Go-To-Market Strategist</em>. Once you have proof in the beachhead, turn the ECP into your ICP and score real accounts in the ICP scorer.</p>`;
    },
    md: () => P.beachheadMarkdown(UI.S.beachhead),
  });

  // --------------------------------------------------------------------- ICP
  UI.register('icp', {
    name: 'ICP account scorer',
    blurb: 'Weight what makes a great-fit customer, rate target accounts against it, and get a ranked list split into A, B and C tiers for ABM.',
    form: () => {
      const S = UI.S;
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
      const ranked = P.icpRank(UI.S.icp.criteria, UI.S.icp.accounts);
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
    md: () => P.icpMarkdown(UI.S.icp),
  });

  // ---------------------------------------------------------------- journey
  function emotionCurve(stages) {
    const colW = 170, W = colW * stages.length, H = 110, T = 16, B = 16;
    const y = (e) => T + ((5 - Math.min(5, Math.max(1, +e || 3))) / 4) * (H - T - B);
    const pts = stages.map((s, i) => [colW * i + colW / 2, y(s.emotion)]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="emo" role="img" aria-label="Emotion curve">
      <line x1="0" x2="${W}" y1="${y(3)}" y2="${y(3)}" class="mid"/>
      <path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" class="e${stages[i].emotion}"/><text x="${p[0] + 11}" y="${p[1] + 4}" class="et">${esc(P.EMOTIONS[+stages[i].emotion] || '')}</text>`).join('')}
    </svg>`;
  }
  UI.register('journey', {
    name: 'Customer journey map',
    blurb: 'Map what one persona does, thinks and feels at each stage, where it hurts, and who owns fixing it.',
    form: () => `
      ${field('journey.persona', 'Persona')}
      ${field('journey.scenario', 'Scenario', { type: 'textarea', rows: 2, hint: 'What they are trying to get done.' })}
      ${group('Stages', rows('journey.stages', 'journeyStage', (s, i, p) => `
        <details ${i === 0 ? 'open' : ''}><summary>${esc(s.name) || `Stage ${i + 1}`}</summary>
          <div class="row2">${field(`${p}.name`, 'Stage name')}${select(`${p}.emotion`, 'How they feel', [1, 2, 3, 4, 5].map((v) => ({ value: v, label: `${v} · ${P.EMOTIONS[v]}` })), { num: true })}</div>
          ${P.JOURNEY_ROWS.map(([k, label]) => field(`${p}.${k}`, label, { type: k === 'owner' ? 'text' : 'textarea', rows: 2 })).join('')}
        </details>`, '+ Add stage'), 'Expand a stage to edit it. One item per line.')}
    `,
    preview: () => {
      const j = UI.S.journey, st = j.stages;
      if (!st.length) return '<p class="empty big">Add a stage to start the map.</p>';
      return `
        <div class="jhead"><span class="kicker">Persona</span><strong>${esc(j.persona)}</strong><p>${esc(j.scenario)}</p></div>
        <div class="jscroll"><table class="journey" style="min-width:${150 + st.length * 170}px">
          <thead><tr><th></th>${st.map((s, i) => `<th><span class="jn">${i + 1}</span>${esc(s.name)}</th>`).join('')}</tr></thead>
          <tbody>
            <tr class="emo-row"><th>Emotion</th><td colspan="${st.length}">${emotionCurve(st)}</td></tr>
            ${P.JOURNEY_ROWS.map(([k, label]) => `<tr class="jr-${k}"><th>${label}</th>${st.map((s) => `<td>${k === 'owner' ? `<span class="pill">${esc(s[k])}</span>` : listHtml(s[k], '—')}</td>`).join('')}</tr>`).join('')}
          </tbody></table></div>`;
    },
    md: () => P.journeyMarkdown(UI.S.journey),
  });

  // ----------------------------------------------------------------- funnel
  UI.register('funnel', {
    name: 'Funnel builder',
    blurb: 'Work backwards from a revenue target to the volume you need at every stage, then compare it with your real numbers to find the leak.',
    form: () => `
      <div class="row2">${field('funnel.period', 'Period')}${field('funnel.currency', 'Currency', { cls: 'short' })}</div>
      <div class="row2">${field('funnel.target', 'New revenue target', { type: 'number' })}${field('funnel.acv', 'Average deal size', { type: 'number', hint: 'First-year value per customer' })}</div>
      ${group('Stages, top to bottom', rows('funnel.stages', 'funnelStage', (s, i, p) => `
        ${field(`${p}.name`, `Stage ${i + 1}`)}
        <div class="row2">${i === 0 ? '<p class="hint toprow">Top of funnel</p>' : field(`${p}.rate`, 'Planned %', { type: 'number', hint: 'From stage above' })}
        ${field(`${p}.actual`, 'Actual (optional)', { type: 'number' })}</div>`, '+ Add stage'), 'Conversion rates are from the stage directly above. Add actuals to see where the funnel leaks.')}
    `,
    preview: () => {
      const f = UI.S.funnel, r = P.funnelPlan(f), c = f.currency || '';
      const N = f.stages.length;
      const target = P.num(f.target);
      const pct = (v) => (Number.isFinite(v) ? `${P.round(v * 100, 1)}%` : '—');
      return `
        <div class="kpis k4">
          <div class="kpi wide"><span>Customers needed</span><strong>${n(r.customersNeeded)}</strong></div>
          <div class="kpi"><span>${esc(f.stages[0]?.name || 'Top of funnel')} needed</span><strong>${n(r.required[0])}</strong></div>
          <div class="kpi"><span>Top-to-bottom conversion</span><strong>${P.round(r.overall * 100, 2)}%</strong></div>
          <div class="kpi ${Number.isFinite(r.projectedRevenue) ? (r.projectedRevenue >= target ? 'ok-k' : 'bad-k') : ''}"><span>Projected revenue from actual volume</span><strong>${money(r.projectedRevenue, c)}</strong></div>
        </div>
        <div class="funnel">${f.stages.map((s, i) => {
          const w = 100 - (i * 60) / Math.max(1, N - 1);
          const short = Number.isFinite(r.actual[i]) && Number.isFinite(r.required[i]) && r.actual[i] < r.required[i];
          const isLeak = r.leak && r.leak.index === i;
          return `${i ? `<div class="fconv ${isLeak ? 'leak' : ''}">↓ plan ${esc(s.rate)}%${Number.isFinite(r.actualRates[i]) ? ` · actual ${pct(r.actualRates[i])}` : ''}${isLeak ? ' · biggest leak' : ''}</div>` : ''}
            <div class="fbar" style="width:${w}%"><span class="fname">${esc(s.name)}</span>
              <span class="fnums"><b>${n(r.required[i])}</b> needed${Number.isFinite(r.actual[i]) ? ` · <b class="${short ? 'short' : 'okv'}">${n(r.actual[i])}</b> actual` : ''}</span></div>`;
        }).join('')}</div>
        ${r.leak ? `<p class="callout">Biggest leak: <strong>${esc(f.stages[r.leak.index - 1].name)} → ${esc(f.stages[r.leak.index].name)}</strong> converts at ${P.round(r.leak.actual, 1)}% against a plan of ${P.round(r.leak.planned, 1)}%. Fixing this step does more than adding volume at the top.</p>` : ''}
        <p class="footnote">Needed volumes are rounded up at each stage. Real funnels lag: deals from this period’s leads may close next period, so compare like with like.</p>`;
    },
    md: () => P.funnelMarkdown(UI.S.funnel),
  });
})();
