const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/gtm.js');

const state = () => Object.assign(P.exampleState('2027-01-01'), P.exampleExtra('2027-01-01'));

test('funnel works backwards from the revenue target', () => {
  const f = {
    target: 100000, acv: 10000,
    stages: [{ name: 'Visitors' }, { name: 'Leads', rate: 10 }, { name: 'Customers', rate: 20 }],
  };
  const r = P.funnelPlan(f);
  assert.equal(r.customersNeeded, 10);
  assert.deepEqual(r.required, [500, 50, 10]);
  assert.ok(Math.abs(r.overall - 0.02) < 1e-12);
});

test('funnel finds the leakiest step and projects revenue', () => {
  const f = {
    target: 100000, acv: 10000,
    stages: [{ name: 'V', actual: 1000 }, { name: 'L', rate: 10, actual: 100 }, { name: 'C', rate: 20, actual: 10 }],
  };
  const r = P.funnelPlan(f);
  assert.equal(r.leak.index, 2); // L → C converts at 10% vs 20% plan
  assert.equal(r.projectedRevenue, 200000);
  assert.ok(Number.isNaN(P.funnelPlan({ stages: [{ name: 'V', actual: '' }] }).actual[0]));
});

test('beachhead ranking is weighted', () => {
  const b = {
    weights: { pain: 5, wtp: 0, growth: 0, access: 0, expand: 0, proof: 0 },
    segments: [{ name: 'low', ratings: { pain: 1 } }, { name: 'high', ratings: { pain: 5 } }],
  };
  const r = P.beachheadRank(b);
  assert.equal(r[0].name, 'high');
  assert.equal(r[0].score, 100);
  assert.equal(r[1].score, 20);
});

test('feature coverage', () => {
  const feats = [{ us: 2 }, { us: 1 }, { us: 0 }];
  assert.equal(P.featureCoverage(feats, (f) => f.us), 50);
  assert.equal(P.featureCoverage([], (f) => f.us), 0);
});

test('pitch is drafted from positioning, messaging and battlecard', () => {
  const p = P.pitchFromState(state());
  assert.match(p.intro, /^Tallyboard is a project profitability platform/);
  assert.match(p.perfectWorld, /In a perfect world you could see which clients/);
  assert.match(p.objections, /cheaper per seat/);
  assert.equal(P.PITCH_STEPS.length, 8);
});

test('countdown email counts days and pulls team status', () => {
  const s = state();
  const e = P.countdownEmail(s, '2027-01-01');
  assert.equal(e.days, 60);
  assert.match(e.subject, /^60 days to launch/);
  assert.match(e.body, /Product \(Priya\): At risk\. Blocker: Alert emails/);
  assert.equal(P.daysBetween('2027-01-01', '2026-12-31'), -1);
});

test('roadmap labels quarters', () => {
  assert.equal(P.quarterOf(1), 'Q1');
  assert.equal(P.quarterOf(12), 'Q4');
  assert.match(P.roadmapMarkdown({ items: [{ team: 'A', title: 'X', start: 3, end: 5, status: 'Planned' }] }), /Mar–May \(Q1–Q2\)/);
});

test('every new Markdown export renders from the example state', () => {
  const s = state();
  const outs = [
    P.swotMarkdown(s.swot), P.competitorMarkdown(s.competitors, 'Tallyboard'), P.portfolioMarkdown(s.portfolio),
    P.roadmapMarkdown(s.roadmap), P.funnelMarkdown(s.funnel), P.journeyMarkdown(s.journey),
    P.beachheadMarkdown(s.beachhead), P.pitchMarkdown(P.pitchFromState(s)), P.commsMarkdown(s, '2027-01-01'),
    P.salesPlanMarkdown(s), P.launchMarkdown(s.launch), P.positioningMarkdown(s.positioning),
  ];
  outs.forEach((md) => {
    assert.match(md, /^# /);
    assert.doesNotMatch(md, /undefined|NaN|\[object Object\]/);
  });
  assert.match(P.launchMarkdown(s.launch), /## Team readiness/);
  assert.match(P.positioningMarkdown(s.positioning), /Big fish, small pond/);
});

test('WCAG contrast ratio and grades', () => {
  assert.equal(P.round(P.contrastRatio('#000000', '#ffffff'), 2), 21);
  assert.equal(P.round(P.contrastRatio('#fff', '#ffffff'), 2), 1);
  assert.equal(P.round(P.contrastRatio('#767676', '#ffffff'), 2), 4.54); // the classic AA-passing grey
  assert.equal(P.contrastGrade(4.54), 'AA');
  assert.equal(P.contrastGrade(3.2), 'Large text only');
  assert.equal(P.contrastGrade(2), 'Fail');
  assert.ok(Number.isNaN(P.contrastRatio('teal', '#fff')));
});

test('brand progress ignores N/A items', () => {
  const items = Object.fromEntries(P.BRAND_ITEMS.map((i) => [i.id, { status: 'N/A' }]));
  items.purpose = { status: 'Done' };
  items.mission = { status: 'To do' };
  const pr = P.brandProgress({ items });
  assert.deepEqual([pr.overall.done, pr.overall.total, pr.overall.pct], [1, 2, 50]);
  const ex = P.brandMarkdown(P.exampleExtra('2027-01-01').brand, state());
  assert.match(ex, /^# Brand checklist: Tallyboard/);
  assert.doesNotMatch(ex, /undefined|NaN/);
});

test('brand metric status follows a straight line to target', () => {
  const m = { baseline: 10, target: 30 };
  assert.equal(P.metricStatus({ ...m }).status, 'No data');
  assert.equal(P.metricStatus({ ...m, q1: 15 }).status, 'On track'); // expected 15
  assert.equal(P.metricStatus({ ...m, q1: 16, q2: 16 }).status, 'Behind'); // expected 20; 6/10 of the way
  assert.equal(P.metricStatus({ ...m, q1: 11, q2: 12 }).status, 'Off track');
  // lower is better: churn from 5% to 3%
  assert.equal(P.metricStatus({ baseline: 5, target: 3, q1: 4.4 }).status, 'On track');
  assert.equal(P.metricStatus({ baseline: 5, target: 3, q1: 5.2 }).status, 'Off track');
  assert.equal(Math.round(P.metricStatus({ ...m, q2: 20 }).progress * 100), 50);
});

test('starter tasks skip ones already planned', () => {
  const all = P.starterTasks([]);
  assert.equal(all.length, P.BRAND_AREAS.reduce((s, a) => s + a.tasks.length, 0));
  const some = P.starterTasks([{ task: P.BRAND_AREAS[0].tasks[0] }]);
  assert.equal(some.length, all.length - 1);
  const md = P.brandPlanMarkdown(state().brandPlan);
  assert.match(md, /^# Brand marketing plan/);
  assert.doesNotMatch(md, /undefined|NaN/);
});
