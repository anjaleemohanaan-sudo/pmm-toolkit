const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core.js');

test('positioning statement reads as one sentence and keeps acronyms', () => {
  const s = P.positioningStatement({
    product: 'Acme',
    customers: 'B2B SaaS teams',
    alternatives: 'spreadsheets\nemail',
    attributes: 'Syncs with HubSpot',
    value: 'Close deals faster.',
    category: 'Revenue platform',
  });
  assert.equal(
    s,
    'For B2B SaaS teams who today rely on spreadsheets and email, Acme is a revenue platform that helps them close deals faster. Unlike spreadsheets and email, Acme syncs with HubSpot.'
  );
  assert.match(P.positioningStatement({ category: 'Ops tool' }), /is an ops tool/);
  assert.match(P.positioningStatement({}), /\[product\]/);
});

test('launch tier thresholds', () => {
  assert.equal(P.launchTier({}).tier, 3);
  assert.equal(P.launchTier({ revenue: true, enablement: true }).tier, 2); // 4 pts
  assert.equal(P.launchTier({ revenue: true, segment: true, competitive: true }).tier, 1); // 8 pts
  assert.equal(P.launchTier({}).max, 13);
});

test('launch plan filters by tier and dates tasks from launch day', () => {
  const t3 = P.launchPlan(3, '2027-03-01');
  assert.deepEqual(t3.map((t) => t.id), ['docs', 'gonogo', 'ship', 'measure']);
  assert.equal(t3[0].date, '2027-02-08'); // 21 days before
  assert.equal(t3.find((t) => t.id === 'measure').date, '2027-03-31');
  assert.ok(P.launchPlan(1, '2027-03-01').length > P.launchPlan(2, '2027-03-01').length);
});

test('ICP score is weighted and graded', () => {
  const crit = [{ name: 'a', weight: 5 }, { name: 'b', weight: 1 }];
  assert.deepEqual(P.icpScore(crit, [3, 3]), { score: 100, grade: 'A' });
  assert.deepEqual(P.icpScore(crit, [0, 0]), { score: 0, grade: 'C' });
  assert.equal(P.icpScore(crit, [2, 0]).score, 56); // 10/18
  const ranked = P.icpRank(crit, [{ name: 'low', scores: [0, 3] }, { name: 'high', scores: [3, 0] }]);
  assert.equal(ranked[0].name, 'high');
});

test('survey CSV parsing skips headers and inconsistent rows', () => {
  const { rows, skipped } = P.parseSurveyCsv('too_cheap,cheap,expensive,too_expensive\n10,20,30,40\n10;20;30;40\n50,20,30,40\n\nabc');
  assert.equal(rows.length, 2);
  assert.equal(skipped, 1);
});

test('Van Westendorp points are ordered and inside the data range', () => {
  const { rows } = P.parseSurveyCsv(P.sampleSurvey(80, 3));
  const r = P.vanWestendorp(rows);
  for (const k of ['pmc', 'opp', 'ipp', 'pme']) {
    assert.ok(r[k] >= r.min && r[k] <= r.max, `${k} in range`);
  }
  assert.ok(r.pmc <= r.opp && r.opp <= r.pme, 'OPP sits inside the acceptable range');
  assert.ok(r.pmc <= r.ipp && r.ipp <= r.pme, 'IPP sits inside the acceptable range');
});

test('Van Westendorp on identical answers lands between the thresholds', () => {
  const rows = Array.from({ length: 5 }, () => [10, 20, 30, 40]);
  const r = P.vanWestendorp(rows);
  assert.ok(r.pmc >= 10 && r.pmc <= 20);
  assert.ok(r.pme >= 30 && r.pme <= 40);
  assert.ok(r.opp > 10 && r.opp < 40);
  assert.equal(P.vanWestendorp([[1, 2, 3, 4]]), null);
});

test('SaaS metrics', () => {
  const m = P.saasMetrics({ smSpend: 120000, newCustomers: 40, arpa: 450, grossMargin: 80, churn: 1.5, startMrr: 150000, expansion: 12000, contraction: 3000, churned: 4500 });
  assert.equal(m.cac.value, 3000);
  assert.equal(Math.round(m.ltv.value), 24000);
  assert.equal(Math.round(m.ltvCac.value), 8);
  assert.equal(m.ltvCac.status, 'good');
  assert.equal(P.round(m.payback.value, 1), 8.3);
  assert.equal(m.nrr.value, 103);
  assert.equal(m.grr.value, 95);
  assert.equal(P.saasMetrics({ newCustomers: 0 }).cac.status, 'info');
  assert.ok(!Number.isFinite(P.saasMetrics({ newCustomers: 0 }).cac.value));
});

test('extractJson finds JSON wrapped in prose or code fences', () => {
  assert.deepEqual(P.extractJson('Here you go:\n```json\n{"a":[1,2]}\n```'), { a: [1, 2] });
  assert.throws(() => P.extractJson('no json'));
});

test('every Markdown export renders from the example state', () => {
  const s = P.exampleState('2027-01-01');
  const outputs = [
    P.positioningMarkdown(s.positioning),
    P.messagingMarkdown(s.messaging),
    P.launchMarkdown(s.launch),
    P.battlecardMarkdown(s.battlecard),
    P.icpMarkdown(s.icp),
    P.pricingMarkdown(s.pricing),
    P.metricsMarkdown(s.metrics),
  ];
  outputs.forEach((md) => {
    assert.match(md, /^# /);
    assert.doesNotMatch(md, /undefined|NaN/);
  });
  assert.equal(s.launch.date, '2027-03-02');
});
