// Движок LABreact: количества, лимитирующий реагент, остатки и цепочки реакций.
// Одна порция = 1 условный моль. Движок не знает про интерфейс: реакции берёт через lookup.
function parseEquation(eq) {
  const clean = String(eq).replace(/\s*\([^()]*[а-яё][^()]*\)/gi, '');
  if (!clean.includes('→')) return null;
  const side = s => s.split(' + ').map(t => {
    const m = /^\s*(\d*)\s*(.+?)\s*([↓↑]?)\s*$/.exec(t);
    return { f: m[2], k: Number(m[1] || 1), mark: m[3] };
  });
  const [l, r] = clean.split('→');
  return { left: side(l), right: side(r) };
}

const EPS = 1e-9;
const STRONG = ['HCl', 'HBr', 'HI', 'HNO3', 'H2SO4'];
const WETS = /^(Li|K|Ba|Ca|Na|Al|Zn|Li2O|Na2O|K2O|CaO|BaO|Al2O3|Na2CO3|K2CO3|CaCO3)$/;
const HYDROXIDE = /OH\)?\d*$/;
const METAL = /^(Li|K|Ba|Ca|Na|Mg|Al|Mn|Zn|Cr|Fe|Ni|Sn|Pb|Cu|Ag)$/;

// Чем меньше число, тем раньше идёт реакция, когда возможны несколько сразу.
function rank(left, right, acids) {
  const names = left.map(x => x.f);
  const acid = names.some(f => acids.includes(f));
  if (right.some(x => x.f === 'H2CO3' || x.f === 'H2SO3')) return 10;
  if (acid && names.some(f => HYDROXIDE.test(f) || f === 'NH3' || /^[A-Z][a-z]?\d?O\d?$/.test(f))) return 1;
  if (names.includes('CO2') && names.some(f => /CO3$|^CaCO3$/.test(f))) return 7;
  if (names.some(f => /CO3|SO3/.test(f)) && acid) return 2;
  if (names.includes('CO2') || names.includes('SO2')) return 2;
  if (acid && names.some(f => METAL.test(f))) return 3;
  if (names.length === 1) return 9;
  if (names.includes('H2O') && names.some(f => METAL.test(f))) return 4;
  if (right.some(x => x.mark === '↓')) return 5;
  return 6;
}

function subsets(list) {
  const out = [];
  list.forEach((a, i) => {
    out.push([a]);
    list.slice(i + 1).forEach((b, j) => {
      out.push([a, b]);
      list.slice(i + j + 2).forEach((c, k) => {
        out.push([a, b, c]);
        list.slice(i + j + k + 3).forEach(d => out.push([a, b, c, d]));
      });
    });
  });
  return out;
}

// lookup(список веществ) -> реакция {eq, ...} или null
// options: acids (все кислоты), gases (Set), soluble(f), allow(список, реакция)
function simulate(initial, lookup, options = {}) {
  const acids = options.acids || STRONG, gases = options.gases || new Set();
  const q = { ...initial }, solids = new Set(options.solids || []);
  const steps = [], escaped = [], used = new Set();
  const present = () => Object.keys(q).filter(f => q[f] > EPS);
  for (let n = 0; n < 30; n++) {
    const have = present();
    // растворы кислот, щелочей и солей содержат воду, даже если её не наливали отдельно
    const aqueous = have.some(f => STRONG.includes(f) || (!solids.has(f) && options.soluble && options.soluble(f)));
    const avail = have.includes('H2O') || !aqueous ? have : [...have, 'H2O'];
    const found = [];
    for (const list of subsets(avail)) {
      if (list.length === 1 && !have.includes(list[0])) continue;
      const r = lookup(list);
      if (!r || !r.eq) continue;
      const p = parseEquation(r.eq);
      const id = list.slice().sort().join('+') + '>' + r.eq;
      if (!p || used.has(id) || !p.left.every(x => avail.includes(x.f))) continue;
      // неявная вода участвует только в реакциях с активными металлами, оксидами и карбонатами
      if (list.includes('H2O') && !have.includes('H2O') && !list.some(f => WETS.test(f)) && !options.wet?.(list)) continue;
      if (options.allow && !options.allow(list, r)) continue;
      found.push({ id, list, r, ...p, rank: rank(p.left, p.right, acids) });
    }
    if (!found.length) break;
    found.sort((a, b) => a.rank - b.rank || b.list.length - a.list.length || a.id.localeCompare(b.id));
    const s = found[0];
    const solventOnly = s.left.every(x => x.f === 'H2O');
    const limiting = s.left.filter(x => solventOnly || x.f !== 'H2O');
    const extent = Math.min(...limiting.map(x => q[x.f] / x.k));
    used.add(s.id);
    for (const x of limiting) {
      q[x.f] -= x.k * extent;
      if (q[x.f] < EPS) { delete q[x.f]; solids.delete(x.f); }
    }
    for (const x of s.right) {
      if (x.mark === '↑' || gases.has(x.f)) { escaped.push({ f: x.f, n: x.k * extent }); continue; }
      if (x.f === 'H2O' && !(x.f in q)) continue;
      q[x.f] = (q[x.f] || 0) + x.k * extent;
      if (x.mark === '↓') solids.add(x.f);
    }
    steps.push({ eq: s.r.eq, r: s.r, key: s.list.slice().sort().join('+'), extent });
  }
  for (const f in q) q[f] = Math.round(q[f] * 1000) / 1000;
  return { q, steps, gases: escaped, solids: [...solids].filter(f => q[f] > 0) };
}

if (typeof module !== 'undefined') module.exports = { simulate, parseEquation };
