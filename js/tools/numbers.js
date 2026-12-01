/* Pricing & metrics: Van Westendorp pricing research, SaaS unit economics. */
(function () {
  'use strict';
  const UI = window.UI;
  const { P, esc, field, group, money } = UI;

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
    const xt = Array.from({ length: 6 }, (_, i) => r.min + ((r.max - r.min) * i) / 5);
    const marker = (v, label, cls) => (v == null ? '' : `<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${H - B}" class="mk ${cls}"/><text x="${x(v) + 4}" y="${T + 12}" class="mk-t">${label}</text>`);
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Van Westendorp price sensitivity chart">
      ${r.pmc != null && r.pme != null ? `<rect x="${x(r.pmc)}" y="${T}" width="${Math.max(0, x(r.pme) - x(r.pmc))}" height="${H - T - B}" class="range"/>` : ''}
      ${[0, 0.25, 0.5, 0.75, 1].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" class="ax" text-anchor="end">${v * 100}%</text>`).join('')}
      ${xt.map((p) => `<text x="${x(p)}" y="${H - B + 16}" class="ax" text-anchor="middle">${esc(cur)}${Math.round(p)}</text>`).join('')}
      ${series.map(([k, , col, dash]) => `<path d="${path(r.curves[k])}" fill="none" stroke="${col}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`).join('')}
      ${marker(r.pmc, 'Floor', '')}${marker(r.opp, 'OPP', 'strong')}${marker(r.pme, 'Ceiling', '')}
    </svg>
    <div class="chart-legend">${series.map(([, name, col, dash]) => `<span><svg width="22" height="8"><line x1="0" x2="22" y1="4" y2="4" stroke="${col}" stroke-width="2" ${dash ? 'stroke-dasharray="4 3"' : ''}/></svg>${name}</span>`).join('')}<span><i class="sw range-sw"></i>Acceptable range</span></div>`;
  }

  UI.register('pricing', {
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
      const { rows, skipped } = P.parseSurveyCsv(UI.S.pricing.csv);
      const r = P.vanWestendorp(rows);
      const c = UI.S.pricing.currency || '';
      if (!r) return '<p class="empty big">Add at least two valid responses, or load the sample data.</p>';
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
    md: () => P.pricingMarkdown(UI.S.pricing),
  });

  UI.register('metrics', {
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
      const m = P.saasMetrics(UI.S.metrics);
      const c = UI.S.metrics.currency || '';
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
      return `<div class="metrics">${cards.map(([nm, v, x]) => `
        <div class="metric ${x.status}"><div class="m-top"><span>${nm}</span>${label[x.status] ? `<em>${label[x.status]}</em>` : ''}</div>
        <strong>${v}</strong><p>${esc(x.note)}</p></div>`).join('')}</div>
        <p class="footnote">Benchmarks are rules of thumb for B2B SaaS; they vary by stage, price point and motion (product-led vs sales-led).</p>`;
    },
    md: () => P.metricsMarkdown(UI.S.metrics),
  });
})();
