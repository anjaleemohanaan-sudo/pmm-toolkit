/* Sales: sales pitch (April Dunford), battlecard, sales plan. */
(function () {
  'use strict';
  const UI = window.UI;
  const { P, esc, field, group, listHtml, rows } = UI;

  // ----------------------------------------------------------------- pitch
  UI.register('pitch', {
    name: 'Sales pitch',
    blurb: 'Turn positioning into a sales story using April Dunford’s structure from “Sales Pitch”: a setup that earns the right to pitch, then a follow-through built on differentiated value.',
    form: () => {
      const part = (name) => P.PITCH_STEPS.map((s, i) => ({ ...s, i })).filter((s) => s.part === name)
        .map((s) => field(`pitch.${s.id}`, `${s.i + 1}. ${s.name}`, { type: 'textarea', rows: s.id === 'intro' || s.id === 'ask' ? 2 : 3, hint: s.hint })).join('');
      return `
        ${field('pitch.title', 'Pitch name')}
        <div class="btns"><button type="button" data-act="pitch-fill">↻ Redraft from Positioning, Messaging and Battlecard</button></div>
        ${group('Setup', part('Setup'), 'Lead with what buyers need to understand, not with your product.')}
        ${group('Follow-through', part('Follow-through'), 'Every feature you show should be tied to one of your value themes.')}
      `;
    },
    preview: () => {
      const p = UI.S.pitch;
      const card = (s, i) => `<div class="pcard ${s.part === 'Setup' ? 'setup' : 'follow'} ${s.id === 'value' ? 'hero' : ''}"><span class="pn">${i + 1}</span><h4>${s.name}</h4>${listHtml(p[s.id], 'Not written yet')}</div>`;
      const steps = P.PITCH_STEPS.map((s, i) => ({ s, i }));
      return `
        <div class="pitch">
          <div class="plabel">Setup <small>why change, and what good looks like</small></div>
          <div class="prow three">${steps.filter((x) => x.s.part === 'Setup').map((x) => card(x.s, x.i)).join('')}</div>
          <div class="plabel">Follow-through <small>why us</small></div>
          <div class="prow five">${steps.filter((x) => x.s.part !== 'Setup').map((x) => card(x.s, x.i)).join('')}</div>
        </div>
        <p class="footnote">Structure: April Dunford, <em>Sales Pitch</em> (2023). The setup should make your differentiated value feel like the obvious answer before you introduce the product.</p>`;
    },
    md: () => P.pitchMarkdown(UI.S.pitch),
  });

  // ------------------------------------------------------------- battlecard
  UI.register('battlecard', {
    name: 'Battlecard builder',
    blurb: 'A one-page card Sales can read in the minute before a call: why we win, where they’re strong, questions to ask and what to say back.',
    form: () => `
      ${field('battlecard.competitor', 'Competitor')}
      ${field('battlecard.theirPitch', 'Their pitch, in one line')}
      ${field('battlecard.advantages', 'Why we win', { type: 'textarea', rows: 4, hint: 'One per line. Specific and provable beats broad.' })}
      ${field('battlecard.theirStrengths', 'Where they are strong', { type: 'textarea', hint: 'Be honest; reps lose trust in cards that pretend otherwise.' })}
      ${field('battlecard.whenTheyWin', 'When they tend to win', { type: 'textarea', hint: 'Deal patterns from win/loss data. Helps reps qualify out early.' })}
      ${field('battlecard.landmines', 'Landmine questions', { type: 'textarea', hint: 'Questions that expose the gaps in their approach.' })}
      ${group('Objection handling', UI.S.battlecard.objections.map((_, i) => `<div class="pair">
        ${field(`battlecard.objections.${i}.o`, 'They say')}${field(`battlecard.objections.${i}.r`, 'We say', { type: 'textarea', rows: 3 })}</div>`).join(''))}
      ${field('battlecard.proof', 'Proof', { type: 'textarea', rows: 2, hint: 'Customer quotes, switch stories, win rates.' })}
    `,
    preview: () => {
      const b = UI.S.battlecard;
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
    md: () => P.battlecardMarkdown(UI.S.battlecard),
  });

  // ------------------------------------------------------------- sales plan
  const pulled = (tool, what) => `<p class="pulled">↳ ${what} is pulled from <a href="#${tool}">${UI.TOOLS[tool] ? UI.TOOLS[tool].name : tool}</a>. Edit it there.</p>`;
  UI.register('salesplan', {
    name: 'Sales plan',
    blurb: 'A sales plan for the period that reuses your work: segment, ICP, personas, positioning, competitors and funnel targets are pulled in from the other tools.',
    form: () => `
      <div class="row2">${field('salesPlan.period', 'Period')}${field('salesPlan.author', 'Prepared by')}</div>
      ${group('1. Mission and background', `${field('salesPlan.mission', 'Mission', { type: 'textarea', rows: 2 })}${field('salesPlan.vision', 'Vision', { type: 'textarea', rows: 2 })}${field('salesPlan.story', 'Our story', { type: 'textarea', rows: 2 })}`)}
      ${group('2. Team', `${field('salesPlan.leadership', 'Leadership')}${field('salesPlan.structure', 'Structure', { type: 'textarea', rows: 2 })}${field('salesPlan.hiring', 'Hiring plan', { type: 'textarea', rows: 2 })}`)}
      ${group('3. Target market', `${pulled('beachhead', 'The beachhead segment')}${pulled('icp', 'ICP criteria')}${pulled('messaging', 'Personas')}
        ${field('salesPlan.regions', 'Regions', { type: 'textarea', rows: 2 })}${field('salesPlan.omissions', 'Who we will not target', { type: 'textarea', rows: 2, hint: 'Knowing who to ignore matters as much as who to chase.' })}`)}
      ${group('4. Positioning', `${pulled('positioning', 'The positioning statement')}
        ${field('salesPlan.market', 'Market conditions', { type: 'textarea', rows: 2 })}${field('salesPlan.pricing', 'Pricing and discounting', { type: 'textarea', rows: 2 })}`)}
      ${group('5. Competitors', pulled('competitors', 'The competitor table'))}
      ${group('6. Marketing support', rows('salesPlan.channels', 'channel', (x, i, p) => `${field(`${p}.channel`, 'Channel')}${field(`${p}.plan`, 'How it supports Sales', { type: 'textarea', rows: 2 })}${field(`${p}.owner`, 'Contact')}`, '+ Add channel'))}
      ${group('7–8. Prospecting and tools', `${field('salesPlan.prospecting', 'Prospecting strategy', { type: 'textarea', rows: 3 })}${field('salesPlan.tools', 'Tools and resources', { type: 'textarea', rows: 2 })}`)}
      ${group('9. Action plan', rows('salesPlan.actions', 'action', (x, i, p) => `${field(`${p}.action`, 'Action')}<div class="row2">${field(`${p}.owner`, 'Owner')}${field(`${p}.due`, 'Due', { type: 'date' })}</div>`, '+ Add action'))}
      ${group('10. Goals', `${rows('salesPlan.goals', 'goal', (x, i, p) => `${field(`${p}.goal`, 'Goal')}<div class="row2">${field(`${p}.target`, 'Target')}${field(`${p}.due`, 'By when')}</div>`, '+ Add goal')}${pulled('funnel', 'The funnel check')}`)}
      ${group('11. Budget', `${field('salesPlan.currency', 'Currency', { cls: 'short' })}${rows('salesPlan.budget', 'budget', (x, i, p) => `<div class="row2">${field(`${p}.item`, 'Item')}${field(`${p}.cost`, 'Cost', { type: 'number' })}</div>`, '+ Add budget line')}`)}
    `,
    preview: () => UI.mdToHtml(P.salesPlanMarkdown(UI.S)),
    md: () => P.salesPlanMarkdown(UI.S),
  });
})();
