/* Brand checklist: brand profile, colour contrast check and a sectioned checklist with owners. */
(function () {
  'use strict';
  const UI = window.UI;
  const { P, esc, field, select, group, rows, listHtml, statusClass } = UI;

  UI.ROW_TEMPLATES.color = () => ({ name: '', hex: '#', use: '' });

  const badge = (r) => {
    const g = P.contrastGrade(r);
    const cls = g === 'Fail' ? 'poor' : g === 'Large text only' ? 'ok' : g === 'n/a' ? '' : 'good';
    return `<span class="cbadge ${cls}">${Number.isFinite(r) ? `${P.round(r, 2)}:1` : '—'} · ${g}</span>`;
  };

  UI.register('brand', {
    name: 'Brand checklist',
    blurb: 'Capture the brand in one place: purpose, personality, voice, colours and fonts. Then track every piece of brand work, from foundations to measurement, with owners and progress.',
    form: () => {
      const b = UI.S.brand;
      return `
        ${group('Brand profile', `
          <div class="row2">${field('brand.name', 'Brand name')}${field('brand.tagline', 'Tagline')}</div>
          ${field('brand.purpose', 'Purpose', { type: 'textarea', rows: 2, hint: 'Why you exist, beyond making money.' })}
          ${field('brand.personality', 'Personality', { type: 'textarea', rows: 3, hint: '3–5 traits, one per line. If the brand were a person, how would people describe it?' })}
          <div class="row2">${field('brand.weAre', 'Our voice is…', { type: 'textarea', rows: 4 })}${field('brand.weAreNot', '…but never', { type: 'textarea', rows: 4 })}</div>
          <div class="row2">${field('brand.headingFont', 'Heading font')}${field('brand.bodyFont', 'Body font')}</div>`)}
        ${group('Colours', rows('brand.colors', 'color', (c, i, p) => `
          <div class="row2">${field(`${p}.name`, 'Name')}${field(`${p}.hex`, 'HEX', { placeholder: '#1F5F5B' })}</div>
          ${field(`${p}.use`, 'Used for')}`, '+ Add colour'), 'Contrast against white and black is checked automatically against WCAG: 4.5:1 for body text, 3:1 for large text.')}
        ${P.BRAND_SECTIONS.map((s, si) => {
          const sp = P.brandProgress(b).sections[si];
          return `<details class="sect" ${si === 0 ? 'open' : ''}><summary>${esc(s.name)} <span class="muted">${sp.done}/${sp.total}</span></summary>
            ${s.items.map(([id, text]) => `<div class="bitem">
              <p>${esc(text)}</p>
              <div class="bgrid">${select(`brand.items.${id}.status`, 'Status', P.BRAND_STATUS, { bare: true })}
                <input type="text" data-bind="brand.items.${id}.owner" value="${esc((b.items[id] || {}).owner)}" placeholder="Owner" aria-label="Owner">
                <input type="text" data-bind="brand.items.${id}.note" value="${esc((b.items[id] || {}).note)}" placeholder="Notes" aria-label="Notes"></div>
            </div>`).join('')}
          </details>`;
        }).join('')}
      `;
    },
    preview: () => {
      const S = UI.S, b = S.brand;
      const pr = P.brandProgress(b);
      const next = P.BRAND_ITEMS.map((i) => ({ ...i, ...(b.items[i.id] || {}) }))
        .filter((i) => i.status === 'In progress' || !i.status || i.status === 'To do')
        .sort((a, z) => (a.status === 'In progress' ? 0 : 1) - (z.status === 'In progress' ? 0 : 1)).slice(0, 8);
      const are = P.lines(b.weAre), not = P.lines(b.weAreNot);
      const ring = (pct) => `<svg viewBox="0 0 42 42" class="ring"><circle cx="21" cy="21" r="16" class="rt"/><circle cx="21" cy="21" r="16" class="rv" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="25"/><text x="21" y="24.5" text-anchor="middle">${pct}%</text></svg>`;
      return `
        <div class="bhead">
          <div><span class="kicker">Brand</span><h2>${esc(b.name)}</h2><p class="btag">${esc(b.tagline)}</p><p class="muted">${esc(b.purpose)}</p>
            <div class="traits">${P.lines(b.personality).map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div></div>
          <div class="bprog">${ring(pr.overall.pct)}<small>${pr.overall.done} of ${pr.overall.total} done</small></div>
        </div>
        <div class="bsecs">${pr.sections.map((s) => `<div class="bsec"><span>${esc(s.name)}</span><div class="bar"><span class="gA" style="width:${s.pct}%"></span></div><small>${s.done}/${s.total}</small></div>`).join('')}</div>
        <h3 class="sub">Colours and contrast</h3>
        <div class="swatches">${b.colors.map((c) => {
          const ok = P.contrastRatio(c.hex, '#ffffff') >= P.contrastRatio(c.hex, '#000000');
          return `<div class="swatch"><div class="chipc" style="background:${/^#[0-9a-f]{3,6}$/i.test(c.hex || '') ? c.hex : '#ccc'};color:${ok ? '#fff' : '#000'}">Aa</div>
            <strong>${esc(c.name)}</strong><code>${esc(c.hex)}</code><small class="muted">${esc(c.use)}</small>
            <div class="cb"><span>on white</span>${badge(P.contrastRatio(c.hex, '#ffffff'))}</div>
            <div class="cb"><span>on black</span>${badge(P.contrastRatio(c.hex, '#000000'))}</div></div>`;
        }).join('')}</div>
        <div class="two">
          <div><h3 class="sub">Voice</h3><table class="tbl"><thead><tr><th>We are</th><th>We are never</th></tr></thead><tbody>
            ${Array.from({ length: Math.max(are.length, not.length) }, (_, i) => `<tr><td>${esc(are[i] || '')}</td><td class="muted">${esc(not[i] || '')}</td></tr>`).join('')}</tbody></table>
            <p class="small">Type: ${esc(b.headingFont)} for headings, ${esc(b.bodyFont)} for body.</p></div>
          <div><h3 class="sub">Up next</h3><ul class="next">${next.map((i) => `<li><span class="light st-${statusClass(i.status || 'To do')}"></span><span>${esc(i.text)}${i.owner ? ` <small class="muted">· ${esc(i.owner)}</small>` : ''}${i.note ? `<br><small class="muted">${esc(i.note)}</small>` : ''}</span></li>`).join('') || '<li>Everything is done.</li>'}</ul></div>
        </div>
        <p class="footnote">Positioning and messaging live in their own tools; this checklist tracks that they are agreed and used consistently everywhere the brand shows up.</p>`;
    },
    md: () => P.brandMarkdown(UI.S.brand, UI.S),
  });
})();
