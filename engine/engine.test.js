const test = require('node:test');
const assert = require('node:assert/strict');
const { simulate, parseEquation } = require('./engine.js');
const data = require('./reactions.js');
const EXTRA = String(data);

const rows = EXTRA.split('\n').map(l => l.split('|'));
const table = {};
for (const [a, c, eq] of rows) table[a.split('+').sort().join('+') + '|' + c] = { eq };
table['H2SO4+NaOH|'] = { eq: 'H2SO4 + 2NaOH → Na2SO4 + 2H2O' };
table['CuSO4+NaOH|'] = { eq: 'CuSO4 + 2NaOH → Cu(OH)2↓ + Na2SO4' };
table['Cu(OH)2|heat'] = { eq: 'Cu(OH)2 → CuO↓ + H2O' };
const look = cond => list => {
  const k = list.slice().sort().join('+');
  return table[k + '|' + cond] || (cond === 'heat' ? table[k + '|'] : null);
};
const run = (q, cond = '') => simulate(q, look(cond), { soluble: f => ['NaOH', 'CuSO4', 'Na2SO4', 'Na2CO3'].includes(f) });

function atoms(f) {
  if (f.includes('·')) {
    const t = {};
    f.split('·').forEach((x, i) => {
      const m = i && /^(\d+)(.*)$/.exec(x), a = atoms(m ? m[2] : x);
      for (const e in a) t[e] = (t[e] || 0) + a[e] * (m ? Number(m[1]) : 1);
    });
    return t;
  }
  const s = [{}];
  for (const [, el, n, o, c, m] of f.matchAll(/([A-Z][a-z]?)(\d*)|([(\[])|([)\]])(\d*)/g)) {
    const t = s.at(-1);
    if (el) t[el] = (t[el] || 0) + Number(n || 1);
    else if (o) s.push({});
    else if (c) { const g = s.pop(); for (const k in g) s.at(-1)[k] = (s.at(-1)[k] || 0) + g[k] * Number(m || 1); }
  }
  return s[0];
}
const sum = side => side.reduce((t, x) => { for (const [e, n] of Object.entries(atoms(x.f))) t[e] = (t[e] || 0) + n * x.k; return t; }, {});

test('все новые уравнения сбалансированы', () => {
  for (const [, , eq] of rows) { const p = parseEquation(eq); assert.deepEqual(sum(p.left), sum(p.right), eq); }
});
test('остаётся избыток реагента', () => {
  assert.deepEqual(run({ H2SO4: 1, NaOH: 1 }).q, { H2SO4: 0.5, Na2SO4: 0.5 });
});
test('сначала нейтрализация, потом осадок', () => {
  const r = run({ CuSO4: 1, H2SO4: 1, NaOH: 4 });
  assert.deepEqual(r.steps.map(s => s.key), ['H2SO4+NaOH', 'CuSO4+NaOH']);
});
test('цепочка: осадок, затем разложение при нагревании', () => {
  const r = run({ CuSO4: 1, NaOH: 2 }, 'heat');
  assert.equal(r.q.CuO, 1);
  assert.equal(r.steps.length, 2);
});
test('продукт CO2 зависит от соотношения', () => {
  assert.equal(run({ CO2: 1, NaOH: 2 }).q.Na2CO3, 1);
  assert.equal(run({ CO2: 2, NaOH: 2 }).q.NaHCO3, 2);
});
test('газ уходит из сосуда', () => {
  const r = run({ KClO3: 2 }, 'heat');
  assert.deepEqual(r.q, { KCl: 2 });
  assert.deepEqual(r.gases, [{ f: 'O2', n: 3 }]);
});
test('катализатор не расходуется', () => {
  assert.deepEqual(run({ H2O2: 2, MnO2: 1 }).q, { MnO2: 1 });
});
test('без партнёра реакции нет', () => {
  assert.equal(run({ CuSO4: 1 }).steps.length, 0);
});
test('реакции по классам: все подбираются и сбалансированы, ключи не повторяются', () => {
  const seen = new Set();
  for (const r of data.classReactions()) {
    assert.ok(r.eq, r.row);
    const p = parseEquation(r.eq);
    assert.deepEqual(sum(p.left), sum(p.right), r.eq);
    const key = [...r.reagents].sort().join('+') + '|' + r.cond;
    assert.ok(!seen.has(key), key);
    seen.add(key);
  }
});
