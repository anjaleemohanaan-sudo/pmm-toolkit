/* Strategy & positioning: SWOT, competitor analysis, positioning canvas, messaging house, product portfolio. */
(function () {
  'use strict';
  const UI = window.UI;
  const { P, esc, field, select, group, listHtml, rows } = UI;

  // -------------------------------------------------------------------- SWOT
  UI.register('swot', {
    name: 'SWOT analysis',
    blurb: 'Strengths and weaknesses are internal; opportunities and threats are external. Then turn the grid into strategy with the TOWS matrix.',
    form: () => `
      ${field('swot.subject', 'Company, product or plan')}
      ${group('The grid', `
        ${field('swot.strengths', 'Strengths', { type: 'textarea', hint: 'Internal advantages: what you do better than the alternatives.' })}
        ${field('swot.weaknesses', 'Weaknesses', { type: 'textarea', hint: 'Internal gaps: where alternatives beat you, or what holds you back.' })}
        ${field('swot.opportunities', 'Opportunities', { type: 'textarea', hint: 'External trends, gaps or changes you could use.' })}
        ${field('swot.threats', 'Threats', { type: 'textarea', hint: 'External changes or rivals that could hurt you.' })}`, 'One point per line. Specific beats generic: “No SSO blocks 200+ person deals” is more useful than “product gaps”.')}
      ${group('Turn it into strategy (TOWS)', `
        ${field('swot.so', 'SO: use strengths to seize opportunities', { type: 'textarea', rows: 2 })}
        ${field('swot.wo', 'WO: fix weaknesses to seize opportunities', { type: 'textarea', rows: 2 })}
        ${field('swot.st', 'ST: use strengths to counter threats', { type: 'textarea', rows: 2 })}
        ${field('swot.wt', 'WT: limit exposure where weak and threatened', { type: 'textarea', rows: 2 })}`)}
    `,
    preview: () => {
      const s = UI.S.swot;
      const q = (k, t, sub) => `<div class="swq swq-${k}"><h3>${t}<small>${sub}</small></h3>${listHtml(s[k])}</div>`;
      return `
        <div class="swot">
          <div class="axis-top"><span>Helpful</span><span>Harmful</span></div>
          ${q('strengths', 'Strengths', 'Internal')}${q('weaknesses', 'Weaknesses', 'Internal')}
          ${q('opportunities', 'Opportunities', 'External')}${q('threats', 'Threats', 'External')}
        </div>
        <h3 class="sub">Strategy options (TOWS)</h3>
        <table class="tbl tows"><thead><tr><th></th><th>Opportunities</th><th>Threats</th></tr></thead><tbody>
          <tr><th>Strengths</th><td><span class="kicker">SO · Attack</span>${listHtml(s.so, '—')}</td><td><span class="kicker">ST · Defend</span>${listHtml(s.st, '—')}</td></tr>
          <tr><th>Weaknesses</th><td><span class="kicker">WO · Improve</span>${listHtml(s.wo, '—')}</td><td><span class="kicker">WT · Avoid</span>${listHtml(s.wt, '—')}</td></tr>
        </tbody></table>`;
    },
    md: () => P.swotMarkdown(UI.S.swot),
  });

  // ------------------------------------------------------- competitor analysis
  function perceptualMap(ca, usName) {
    const W = 420, H = 340, L = 40, R = 20, T = 20, B = 40;
    const x = (v) => L + ((Math.min(10, Math.max(1, +v || 1)) - 1) / 9) * (W - L - R);
    const y = (v) => T + (1 - (Math.min(10, Math.max(1, +v || 1)) - 1) / 9) * (H - T - B);
    const dots = [{ name: usName, x: ca.us.x, y: ca.us.y, us: true }, ...ca.competitors.map((c) => ({ name: c.name, x: c.x, y: c.y }))];
    return `<svg viewBox="0 0 ${W} ${H}" class="pmap" role="img" aria-label="Positioning map">
      <rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" class="frame"/>
      <line x1="${(L + W - R) / 2}" x2="${(L + W - R) / 2}" y1="${T}" y2="${H - B}" class="mid"/>
      <line x1="${L}" x2="${W - R}" y1="${(T + H - B) / 2}" y2="${(T + H - B) / 2}" class="mid"/>
      <text x="${(L + W - R) / 2}" y="${H - 12}" text-anchor="middle" class="axl">${esc(ca.xLabel)} →</text>
      <text x="14" y="${(T + H - B) / 2}" text-anchor="middle" class="axl" transform="rotate(-90 14 ${(T + H - B) / 2})">${esc(ca.yLabel)} →</text>
      ${dots.map((d) => `<g class="${d.us ? 'us' : 'them'}"><circle cx="${x(d.x)}" cy="${y(d.y)}" r="${d.us ? 9 : 7}"/>${+d.x >= 7 ? `<text x="${x(d.x) - 12}" y="${y(d.y) + 4}" text-anchor="end">` : `<text x="${x(d.x) + 12}" y="${y(d.y) + 4}">`}${esc(d.name)}</text></g>`).join('')}
    </svg>`;
  }
  UI.register('competitors', {
    name: 'Competitor analysis',
    blurb: 'Compare every alternative side by side: who they serve, how they price and position, which capabilities they cover, and where they sit on a positioning map.',
    form: () => {
      const S = UI.S, ca = S.competitors;
      const ten = Array.from({ length: 10 }, (_, i) => String(i + 1));
      const lvl = P.FEATURE_LEVELS.map((l, i) => ({ value: i, label: l }));
      return `
        ${group('Positioning map axes', `<div class="row2">${field('competitors.xLabel', 'Horizontal axis')}${field('competitors.yLabel', 'Vertical axis')}</div>`, 'Pick the two things your best-fit buyers care about most.')}
        ${group(`Us: ${S.positioning.product || 'our product'}`, `
          ${field('competitors.us.segment', 'Target segment')}${field('competitors.us.pricing', 'Pricing')}${field('competitors.us.positioning', 'How we position')}
          <div class="row2">${select('competitors.us.x', ca.xLabel, ten, { num: true })}${select('competitors.us.y', ca.yLabel, ten, { num: true })}</div>`)}
        ${group('Competitors and alternatives', rows('competitors.competitors', 'comp', (c, i, p) => `
          <details ${i === 0 ? 'open' : ''}><summary>${esc(c.name) || `Competitor ${i + 1}`}</summary>
            ${field(`${p}.name`, 'Name')}${field(`${p}.segment`, 'Target segment')}${field(`${p}.pricing`, 'Pricing')}${field(`${p}.positioning`, 'How they position')}
            <div class="row2">${select(`${p}.x`, ca.xLabel, ten, { num: true })}${select(`${p}.y`, ca.yLabel, ten, { num: true })}</div>
            ${field(`${p}.ourEdge`, 'Where we are stronger', { type: 'textarea', rows: 2 })}
            ${field(`${p}.theirEdge`, 'Where they are stronger', { type: 'textarea', rows: 2 })}
            ${field(`${p}.counter`, 'Counterpoints for Sales', { type: 'textarea', rows: 2 })}
          </details>`, '+ Add competitor', { addAct: 'add-comp', delAct: 'del-comp' }), 'Include “do nothing” and spreadsheets: they are often the real competition.')}
        ${group('Capabilities', rows('competitors.features', 'feature', (f, i, p) => `
          ${field(`${p}.name`, `Capability ${i + 1}`)}
          <div class="acct-grid">
            <label><span>${esc(S.positioning.product || 'Us')}</span>${select(`${p}.us`, 'Us', lvl, { num: true, bare: true })}</label>
            ${ca.competitors.map((c, ci) => `<label><span>${esc(c.name)}</span>${select(`${p}.scores.${ci}`, c.name, lvl, { num: true, bare: true })}</label>`).join('')}
          </div>`, '+ Add capability'))}
      `;
    },
    preview: () => {
      const S = UI.S, ca = S.competitors, us = S.positioning.product || 'Us';
      const icon = (v) => `<span class="fi f${+v || 0}">${P.FEATURE_ICONS[+v || 0]}</span>`;
      return `
        <table class="tbl"><thead><tr><th>Company</th><th>Target segment</th><th>Pricing</th><th>How they position</th></tr></thead><tbody>
          <tr class="win-row"><td><strong>${esc(us)}</strong></td><td>${esc(ca.us.segment)}</td><td>${esc(ca.us.pricing)}</td><td>${esc(ca.us.positioning)}</td></tr>
          ${ca.competitors.map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.segment)}</td><td>${esc(c.pricing)}</td><td>${esc(c.positioning)}</td></tr>`).join('')}
        </tbody></table>
        <h3 class="sub">Positioning map</h3><div class="pmap-wrap">${perceptualMap(ca, us)}</div>
          <div><h3 class="sub">Capabilities</h3>
            <table class="tbl fm"><thead><tr><th></th><th class="c">${esc(us)}</th>${ca.competitors.map((c) => `<th class="c">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>
              ${ca.features.map((f) => `<tr><td>${esc(f.name)}</td><td class="c">${icon(f.us)}</td>${ca.competitors.map((_, i) => `<td class="c">${icon((f.scores || [])[i])}</td>`).join('')}</tr>`).join('')}
              <tr class="cov"><td>Coverage</td><td class="c">${P.featureCoverage(ca.features, (f) => f.us)}%</td>${ca.competitors.map((_, i) => `<td class="c">${P.featureCoverage(ca.features, (f) => (f.scores || [])[i])}%</td>`).join('')}</tr>
            </tbody></table></div>
        <h3 class="sub">Head to head</h3>
        <div class="ccards">${ca.competitors.map((c) => `<div class="ccard"><h4>${esc(c.name)}</h4>
          <div class="cc-row"><span class="kicker good-t">We are stronger</span>${listHtml(c.ourEdge, '—')}</div>
          <div class="cc-row"><span class="kicker bad-t">They are stronger</span>${listHtml(c.theirEdge, '—')}</div>
          <div class="cc-row"><span class="kicker">Counterpoints</span>${listHtml(c.counter, '—')}</div></div>`).join('')}</div>
        <p class="footnote">Coverage counts “Partial” as half. Go deeper on any one rival in the Battlecard builder.</p>`;
    },
    md: () => P.competitorMarkdown(UI.S.competitors, UI.S.positioning.product),
  });

  // ------------------------------------------------------------ positioning
  UI.register('positioning', {
    name: 'Positioning canvas',
    blurb: 'Work through the five components of positioning from April Dunford’s “Obviously Awesome”, then pick a market category strategy. The statement updates as you type.',
    form: () => {
      const ai = UI.ai;
      return `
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
      ${field('positioning.alternatives', '1. Competitive alternatives', { type: 'textarea', hint: 'What would customers use if you didn’t exist? Include “do nothing”. One per line, written to follow “today they rely on…”.' })}
      ${field('positioning.attributes', '2. Unique attributes', { type: 'textarea', rows: 4, hint: 'Capabilities the alternatives lack. Start each line with a verb, e.g. “Tracks time against budgets”.' })}
      ${field('positioning.value', '3. Value (and proof)', { type: 'textarea', hint: 'What those attributes let customers do. Group them into a few value themes. Start with a verb; the first line goes in the statement.' })}
      ${field('positioning.customers', '4. Best-fit customers', { type: 'textarea', rows: 2, hint: 'Who cares a lot about that value? Look for what your happiest customers have in common.' })}
      ${field('positioning.category', '5. Market category', { hint: 'The frame of reference that makes your value obvious.' })}
      ${select('positioning.categoryStyle', 'Category strategy', P.CATEGORY_STYLES.map((c) => ({ value: c.id, label: `${c.name}: ${c.when}` })), { hint: 'How you will win in that category.' })}
      ${field('positioning.trend', 'Relevant trend (optional)', { type: 'textarea', rows: 2, hint: 'A shift in the market that makes this matter now. Only use one that is real and relevant.' })}
    `;
    },
    preview: () => {
      const p = UI.S.positioning;
      const style = P.CATEGORY_STYLES.find((c) => c.id === p.categoryStyle);
      return `
        <div class="statement"><span class="kicker">Positioning statement</span><p>${esc(P.positioningStatement(p))}</p></div>
        <div class="canvas">
          <div class="cell"><h3>Competitive alternatives</h3>${listHtml(p.alternatives)}</div>
          <div class="cell"><h3>Unique attributes</h3>${listHtml(p.attributes)}</div>
          <div class="cell"><h3>Value</h3>${listHtml(p.value)}</div>
          <div class="cell"><h3>Best-fit customers</h3>${listHtml(p.customers)}</div>
          <div class="cell"><h3>Market category</h3>${p.category ? `<p>${esc(p.category)}</p>` : '<p class="empty">Not filled in yet</p>'}${style ? `<p class="chip">${esc(style.name)}</p><p class="small">${esc(style.fit)}</p>` : ''}</div>
          <div class="cell"><h3>Relevant trend</h3>${p.trend ? `<p>${esc(p.trend)}</p>` : '<p class="empty">Optional</p>'}</div>
        </div>
        <p class="footnote">Work the chain in order: alternatives → attributes they lack → the value those enable → who cares most → the category that makes it obvious. Positioning feeds the Sales pitch, Messaging house and Sales plan.</p>`;
    },
    md: () => P.positioningMarkdown(UI.S.positioning),
  });

  // -------------------------------------------------------------- messaging
  UI.register('messaging', {
    name: 'Messaging house',
    blurb: 'One value proposition on the roof, three pillars holding it up, and proof under every pillar. Then tailor the lead message by persona.',
    form: () => `
      ${field('messaging.valueProp', 'Value proposition (the roof)', { type: 'textarea', rows: 2, hint: 'One sentence a customer would repeat to a colleague.' })}
      ${UI.S.messaging.pillars.map((_, i) => group(`Pillar ${i + 1}`, `
        ${field(`messaging.pillars.${i}.title`, 'Headline')}
        ${field(`messaging.pillars.${i}.message`, 'Supporting message', { type: 'textarea', rows: 2 })}
        ${field(`messaging.pillars.${i}.proof`, 'Proof points', { type: 'textarea', rows: 2, hint: 'Features, data, quotes or case studies. One per line.' })}`)).join('')}
      ${group('Personas', UI.S.messaging.personas.map((_, i) => `<div class="pair">
        ${field(`messaging.personas.${i}.name`, `Persona ${i + 1}`)}
        ${field(`messaging.personas.${i}.cares`, 'Cares about')}
        ${field(`messaging.personas.${i}.angle`, 'Lead with', { type: 'textarea', rows: 2 })}</div>`).join(''))}
    `,
    preview: () => {
      const m = UI.S.messaging;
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
    md: () => P.messagingMarkdown(UI.S.messaging),
  });

  // -------------------------------------------------------------- portfolio
  function smoothPath(pts) {
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
    }
    return d;
  }
  function lifecycleChart(products) {
    const W = 660, H = 250, top = 20, base = 200, colW = W / 6;
    const heights = [0.03, 0.15, 0.55, 0.9, 0.92, 0.5];
    const pts = [[0, base], ...heights.map((h, i) => [colW * i + colW / 2, base - h * (base - top)]), [W, base - 0.3 * (base - top)]];
    const byStage = {};
    return `<svg viewBox="0 0 ${W} ${H}" class="plc" role="img" aria-label="Product life cycle">
      ${P.LIFECYCLE.map((s, i) => `<rect x="${colW * i}" y="${top - 10}" width="${colW}" height="${base - top + 10}" class="band b${i % 2}"/><text x="${colW * i + colW / 2}" y="${base + 20}" text-anchor="middle" class="sl">${s.name}</text>`).join('')}
      <line x1="0" x2="${W}" y1="${base}" y2="${base}" class="base"/>
      <path d="${smoothPath(pts)}" fill="none" stroke="var(--ink)" stroke-width="2"/>
      <text x="6" y="${top}" class="sl">Sales</text>
      ${products.map((p) => {
        const i = P.LIFECYCLE.findIndex((s) => s.id === p.stage);
        if (i < 0) return '';
        const k = (byStage[i] = (byStage[i] || 0) + 1) - 1;
        const cx = colW * i + colW / 2, cy = base - heights[i] * (base - top);
        return `<g class="pdot"><circle cx="${cx}" cy="${cy}" r="7"/><text x="${cx}" y="${cy - 14 - k * 16}" text-anchor="middle">${esc(p.name)}</text></g>`;
      }).join('')}
    </svg>`;
  }
  UI.register('portfolio', {
    name: 'Product portfolio',
    blurb: 'Classify each product by how people buy it and place it on the life cycle, so marketing effort matches where each product really is.',
    form: () => {
      const cls = P.CLASSES.map((c) => ({ value: c.id, label: c.name, group: c.group }));
      const stg = P.LIFECYCLE.map((s, i) => ({ value: s.id, label: `${i + 1}. ${s.name}` }));
      return group('Products', rows('portfolio.products', 'product', (p, i, path) => `
        <details ${i === 0 ? 'open' : ''}><summary>${esc(p.name) || `Product ${i + 1}`}</summary>
          ${field(`${path}.name`, 'Product')}
          <div class="row2">${select(`${path}.cls`, 'Classification', cls)}${select(`${path}.stage`, 'Life-cycle stage', stg)}</div>
          ${field(`${path}.buying`, 'Buying behaviour', { type: 'textarea', rows: 2, hint: 'Who decides, how long it takes, what triggers it.' })}
          ${field(`${path}.competing`, 'Competing options')}
          ${field(`${path}.price`, 'Price position')}
          ${field(`${path}.next`, 'Next move', { type: 'textarea', rows: 2 })}
        </details>`, '+ Add product'));
    },
    preview: () => {
      const prods = UI.S.portfolio.products;
      return `
        ${lifecycleChart(prods)}
        <table class="tbl"><thead><tr><th>Product</th><th>Class</th><th>Stage</th><th>Marketing focus</th><th>Next move</th></tr></thead><tbody>
          ${prods.map((p) => { const c = P.CLASSES.find((x) => x.id === p.cls), s = P.LIFECYCLE.find((x) => x.id === p.stage);
            return `<tr><td><strong>${esc(p.name)}</strong><br><small class="muted">${esc(p.price)}</small></td>
              <td>${c ? `<span class="chip">${esc(c.group)}: ${esc(c.name)}</span><br><small class="muted">${esc(c.focus)}</small>` : ''}</td>
              <td>${s ? `<span class="chip st">${esc(s.name)}</span>` : ''}</td><td>${s ? esc(s.focus) : ''}</td><td>${esc(p.next)}</td></tr>`; }).join('')}
        </tbody></table>
        <h3 class="sub">Stage guide</h3>
        <div class="stage-guide">${P.LIFECYCLE.map((s, i) => `<div><strong>${i + 1}. ${s.name}</strong><p>${esc(s.what)}</p><p class="muted">Focus: ${esc(s.focus)}</p></div>`).join('')}</div>`;
    },
    md: () => P.portfolioMarkdown(UI.S.portfolio),
  });
})();
