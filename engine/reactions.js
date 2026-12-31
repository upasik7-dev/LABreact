// Новые реакции: вещества | условие | уравнение | эффект | наблюдение
// HNO3 считается разбавленной. Все уравнения проверяются на баланс тестом.
const EXTRA_REACTIONS = `CO2+NaOH||CO2 + 2NaOH → Na2CO3 + H2O|heat|Щёлочь поглощает углекислый газ
CO2+KOH||CO2 + 2KOH → K2CO3 + H2O|heat|Щёлочь поглощает углекислый газ
CO2+H2O+Na2CO3||Na2CO3 + CO2 + H2O → 2NaHCO3|color|Избыток CO2 даёт гидрокарбонат
CO2+H2O+K2CO3||K2CO3 + CO2 + H2O → 2KHCO3|color|Избыток CO2 даёт гидрокарбонат
CO2+CaCO3+H2O||CaCO3 + CO2 + H2O → Ca(HCO3)2|color|Мутный раствор светлеет
SO2+NaOH||SO2 + 2NaOH → Na2SO3 + H2O|heat|Щёлочь поглощает сернистый газ
NH3+HCl||NH3 + HCl → NH4Cl|color|Образуется соль аммония
NH3+HNO3||NH3 + HNO3 → NH4NO3|color|Образуется соль аммония
NH3+H2SO4||2NH3 + H2SO4 → (NH4)2SO4|color|Образуется соль аммония
Al+H2O+NaOH||2Al + 2NaOH + 6H2O → 2Na[Al(OH)4] + 3H2↑|gas|Алюминий растворяется в щёлочи
H2O+NaOH+Zn||Zn + 2NaOH + 2H2O → Na2[Zn(OH)4] + H2↑|gas|Цинк растворяется в щёлочи
Al2O3+H2O+NaOH||Al2O3 + 2NaOH + 3H2O → 2Na[Al(OH)4]|color|Амфотерный оксид растворяется
Cu+HNO3||3Cu + 8HNO3 → 3Cu(NO3)2 + 2NO↑ + 4H2O|gas|Медь растворяется, раствор голубеет
Ag+HNO3||3Ag + 4HNO3 → 3AgNO3 + NO↑ + 2H2O|gas|Серебро растворяется
CaO+CO2||CaO + CO2 → CaCO3|color|Негашёная известь поглощает газ
KClO3|heat|2KClO3 → 2KCl + 3O2↑|gas|Соль разлагается, выделяется кислород
KNO3|heat|2KNO3 → 2KNO2 + O2↑|gas|Соль разлагается, выделяется кислород
CuCO3|heat|CuCO3 → CuO + CO2↑|gas|Зелёный порошок чернеет
FeCl3+KI||2FeCl3 + 2KI → 2FeCl2 + I2 + 2KCl|color|Выделяется йод, раствор буреет
CuSO4+KI||2CuSO4 + 4KI → 2CuI↓ + I2 + 2K2SO4|solid|Осадок CuI и бурый йод
Cu+FeCl3||Cu + 2FeCl3 → CuCl2 + 2FeCl2|color|Медь растворяется в хлориде железа
HCl+MnO2|heat|MnO2 + 4HCl → MnCl2 + Cl2↑ + 2H2O|gas|Выделяется хлор
H2O2+MnO2||2H2O2 → 2H2O + O2↑|gas|MnO2 ускоряет разложение пероксида
HCl+Na2SO3||Na2SO3 + 2HCl → 2NaCl + SO2↑ + H2O|gas|Выделяется сернистый газ
FeS+HCl||FeS + 2HCl → FeCl2 + H2S↑|gas|Выделяется сероводород`;


// ===== Реакции по классам =====
// Строка: реагенты > продукты. Коэффициенты подбираются автоматически.
// ↓ — твёрдый продукт, ↑ — газ. Степени окисления заданы явно, а не угадываются.
const CLASSES = [
  { cond: '', fx: 'boom', dry: 1, obs: 'Бурная реакция с фтором. Фтор крайне ядовит', list:
    'Li+F2>LiF↓;Na+F2>NaF↓;K+F2>KF↓;Mg+F2>MgF2↓;Ca+F2>CaF2↓;Ba+F2>BaF2↓;Al+F2>AlF3↓;Zn+F2>ZnF2↓;Fe+F2>FeF3↓;Cu+F2>CuF2↓;Ag+F2>AgF↓;Ni+F2>NiF2↓;H2+F2>HF↑;S+F2>SF6↑;C+F2>CF4↑;P+F2>PF5↑;Si+F2>SiF4↑' },
  { cond: '', fx: 'boom', obs: 'Вода горит во фторе, выделяется кислород', list: 'F2+H2O>HF+O2↑' },
  { cond: 'heat', fx: 'boom', dry: 1, obs: 'Простое вещество сгорает в хлоре', list:
    'Li+Cl2>LiCl↓;Na+Cl2>NaCl↓;K+Cl2>KCl↓;Mg+Cl2>MgCl2↓;Ca+Cl2>CaCl2↓;Ba+Cl2>BaCl2↓;Al+Cl2>AlCl3↓;Zn+Cl2>ZnCl2↓;Fe+Cl2>FeCl3↓;Cu+Cl2>CuCl2↓;Ag+Cl2>AgCl↓;Ni+Cl2>NiCl2↓;P+Cl2>PCl5↓;Si+Cl2>SiCl4↑' },
  { cond: 'uv', fx: 'boom', obs: 'На свету смесь реагирует со вспышкой', list: 'H2+Cl2>HCl↑' },
  { cond: 'heat', fx: 'heat', dry: 1, obs: 'Образуется бромид', list:
    'Li+Br2>LiBr↓;Na+Br2>NaBr↓;K+Br2>KBr↓;Mg+Br2>MgBr2↓;Ca+Br2>CaBr2↓;Al+Br2>AlBr3↓;Zn+Br2>ZnBr2↓;Fe+Br2>FeBr3↓;Cu+Br2>CuBr2↓;H2+Br2>HBr↑' },
  { cond: 'heat', fx: 'heat', dry: 1, obs: 'Образуется иодид', list:
    'Li+I2>LiI↓;Na+I2>NaI↓;K+I2>KI↓;Mg+I2>MgI2↓;Al+I2>AlI3↓;Zn+I2>ZnI2↓;Fe+I2>FeI2↓;Cu+I2>CuI↓;H2+I2>HI↑' },
  { cond: 'heat', fx: 'boom', dry: 1, obs: 'Вещество сгорает в кислороде', list:
    'Li+O2>Li2O↓;Na+O2>Na2O2↓;K+O2>KO2↓;Ca+O2>CaO↓;Ba+O2>BaO↓;Al+O2>Al2O3↓;Zn+O2>ZnO↓;Fe+O2>Fe3O4↓;Cu+O2>CuO↓;Ni+O2>NiO↓;P+O2>P2O5↓;Si+O2>SiO2↓;CO+O2>CO2↑' },
  { cond: 'heat', fx: 'heat', obs: 'Реакция идёт на катализаторе V2O5', list: 'SO2+O2+V2O5>SO3+V2O5' },
  { cond: '', fx: 'color', obs: 'Бесцветный NO буреет на воздухе', list: 'NO+O2>NO2↑' },
  { cond: 'heat', fx: 'heat', dry: 1, obs: 'Образуется сульфид', list:
    'Li+S>Li2S↓;Na+S>Na2S↓;K+S>K2S↓;Mg+S>MgS↓;Ca+S>CaS↓;Al+S>Al2S3↓;Zn+S>ZnS↓;Fe+S>FeS↓;Cu+S>Cu2S↓;Ni+S>NiS↓;Ag+S>Ag2S↓;H2+S>H2S↑' },
  { cond: '', fx: 'heat', dry: 1, obs: 'Литий связывает азот уже при комнатной температуре', list: 'Li+N2>Li3N↓' },
  { cond: 'heat', fx: 'heat', dry: 1, obs: 'При нагревании образуется нитрид', list: 'Mg+N2>Mg3N2↓;Ca+N2>Ca3N2↓;Al+N2>AlN↓' },
  { cond: 'heat', fx: 'heat', dry: 1, obs: 'Образуется соединение металла с фосфором или углеродом', list:
    'Na+P>Na3P↓;Mg+P>Mg3P2↓;Ca+P>Ca3P2↓;Ca+C>CaC2↓;Al+C>Al4C3↓;Si+C>SiC↓' },
  { cond: 'heat', fx: 'heat', dry: 1, obs: 'Образуется гидрид металла', list: 'Li+H2>LiH↓;Na+H2>NaH↓;K+H2>KH↓;Ca+H2>CaH2↓;Ba+H2>BaH2↓' },
  { cond: '', fx: 'gas', obs: 'Гидрид реагирует с водой, выделяется водород', list:
    'LiH+H2O>LiOH+H2↑;NaH+H2O>NaOH+H2↑;KH+H2O>KOH+H2↑;CaH2+H2O>Ca(OH)2+H2↑' },
  { cond: 'heat', fx: 'color', dry: 1, obs: 'Оксид восстанавливается', list:
    'CuO+H2>Cu↓+H2O↑;Fe2O3+H2>Fe↓+H2O↑;CuO+C>Cu↓+CO2↑;ZnO+C>Zn↓+CO↑;CuO+CO>Cu↓+CO2↑;Fe2O3+CO>Fe↓+CO2↑;Mg+SiO2>MgO↓+Si↓;CO2+Mg>MgO↓+C↓;C+CO2>CO↑' },
  { cond: 'heat', fx: 'boom', dry: 1, obs: 'Алюминотермия: выделяется очень много тепла', list: 'Al+Fe2O3>Al2O3↓+Fe↓' },
  { cond: 'heat', fx: 'color', dry: 1, obs: 'При нагревании вещество разлагается', list:
    'Zn(OH)2>ZnO↓+H2O↑;Mg(OH)2>MgO↓+H2O↑;Al(OH)3>Al2O3↓+H2O↑;MgCO3>MgO↓+CO2↑;ZnCO3>ZnO↓+CO2↑;BaCO3>BaO↓+CO2↑' },
  { cond: 'heat', fx: 'gas', obs: 'При нагревании соль разлагается', list:
    'NaNO3>NaNO2+O2↑;Cu(NO3)2>CuO↓+NO2↑+O2↑;Pb(NO3)2>PbO↓+NO2↑+O2↑;AgNO3>Ag↓+NO2↑+O2↑;KMnO4>K2MnO4↓+MnO2↓+O2↑;NH4Cl>NH3↑+HCl↑' },
  { cond: 'heat', fx: 'boom', dry: 1, obs: 'Оранжевые кристаллы разлагаются «вулканчиком»', list: '(NH4)2Cr2O7>Cr2O3↓+N2↑+H2O↑' },
  { cond: '', fx: 'heat', obs: 'Основный и кислотный оксиды образуют соль', list:
    'CaO+SO2>CaSO3↓;CaO+SO3>CaSO4↓;Na2O+CO2>Na2CO3;MgO+SO3>MgSO4;BaO+SO3>BaSO4↓' },
  { cond: '', fx: 'color', obs: 'Щёлочь поглощает кислотный оксид', list:
    'Ca(OH)2+SO2>CaSO3↓+H2O;Ba(OH)2+CO2>BaCO3↓+H2O;NaOH+SO3>Na2SO4+H2O;KOH+SO2>K2SO3+H2O' },
  { cond: '', fx: 'color', obs: 'Жёлто-зелёный газ поглощается', list: 'Cl2+NaOH>NaCl+NaClO+H2O;Cl2+H2O>HCl+HClO' },
  { cond: 'heat', fx: 'color', obs: 'В горячей щёлочи образуется хлорат', list: 'Cl2+KOH>KCl+KClO3+H2O' },
];

const CLASS_ATOMS = f => {
  if (f.includes('·')) {
    const t = {};
    f.split('·').forEach((x, i) => {
      const m = i && /^(\d+)(.*)$/.exec(x), a = CLASS_ATOMS(m ? m[2] : x);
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
};
function balanceRow(left, right) {
  const all = [...left, ...right].map(f => CLASS_ATOMS(f.replace(/[↓↑]/g, '')));
  const els = [...new Set(all.flatMap(Object.keys))];
  for (let max = 2; max <= 12; max++) {
    const k = [];
    const rec = i => {
      if (i === all.length) return els.every(e => all.reduce((s, a, j) => s + (j < left.length ? 1 : -1) * k[j] * (a[e] || 0), 0) === 0);
      for (k[i] = 1; k[i] <= max; k[i]++) if (rec(i + 1)) return true;
      return false;
    };
    if (rec(0)) {
      const side = (list, o) => list.map((f, i) => (k[i + o] > 1 ? k[i + o] : '') + f).join(' + ');
      return side(left, 0) + ' → ' + side(right, left.length);
    }
  }
  return null;
}
function classReactions() {
  const out = [];
  for (const c of CLASSES) for (const row of c.list.split(';')) {
    const [a, b] = row.split('>');
    const left = a.split('+'), right = b.split('+');
    // катализатор есть в обеих частях: в уравнении его не пишем
    const cat = left.filter(f => right.includes(f));
    const eq = balanceRow(left.filter(f => !cat.includes(f)), right.filter(f => !cat.includes(f)));
    out.push({ reagents: left, cond: c.cond, eq, fx: c.fx, obs: c.obs, dry: !!c.dry, row });
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = Object.assign(new String(EXTRA_REACTIONS), { classReactions });
