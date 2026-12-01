/* Brand marketing plan: quarterly plan board across seven areas, brand-health scorecard, coverage check. */
(function () {
  'use strict';
  const UI = window.UI;
  const { P, esc, field, select, group, rows, statusClass } = UI;

  UI.ROW_TEMPLATES.planTask = () => ({ area: 'campaigns', task: '', owner: '', quarter: 'Backlog', status: 'Not started', priority: 'Medium' });
  UI.ROW_TEMPLATES.metric = () => ({ name: '', unit: '', baseline: '', target: '', q1: '', q2: '', q3: '', q4: '' });

  const areaName = (id) => (P.BRAND_AREAS.find((a) => a.id === id) || {}).name || id;
  const areaIdx = (id) => Math.max(0, P.BRAND_AREAS.findIndex((a) => a.id === id));

  function spark(m) {
    const vals = [m.baseline, m.q1, m.q2, m.q3, m.q4].map((v) => (v === '' || v == null ? NaN : P.num(v)));
    const tgt = P.num(m.target);
    const all = vals.concat([tgt]).filter(Number.isFinite);
    if (all.length < 2) return '';
    const min = Math.min(...all), max = Math.max(...all), W = 110, H = 30;
    const x = (i) => 4 + (i * (W - 8)) / 4;
    const y = (v) => (max === min ? H / 2 : H - 4 - ((v - min) / (max - min)) * (H - 8));
    const pts = vals.map((v, i) => (Number.isFinite(v) ? [x(i), y(v)] : null)).filter(Boolean);
    return `<svg viewBox="0 0 ${W} ${H}" class="spark" aria-hidden="true">
      ${Number.isFinite(tgt) && Number.isFinite(P.num(m.baseline)) ? `<line x1="${x(0)}" y1="${y(P.num(m.baseline))}" x2="${x(4)}" y2="${y(tgt)}" class="path"/>` : ''}
      <polyline points="${pts.map((p) => p.join(',')).join(' ')}" class="act"/>
      ${pts.length ? `<circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="2.8" class="act-d"/>` : ''}
    </svg>`;
  }

  UI.register('brandplan', {
    name: 'Brand marketing plan',
    blurb: 'Plan a year of brand work across the seven areas a brand marketer owns, and track brand health against targets every quarter.',
    form: () => {
      const areas = P.BRAND_AREAS.map((a) => ({ value: a.id, label: a.name }));
      return `
        <div class="row2">${field('brandPlan.year', 'Year')}${field('brandPlan.owner', 'Owner')}</div>
        ${group('Brand-health scorecard', rows('brandPlan.metrics', 'metric', (m, i, p) => `
          <details ${i === 0 ? 'open' : ''}><summary>${esc(m.name) || `Metric ${i + 1}`}</summary>
            <div class="row2">${field(`${p}.name`, 'Metric')}${field(`${p}.unit`, 'Unit')}</div>
            <div class="row2">${field(`${p}.baseline`, 'Baseline (start of year)', { type: 'number' })}${field(`${p}.target`, 'Target (end of year)', { type: 'number' })}</div>
            <div class="q4grid">${['q1', 'q2', 'q3', 'q4'].map((q) => field(`${p}.${q}`, q.toUpperCase(), { type: 'number' })).join('')}</div>
          </details>`, '+ Add metric'), 'Enter each quarter’s actual as it comes in. Lower-is-better metrics work too: just set a target below the baseline.')}
        ${group('Plan', `
          <div class="btns"><button type="button" data-act="add-starter">+ Add starter tasks for all seven areas</button></div>
          ${rows('brandPlan.tasks', 'planTask', (t, i, p) => `
            <details><summary><span class="tsum">${esc(t.task) || `Task ${i + 1}`}</span><small class="muted">${esc(t.quarter)} · ${esc(t.status)}</small></summary>
              ${field(`${p}.task`, 'Task')}
              ${select(`${p}.area`, 'Area', areas)}
              <div class="row2">${select(`${p}.quarter`, 'When', P.PLAN_QUARTERS)}${field(`${p}.owner`, 'Owner')}</div>
              <div class="row2">${select(`${p}.status`, 'Status', P.PLAN_STATUS)}${select(`${p}.priority`, 'Priority', P.PLAN_PRIORITY)}</div>
            </details>`, '+ Add task')}`,
          'Starter tasks land in the Backlog; move them into a quarter when you commit to them.')}
      `;
    },
    preview: () => {
      const bp = UI.S.brandPlan;
      const sum = P.brandPlanSummary(bp);
      const gaps = sum.filter((a) => a.planned === 0);
      const fmt = (v) => (v === '' || v == null ? '<span class="muted">—</span>' : esc(v));
      return `
        <h3 class="sub first">Brand-health scorecard</h3>
        <table class="tbl score"><thead><tr><th>Metric</th><th class="c">Base</th><th class="c">Q1</th><th class="c">Q2</th><th class="c">Q3</th><th class="c">Q4</th><th class="c">Target</th><th>Trend</th><th>Status</th></tr></thead><tbody>
          ${bp.metrics.map((m) => {
            const s = P.metricStatus(m);
            const cls = { 'On track': 'good', Behind: 'ok', 'Off track': 'poor' }[s.status] || '';
            return `<tr><td><strong>${esc(m.name)}</strong>${m.unit ? `<br><small class="muted">${esc(m.unit)}</small>` : ''}</td>
              <td class="c muted">${fmt(m.baseline)}</td>${['q1', 'q2', 'q3', 'q4'].map((q) => `<td class="c">${fmt(m[q])}</td>`).join('')}
              <td class="c"><strong>${fmt(m.target)}</strong></td><td>${spark(m)}</td>
              <td><span class="cbadge ${cls}">${s.status}</span>${Number.isFinite(s.progress) ? `<br><small class="muted">${Math.round(s.progress * 100)}% to target</small>` : ''}</td></tr>`;
          }).join('')}
        </tbody></table>
        <p class="small">Status compares the latest quarter with a straight line from baseline to target: on track = at or ahead of the line, behind = at least halfway there, off track = less.</p>
        <h3 class="sub">Plan</h3>
        <div class="board">${P.PLAN_QUARTERS.slice(1).concat('Backlog').map((q) => {
          const t = bp.tasks.filter((x) => (x.quarter || 'Backlog') === q);
          return `<div class="bcol ${q === 'Backlog' ? 'backlog' : ''}"><div class="bcol-h">${q}<span>${t.length}</span></div>
            ${t.map((x) => `<div class="tcard a${areaIdx(x.area)}"><span class="tarea">${esc(areaName(x.area))}</span>
              <p>${esc(x.task)}</p><div class="tmeta"><span class="light st-${statusClass(x.status)}">${esc(x.status)}</span>
              ${x.priority === 'High' ? '<span class="hi">High</span>' : ''}${x.owner ? `<small class="muted">${esc(x.owner)}</small>` : ''}</div></div>`).join('') || '<p class="empty">Nothing yet</p>'}</div>`;
        }).join('')}</div>
        <h3 class="sub">Coverage by area</h3>
        <div class="cover">${sum.map((a) => `<div class="crow ${a.planned ? '' : 'gap'}"><span class="adot a${areaIdx(a.id)}"></span><span>${esc(a.name)}</span>
          <div class="bar"><span class="gA" style="width:${a.total ? (a.done / a.total) * 100 : 0}%"></span></div><small>${a.done}/${a.total} done · ${a.planned} scheduled</small></div>`).join('')}</div>
        ${gaps.length ? `<p class="callout">No work scheduled for <strong>${gaps.map((a) => esc(a.name)).join(', ')}</strong>. Leaving an area empty for a whole year is usually a decision worth making on purpose.</p>` : ''}`;
    },
    md: () => P.brandPlanMarkdown(UI.S.brandPlan),
  });
})();
