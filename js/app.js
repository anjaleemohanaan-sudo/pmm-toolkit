/* PMM Toolkit: app shell. Rendering, events, save/load and the optional Claude draft. */
(function () {
  'use strict';
  const UI = window.UI;
  const { P, esc, getPath, setPath, merge } = UI;
  const TOOLS = UI.TOOLS;

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function download(name, text, type = 'text/markdown') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function copyText(text, fallbackName) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
      .then(() => toast('Copied'))
      .catch(() => { download(fallbackName, text, 'text/plain'); toast('Clipboard blocked, so it was downloaded instead'); });
  }

  // ============================================================= rendering
  const toolId = () => {
    const h = (location.hash || '').slice(1);
    return TOOLS[h] ? h : 'beachhead';
  };
  let num = 0;
  const order = {};
  UI.GROUPS.forEach(([, ids]) => ids.forEach((id) => (order[id] = ++num)));

  function render() {
    const id = toolId();
    const t = TOOLS[id];
    document.getElementById('nav').innerHTML = UI.GROUPS.map(([g, ids]) => `<div class="nav-group"><span class="nav-h">${esc(g)}</span>
      ${ids.filter((k) => TOOLS[k]).map((k) => `<a href="#${k}" class="${k === id ? 'active' : ''}"${k === id ? ' aria-current="page"' : ''}><span class="n">${order[k]}</span>${TOOLS[k].name}</a>`).join('')}</div>`).join('');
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
  // Re-render, keeping open <details> sections and scroll position.
  function rerender(openLast) {
    const open = [...document.querySelectorAll('.form details')].map((d) => d.open);
    const y = window.scrollY;
    render();
    document.querySelectorAll('.form details').forEach((d, i) => { if (open[i] !== undefined) d.open = open[i]; });
    window.scrollTo(0, y);
    if (openLast) {
      const btns = document.querySelectorAll(`.form [data-list="${openLast}"].del`);
      const card = btns.length ? btns[btns.length - 1].closest('.rowcard') : null;
      if (card) {
        const d = card.querySelector('details');
        if (d) d.open = true;
        card.scrollIntoView({ block: 'center' });
        card.querySelector('input, textarea, select')?.focus({ preventScroll: true });
      }
    }
  }

  // ================================================================ events
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.ai) { UI.ai[el.dataset.ai] = el.value.trim(); UI.saveAi(); return; }
    const path = el.dataset.bind;
    if (!path) return;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if ('num' in el.dataset) v = v === '' ? '' : Number(v);
    setPath(UI.S, path, v);
    UI.save();
    refreshPreview();
  });
  // Some inputs also label other parts of the form, so re-render once typing is finished.
  document.addEventListener('change', (e) => {
    const p = e.target.dataset.bind || '';
    if (/^brandPlan\.tasks\.\d+\.(quarter|status)$|^icp\.criteria\.\d+\.name$|^competitors\.(competitors\.\d+\.name|xLabel|yLabel)$|^positioning\.product$/.test(p)) rerender();
  });

  const listOf = (el) => getPath(UI.S, el.dataset.list);
  const actions = {
    copy() { copyText(TOOLS[toolId()].md(), `${toolId()}.md`); },
    download() { download(`${toolId()}-${UI.today()}.md`, TOOLS[toolId()].md()); },
    print() { window.print(); },
    'add-row'(el) { listOf(el).push(UI.ROW_TEMPLATES[el.dataset.tpl]()); UI.save(); rerender(el.dataset.list); },
    'del-row'(el) { listOf(el).splice(+el.dataset.i, 1); UI.save(); rerender(); },
    'add-comp'(el) {
      const ca = UI.S.competitors;
      ca.competitors.push({ name: 'New competitor', segment: '', pricing: '', positioning: '', x: 5, y: 5, ourEdge: '', theirEdge: '', counter: '' });
      ca.features.forEach((f) => (f.scores = f.scores || []).push(0));
      UI.save(); rerender(el.dataset.list);
    },
    'del-comp'(el) {
      const i = +el.dataset.i, ca = UI.S.competitors;
      ca.competitors.splice(i, 1);
      ca.features.forEach((f) => (f.scores || []).splice(i, 1));
      UI.save(); rerender();
    },
    'add-crit'() {
      UI.S.icp.criteria.push({ name: 'New criterion', weight: 3 });
      UI.S.icp.accounts.forEach((a) => a.scores.push(0));
      UI.save(); rerender();
    },
    'del-crit'(el) {
      const i = +el.dataset.i;
      UI.S.icp.criteria.splice(i, 1);
      UI.S.icp.accounts.forEach((a) => a.scores.splice(i, 1));
      UI.save(); rerender();
    },
    'add-acct'() {
      UI.S.icp.accounts.push({ name: '', scores: UI.S.icp.criteria.map(() => 0) });
      UI.save(); rerender();
      const inputs = document.querySelectorAll('.acct-head input');
      inputs[inputs.length - 1]?.focus();
    },
    'del-acct'(el) { UI.S.icp.accounts.splice(+el.dataset.i, 1); UI.save(); rerender(); },
    'sample-pricing'() { UI.S.pricing.csv = P.sampleSurvey(); UI.save(); rerender(); },
    'clear-pricing'() { UI.S.pricing.csv = 'too_cheap,cheap,expensive,too_expensive\n'; UI.save(); rerender(); },
    'pitch-fill'() {
      const has = P.PITCH_STEPS.some((s) => (UI.S.pitch[s.id] || '').trim());
      if (has && !confirm('Replace the current pitch with a fresh draft built from your Positioning canvas, Messaging house and Battlecard?')) return;
      Object.assign(UI.S.pitch, P.pitchFromState(UI.S));
      UI.save(); rerender(); toast('Drafted. Now edit the alternatives’ trade-offs and add real proof.');
    },
    'copy-email'(el) {
      const S = UI.S;
      const e = el.dataset.which === 'update' ? P.productUpdateEmail(Object.assign({ from: S.comms.from }, S.comms.update)) : P.countdownEmail(S, UI.today());
      copyText(`Subject: ${e.subject}\n\n${e.body}`, `${el.dataset.which}-email.txt`);
    },
    'export-json'() { download(`pmm-toolkit-${UI.today()}.json`, JSON.stringify(UI.S, null, 2), 'application/json'); },
    'import-json'() { document.getElementById('import-file').click(); },
    reset() {
      if (!confirm('Replace everything with the worked example? Save a JSON copy first if you want to keep your work.')) return;
      UI.S = UI.example(); UI.save(); render(); toast('Reset to the example');
    },
    'add-starter'() {
      const add = P.starterTasks(UI.S.brandPlan.tasks);
      if (!add.length) return toast('All starter tasks are already in your plan');
      UI.S.brandPlan.tasks.push(...add);
      UI.save(); rerender(); toast(`Added ${add.length} starter tasks to the Backlog`);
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
      UI.S = merge(UI.example(), data);
      UI.save(); render(); toast('Loaded');
    }).catch(() => toast('That file isn’t a PMM Toolkit JSON export'));
    e.target.value = '';
  });

  window.addEventListener('hashchange', () => { render(); document.getElementById('main').focus({ preventScroll: true }); window.scrollTo(0, 0); });

  // ============================================================ Claude draft
  async function aiDraft() {
    const ai = UI.ai, S = UI.S;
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
- "alternatives": 2-4 short phrases, lower case, for what customers would use if this product didn't exist, including doing nothing if relevant (they must read naturally after "today they rely on").
- "attributes": 2-4 phrases, each starting with a present-tense verb, for capabilities the alternatives lack.
- "value": 2-3 phrases, each starting with a verb, for what those attributes let customers achieve.
- "customers": 1-2 specific descriptions of best-fit customers (size, industry, situation).
- "category": the market category that makes the value obvious.
- "categoryStyle": one of "headtohead", "subcategory" or "newgame".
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
      const p = S.positioning;
      Object.assign(p, {
        alternatives: asLines(j.alternatives) || p.alternatives,
        attributes: asLines(j.attributes) || p.attributes,
        value: asLines(j.value) || p.value,
        customers: asLines(j.customers) || p.customers,
        category: asLines(j.category) || p.category,
        categoryStyle: P.CATEGORY_STYLES.some((c) => c.id === j.categoryStyle) ? j.categoryStyle : p.categoryStyle,
        trend: asLines(j.trend),
      });
      UI.save(); render();
      toast('Draft added. Edit it: it’s a starting point, not an answer.');
    } catch (err) {
      say(`Couldn’t draft: ${err.message}`);
    }
  }

  render();
})();
