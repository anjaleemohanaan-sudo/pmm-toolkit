/* Plan & launch: roadmap, launch tier planner (with team readiness and promo schedule), launch comms. */
(function () {
  'use strict';
  const UI = window.UI;
  const { P, esc, field, select, check, group, rows, statusClass } = UI;

  // --------------------------------------------------------------- roadmap
  UI.register('roadmap', {
    name: 'Product roadmap',
    blurb: 'A twelve-month view of what each team is working on and when, by quarter, so marketing and sales can plan around releases.',
    form: () => {
      const months = P.MONTHS.map((m, i) => ({ value: i + 1, label: `${m} (${P.quarterOf(i + 1)})` }));
      return `
        <div class="row2">${field('roadmap.title', 'Product or company')}${field('roadmap.year', 'Year')}</div>
        ${group('Initiatives', rows('roadmap.items', 'roadmapItem', (x, i, p) => `
          <div class="row2">${field(`${p}.team`, 'Team')}${select(`${p}.status`, 'Status', P.ROADMAP_STATUS)}</div>
          ${field(`${p}.title`, 'Initiative')}
          <div class="row2">${select(`${p}.start`, 'Starts', months, { num: true })}${select(`${p}.end`, 'Ends', months, { num: true })}</div>
          ${field(`${p}.notes`, 'Notes')}`, '+ Add initiative'), 'Group initiatives by team: Product, Marketing, Sales, Customer Success…')}
      `;
    },
    preview: () => {
      const r = UI.S.roadmap;
      const teams = [...new Set(r.items.map((i) => i.team || 'Other'))];
      return `
        <div class="rm-title"><strong>${esc(r.title)}</strong> roadmap · ${esc(r.year)}</div>
        <div class="gantt">
          <div class="g-row g-q"><div class="g-team"></div>${['Q1', 'Q2', 'Q3', 'Q4'].map((q) => `<div class="g-qc">${q}</div>`).join('')}</div>
          <div class="g-row g-m"><div class="g-team"></div><div class="g-track">${P.MONTHS.map((m) => `<span>${m}</span>`).join('')}</div></div>
          ${teams.map((t) => `<div class="g-group">${t ? esc(t) : 'Other'}</div>
            ${r.items.filter((i) => (i.team || 'Other') === t).sort((a, b) => a.start - b.start).map((i) => {
              const s = +i.start || 1, e = Math.max(s, +i.end || s);
              return `<div class="g-row"><div class="g-team">${esc(i.title)}</div><div class="g-track grid12">
                <div class="g-bar st-${statusClass(i.status)}" style="grid-column:${s} / ${e + 1}" title="${esc(i.notes)}">${esc(i.status)}</div></div></div>`;
            }).join('')}`).join('')}
        </div>
        <div class="chart-legend">${P.ROADMAP_STATUS.map((s) => `<span><i class="sw st-${statusClass(s)}"></i>${s}</span>`).join('')}</div>`;
    },
    md: () => P.roadmapMarkdown(UI.S.roadmap),
  });

  // ---------------------------------------------------------------- launch
  UI.register('launch', {
    name: 'Launch planner',
    blurb: 'Tier the launch with six questions, get a dated checklist sized to match, track each team’s readiness and schedule the social and PR posts.',
    form: () => {
      const S = UI.S;
      return `
        ${field('launch.name', 'What are you launching?')}
        ${field('launch.date', 'Launch date', { type: 'date' })}
        ${group('Tiering questions', P.TIER_QUESTIONS.map((q) => check(`launch.answers.${q.id}`, `${esc(q.q)} <em>+${q.pts}</em>`)).join(''), 'Tier 1 at 8+ points, Tier 2 at 4–7, Tier 3 below 4.')}
        <details class="sect" ${S.launch.readiness.length ? '' : 'open'}><summary>Team readiness (${S.launch.readiness.length})</summary>
          ${rows('launch.readiness', 'readiness', (x, i, p) => `
            <div class="row2">${field(`${p}.team`, 'Team')}${field(`${p}.owner`, 'Owner')}</div>
            ${field(`${p}.assets`, 'What they are delivering', { type: 'textarea', rows: 2 })}
            <div class="row2">${select(`${p}.status`, 'Status', P.READINESS_STATUS)}${field(`${p}.blockers`, 'Blockers')}</div>`, '+ Add team')}
        </details>
        <details class="sect"><summary>Social and PR schedule (${S.launch.promos.length})</summary>
          ${rows('launch.promos', 'promo', (x, i, p) => `
            ${field(`${p}.channel`, 'Channel or outlet')}
            <div class="row2">${field(`${p}.date`, 'Date', { type: 'date' })}${field(`${p}.time`, 'Time', { type: 'time' })}</div>
            <div class="row2">${field(`${p}.owner`, 'Owner')}${select(`${p}.status`, 'Status', ['Not started', 'Drafting', 'Scheduled', 'Live'])}</div>
            <div class="row2">${check(`${p}.copy`, 'Copy ready')}${check(`${p}.creative`, 'Creative ready')}</div>`, '+ Add post')}
        </details>
      `;
    },
    preview: () => {
      const l = UI.S.launch;
      const r = P.launchTier(l.answers);
      const plan = P.launchPlan(r.tier, l.date);
      const done = plan.filter((t) => l.done[t.id]).length;
      let phase = '';
      const rowsHtml = plan.map((t) => {
        const head = t.phase !== phase ? `<tr class="phase"><td colspan="4">${(phase = t.phase)}</td></tr>` : '';
        return `${head}<tr class="${l.done[t.id] ? 'done' : ''}">
          <td><input type="checkbox" aria-label="Done" data-bind="launch.done.${t.id}" ${l.done[t.id] ? 'checked' : ''}></td>
          <td class="nowrap">${t.when}<br><small>${t.date}</small></td><td>${esc(t.task)}</td><td class="muted">${esc(t.owner)}</td></tr>`;
      }).join('');
      const ready = l.readiness.filter((x) => x.team);
      const promos = l.promos.filter((x) => x.channel).sort((a, b) => String(a.date + a.time).localeCompare(String(b.date + b.time)));
      const tick = (v) => (v ? '<span class="okv">✓</span>' : '<span class="muted">–</span>');
      return `
        <div class="tier tier${r.tier}">
          <div class="tier-badge">Tier ${r.tier}</div>
          <div><div class="meter"><span style="width:${(r.score / r.max) * 100}%"></span></div>
          <p><strong>${r.score}/${r.max} points.</strong> ${esc(r.info)}</p></div>
        </div>
        ${ready.length ? `<h3 class="sub">Team readiness</h3>
          <table class="tbl"><thead><tr><th>Team</th><th>Delivering</th><th>Status</th><th>Blockers</th></tr></thead><tbody>
          ${ready.map((x) => `<tr><td><strong>${esc(x.team)}</strong><br><small class="muted">${esc(x.owner)}</small></td><td>${esc(x.assets)}</td>
            <td><span class="light st-${statusClass(x.status)}">${esc(x.status)}</span></td><td>${esc(x.blockers) || '<span class="muted">None</span>'}</td></tr>`).join('')}
          </tbody></table>` : ''}
        <h3 class="sub">Checklist <small class="muted">${done} of ${plan.length} done</small></h3>
        <table class="tbl checklist"><thead><tr><th></th><th>When</th><th>Task</th><th>Owner</th></tr></thead><tbody>${rowsHtml}</tbody></table>
        ${promos.length ? `<h3 class="sub">Social and PR schedule</h3>
          <table class="tbl"><thead><tr><th>When</th><th>Channel</th><th>Owner</th><th class="c">Copy</th><th class="c">Creative</th><th>Status</th></tr></thead><tbody>
          ${promos.map((x) => `<tr><td class="nowrap">${esc(x.date)}<br><small class="muted">${esc(x.time)}</small></td><td>${esc(x.channel)}</td><td>${esc(x.owner)}</td>
            <td class="c">${tick(x.copy)}</td><td class="c">${tick(x.creative)}</td><td><span class="pill">${esc(x.status)}</span></td></tr>`).join('')}
          </tbody></table>` : ''}`;
    },
    md: () => P.launchMarkdown(UI.S.launch),
  });

  // ----------------------------------------------------------------- comms
  const email = (which, e) => `<div class="email">
      <div class="e-head"><span class="kicker">${which === 'update' ? 'Internal product update' : 'Launch countdown'}</span>
        <div class="e-subj"><span class="muted">Subject:</span> <strong>${esc(e.subject)}</strong></div>
        <button type="button" data-act="copy-email" data-which="${which}">Copy email</button></div>
      <pre class="e-body">${esc(e.body)}</pre></div>`;
  UI.register('comms', {
    name: 'Launch comms',
    blurb: 'Two internal emails, ready to send: a product update that explains what’s new and why it matters, and a launch countdown that pulls status from the Launch planner.',
    form: () => `
      ${group('Product update email', `
        <div class="row2">${field('comms.update.tag', 'Tag', { hint: 'e.g. Beta, GA, Limited' })}${field('comms.update.headline', 'Headline', { hint: 'About 12 words or fewer' })}</div>
        ${field('comms.update.summary', 'Opening line', { type: 'textarea', rows: 2 })}
        ${field('comms.update.what', 'What it is', { type: 'textarea', rows: 2, hint: 'What customers can now do that they couldn’t before.' })}
        ${field('comms.update.why', 'Why it matters', { type: 'textarea', rows: 3, hint: 'The one or two reasons, ideally with a number.' })}
        ${field('comms.update.how', 'How it works', { type: 'textarea', rows: 3, hint: 'Steps, one per line. Mention any limits.' })}
        ${field('comms.update.who', 'Who gets it', { type: 'textarea', rows: 2 })}
        ${field('comms.update.where', 'Languages and regions')}
        ${field('comms.update.contact', 'Where to send questions')}`)}
      ${group('Launch countdown email', `
        <p class="pulled">↳ Launch name, date, team status and next tasks come from the <a href="#launch">Launch planner</a>.</p>
        ${field('comms.goals', 'Launch goals', { type: 'textarea', rows: 3, hint: 'One per line.' })}
        ${field('comms.notes', 'Need-to-know updates', { type: 'textarea', rows: 2 })}
        ${field('comms.resources', 'Resources', { type: 'textarea', rows: 2, hint: 'Links to the plan, messaging and enablement.' })}`)}
      ${field('comms.from', 'Sign off as')}
    `,
    preview: () => {
      const S = UI.S;
      const up = P.productUpdateEmail(Object.assign({ from: S.comms.from }, S.comms.update));
      return email('update', up) + email('countdown', P.countdownEmail(S, UI.today()));
    },
    md: () => P.commsMarkdown(Object.assign({}, UI.S, { comms: Object.assign({}, UI.S.comms, { update: Object.assign({ from: UI.S.comms.from }, UI.S.comms.update) }) }), UI.today()),
  });
})();
