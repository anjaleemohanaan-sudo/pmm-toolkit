/* PMM Toolkit: shared UI state and form helpers. Tools register themselves in js/tools/*.js. */
(function () {
  'use strict';
  const P = window.PMM;
  const STATE_KEY = 'pmm-toolkit-v1';
  const AI_KEY = 'pmm-toolkit-ai';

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
  const today = () => new Date().toISOString().slice(0, 10);
  const example = () => Object.assign(P.exampleState(), P.exampleExtra());

  const UI = {
    P, esc, getPath, setPath, merge, store, today, example,
    S: merge(example(), store.get(STATE_KEY) || {}),
    ai: merge({ apiKey: '', model: 'claude-sonnet-5-5' }, store.get(AI_KEY) || {}),
    save() { store.set(STATE_KEY, UI.S); },
    saveAi() { store.set(AI_KEY, UI.ai); },
    TOOLS: {},
    GROUPS: [
      ['Market & customers', ['beachhead', 'icp', 'journey', 'funnel']],
      ['Strategy & positioning', ['swot', 'competitors', 'positioning', 'messaging', 'portfolio']],
      ['Brand', ['brandplan', 'brand']],
      ['Sales', ['pitch', 'battlecard', 'salesplan']],
      ['Plan & launch', ['roadmap', 'launch', 'comms']],
      ['Pricing & metrics', ['pricing', 'metrics']],
    ],
    // Default rows for the generic "+ Add" buttons (data-tpl).
    ROW_TEMPLATES: {
      readiness: () => ({ team: '', owner: '', assets: '', status: 'Not started', blockers: '' }),
      promo: () => ({ date: UI.S.launch.date || '', time: '09:00', channel: '', owner: '', copy: false, creative: false, status: 'Not started' }),
      product: () => ({ name: '', cls: 'platform', stage: 'development', buying: '', competing: '', price: '', next: '' }),
      roadmapItem: () => ({ team: '', title: '', start: 1, end: 2, status: 'Planned', notes: '' }),
      funnelStage: () => ({ name: 'New stage', rate: 50, actual: '' }),
      segment: () => ({ name: '', ratings: Object.fromEntries(P.BEACHHEAD_CRITERIA.map((c) => [c.id, 3])) }),
      channel: () => ({ channel: '', plan: '', owner: '' }),
      action: () => ({ action: '', owner: '', due: '' }),
      goal: () => ({ goal: '', target: '', due: '' }),
      budget: () => ({ item: '', cost: 0 }),
      feature: () => ({ name: '', us: 0, scores: UI.S.competitors.competitors.map(() => 0) }),
      journeyStage: () => ({ name: 'New stage', emotion: 3, goal: '', actions: '', touchpoints: '', thoughts: '', pains: '', opportunities: '', owner: '' }),
    },
  };

  // ------------------------------------------------------------ form helpers
  UI.field = function (path, label, opts = {}) {
    const { type = 'text', hint = '', rows = 3, placeholder = '', cls = '' } = opts;
    const v = getPath(UI.S, path) ?? '';
    const ctl = type === 'textarea'
      ? `<textarea data-bind="${path}" rows="${rows}" placeholder="${esc(placeholder)}">${esc(v)}</textarea>`
      : `<input type="${type}" data-bind="${path}" value="${esc(v)}" placeholder="${esc(placeholder)}"${type === 'number' ? ' step="any" data-num' : ''}>`;
    return `<label class="field ${cls}"><span class="lbl">${esc(label)}</span>${hint ? `<span class="hint">${esc(hint)}</span>` : ''}${ctl}</label>`;
  };
  // options: array of strings, or of {value, label, group}
  UI.select = function (path, label, options, opts = {}) {
    const v = String(getPath(UI.S, path) ?? '');
    const norm = options.map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
    const groups = [...new Set(norm.map((o) => o.group || ''))];
    const opt = (o) => `<option value="${esc(o.value)}" ${String(o.value) === v ? 'selected' : ''}>${esc(o.label)}</option>`;
    const inner = groups.length > 1
      ? groups.map((g) => `<optgroup label="${esc(g)}">${norm.filter((o) => (o.group || '') === g).map(opt).join('')}</optgroup>`).join('')
      : norm.map(opt).join('');
    const sel = `<select data-bind="${path}"${opts.num ? ' data-num' : ''} aria-label="${esc(label)}">${inner}</select>`;
    return label && !opts.bare ? `<label class="field ${opts.cls || ''}"><span class="lbl">${esc(label)}</span>${opts.hint ? `<span class="hint">${esc(opts.hint)}</span>` : ''}${sel}</label>` : sel;
  };
  UI.check = (path, label) => `<label class="check"><input type="checkbox" data-bind="${path}" ${getPath(UI.S, path) ? 'checked' : ''}><span>${label}</span></label>`;
  UI.group = (title, body, note = '') => `<fieldset><legend>${esc(title)}</legend>${note ? `<p class="hint">${esc(note)}</p>` : ''}${body}</fieldset>`;
  UI.listHtml = (text, empty = 'Not filled in yet') => {
    const ls = P.lines(text);
    return ls.length ? `<ul>${ls.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : `<p class="empty">${empty}</p>`;
  };
  UI.money = (v, c = '') => (Number.isFinite(v) ? c + Math.round(v).toLocaleString('en-IE') : '—');
  UI.n = (v) => (Number.isFinite(v) ? Math.round(v).toLocaleString('en-IE') : '—');
  // A repeatable block of rows with remove buttons and an add button.
  UI.rows = function (listPath, tpl, render, addLabel = '+ Add row', opts = {}) {
    const list = getPath(UI.S, listPath) || [];
    const delAct = opts.delAct || 'del-row';
    const addAct = opts.addAct || 'add-row';
    return `${list.map((item, i) => `<div class="rowcard">
        <button type="button" class="icon del" data-act="${delAct}" data-list="${listPath}" data-i="${i}" aria-label="Remove">×</button>
        ${render(item, i, `${listPath}.${i}`)}</div>`).join('')}
      <button type="button" data-act="${addAct}" data-list="${listPath}" data-tpl="${tpl}">${addLabel}</button>`;
  };
  // Minimal Markdown → HTML for document previews (headings, tables, lists, quotes, bold, italics).
  UI.mdToHtml = function (md) {
    const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])_(.+?)_(?=$|[^\w])/g, '$1<em>$2</em>').replace(/&lt;br&gt;/g, '<br>');
    const out = [];
    const ls = String(md).split('\n');
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i];
      if (/^#{1,4} /.test(l)) { const h = l.match(/^#+/)[0].length; out.push(`<h${h + 1} class="doc-h${h}">${inline(l.slice(h + 1))}</h${h + 1}>`); continue; }
      if (/^\|/.test(l)) {
        const tbl = [];
        while (i < ls.length && /^\|/.test(ls[i])) tbl.push(ls[i++]);
        i--;
        const cells = (r) => r.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
        const body = tbl.filter((r, k) => k !== 1);
        out.push(`<table class="tbl"><thead><tr>${cells(body[0]).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.slice(1).map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
        continue;
      }
      if (/^- /.test(l)) {
        const items = [];
        while (i < ls.length && /^- /.test(ls[i])) items.push(ls[i++].slice(2));
        i--;
        out.push(`<ul>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`);
        continue;
      }
      if (/^> /.test(l)) { out.push(`<blockquote>${inline(l.slice(2))}</blockquote>`); continue; }
      if (l.trim()) out.push(`<p>${inline(l)}</p>`);
    }
    return `<div class="doc">${out.join('')}</div>`;
  };
  UI.statusClass = (s) => String(s || '').toLowerCase().replace(/[^a-z]+/g, '-');
  UI.register = (id, def) => { UI.TOOLS[id] = def; };

  window.UI = UI;
})();
