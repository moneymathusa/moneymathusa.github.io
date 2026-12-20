// Shared tax engine. Pure functions: the same file runs in the browser, the build and the tests.
import { FED, STATES, MD_COUNTIES, NYC, YONKERS } from './data.js';

const max0 = (x) => Math.max(0, x);
const steps = (x, from, size) => Math.ceil(max0(x - from) / size);
const PEOPLE = { s: 1, m: 2, h: 1 };

/** Tax from [[lowerBound, rate], ...] */
export function bracketTax(income, br) {
  let t = 0;
  for (let i = 0; i < br.length; i++) {
    const [lo, r] = br[i], hi = br[i + 1]?.[0] ?? Infinity;
    if (income > lo) t += (Math.min(income, hi) - lo) * r;
  }
  return t;
}
export const marginal = (income, br) => br.reduce((r, b) => (income > b[0] ? b[1] : r), br[0][1]);
const fedBr = (st) => FED.from[st].map((x, i) => [x, FED.rates[i]]);
export const federalTax = (taxable, st) => bracketTax(max0(taxable), fedBr(st));
export const federalMarginal = (taxable, st) => marginal(max0(taxable), fedBr(st));

/** Child tax credit, reduced by $50 for each $1,000 over the limit. */
export function childCredit(kids, agi, st) {
  return max0(kids * FED.ctc - steps(agi, FED.ctcPhase[st], 1000) * 50);
}

/** Employee Social Security and Medicare, as taken from pay. */
export function fica(wages) {
  const ss = Math.min(wages, FED.ssBase) * FED.ssRate;
  const med = wages * FED.medRate + max0(wages - FED.addMedWithhold) * FED.addMed;
  return { ss, med, total: ss + med };
}

/** Self-employment tax, following the 2026 Form 1040-ES worksheet. */
export function selfEmploymentTax(profit, wages = 0) {
  const net = max0(profit) * FED.seFactor;
  if (net < FED.seFloor) return { net, ss: 0, med: 0, total: 0, half: 0 };
  const med = net * 2 * FED.medRate;
  const ss = Math.min(net, max0(FED.ssBase - wages)) * 2 * FED.ssRate;
  return { net, ss, med, total: ss + med, half: (ss + med) / 2 };
}

/** Qualified business income deduction for a person with no employees. */
export function qbiDeduction(qbi, taxableBefore, st) {
  const q = FED.qbi;
  if (qbi <= 0 || taxableBefore <= 0) return 0;
  const keep = 1 - Math.min(1, max0(taxableBefore - q.start[st]) / (q.end[st] - q.start[st]));
  const d = Math.min(qbi * q.rate * keep, taxableBefore * q.rate);
  return qbi >= q.minQbi ? Math.max(d, Math.min(q.min, taxableBefore)) : d;
}

/* ---------- State income tax ---------- */

function connecticut(S, agi, st) {
  const [ex0, exFrom] = { s: [15000, 30000], m: [24000, 48000], h: [19000, 38000] }[st];
  const taxable = max0(agi - max0(ex0 - 1000 * steps(agi, exFrom, 1000)));
  // Table C: 2% rate phase-out
  const [f, z, a, top] = { s: [56500, 5000, 25, 250], m: [100500, 5000, 50, 500], h: [78500, 4000, 40, 400] }[st];
  const add = Math.min(top, steps(agi, f, z) * a);
  // Table D: recapture
  const recapture = {
    s: [[105000, 5000, 25, 250], [200000, 5000, 90, 2700], [500000, 5000, 50, 450]],
    m: [[210000, 10000, 50, 500], [400000, 10000, 180, 5400], [1000000, 10000, 100, 900]],
    h: [[168000, 8000, 40, 400], [320000, 8000, 140, 4200], [800000, 8000, 80, 720]],
  }[st].reduce((t, [from, size, amt, max]) => t + Math.min(max, steps(agi, from, size) * amt), 0);
  // Table E: personal credit. `lows` are the incomes where each decimal starts.
  const dec = [.75, .7, .65, .6, .55, .5, .45, .4, .35, .3, .25, .2, .15, .14, .13, .12, .11, .1, .09, .08, .07, .06, .05, .04, .03, .02, .01, 0];
  const [b, c, d, e] = { s: [18800, 25000, 31300, 60000], m: [30000, 40000, 50000, 96000], h: [24000, 34000, 44000, 74000] }[st];
  const run = (x, n) => Array.from({ length: n }, (_, i) => x + 500 * i);
  const lows = [0, ...run(b, 8), ...run(c, 4), ...run(d, 5), ...run(e, 10)];
  const credit = lows.reduce((v, lo, i) => (agi > lo ? dec[i] : v), .75);
  return { taxable, tax: (bracketTax(taxable, S.br[st]) + add + recapture) * (1 - credit) };
}

function newYork(br, agi, ti, st) {
  const base = bracketTax(ti, br);
  if (agi <= 107650) return base;
  if (agi > 25000000) return ti * .109;
  // Supplemental tax: above these incomes New York slowly takes back the benefit of its lower rates.
  const [low, ...tiers] = { s: [.059, 215400, 1077550, 5000000], m: [.054, 161550, 323200, 2155350, 5000000], h: [.059, 269300, 1616450, 5000000] }[st];
  const at = tiers.filter((t) => ti > t).pop();
  if (!at) return base + (low * ti - base) * Math.min(1, (agi - 107650) / 50000);
  const r = marginal(ti, br), prev = marginal(at, br);
  return base + (prev * at - bracketTax(at, br)) + (r - prev) * at * Math.min(1, max0(agi - at) / 50000);
}

/* x: { st, kids, agi, fedTaxable, fedTax, fica, k401, health, earned }
   Each rule returns the taxable income, and a tax only when brackets alone are not enough. */
const RULES = {
  AL(S, x) {
    const n = steps(x.agi, 25999, 500);
    const std = { s: Math.max(2500, 3000 - 25 * n), m: Math.max(5000, 8500 - 175 * n), h: Math.max(2500, 5200 - 135 * n) }[x.st];
    const dep = x.kids * (x.agi <= 50000 ? 1000 : x.agi <= 100000 ? 500 : 300);
    return { taxable: x.agi - std - S.ex[x.st] - dep - x.fedTax };
  },
  AZ(S, x) {
    const taxable = max0(x.agi - S.std[x.st]);
    const keep = 1 - Math.min(1, steps(x.agi, x.st === 'm' ? 400000 : 200000, 1000) * .05);
    return { taxable, tax: taxable * .025 - x.kids * 125 * keep };
  },
  AR(S, x) {
    const n = max0(x.agi - S.std[x.st]);
    const t = n < 5600 ? 0 : n < 11200 ? n * .02 - 111.98 : n < 16000 ? n * .03 - 223.97 : n < 26400 ? n * .034 - 287.97
      : n * .037 - (n <= 94700 ? 367.16 : Math.max(79.9, 369.9 - 10 * Math.floor((n - 94701) / 100)));
    return { taxable: n, tax: max0(t) - 29 * (PEOPLE[x.st] + x.kids) };
  },
  CT: (S, x) => connecticut(S, x.agi, x.st),
  IL: (S, x) => ({ taxable: x.agi - (x.agi > (x.st === 'm' ? 500000 : 250000) ? 0 : S.ex[x.st] + S.dep * x.kids) }),
  ME(S, x) {
    const [from, range] = { s: [102250, 75000], m: [204550, 150000], h: [153400, 112500] }[x.st];
    return { taxable: x.agi - S.std[x.st] * (1 - Math.min(1, max0(x.agi - from) / range)) - S.ex[x.st] };
  },
  MD(S, x) {
    const up = x.st === 's' ? 0 : 50000;
    const each = x.agi <= 100000 + up ? 3200 : x.agi <= 125000 + up ? 1600 : x.agi <= 150000 + up ? 800 : 0;
    return { taxable: x.agi - S.std[x.st] - each * (PEOPLE[x.st] + x.kids) };
  },
  MA: (S, x) => ({ taxable: x.agi - S.ex[x.st] - S.dep * x.kids - Math.min(2000, x.fica) }),
  MN(S, x) {
    const std = S.std[x.st];
    const cut = x.agi > 1107750 ? .8 * std : Math.min(.8 * std, Math.min(93400, max0(x.agi - 244400)) * .03 + max0(x.agi - 337800) * .1);
    const keep = 1 - Math.min(1, steps(x.agi, { s: 244500, m: 366700, h: 305600 }[x.st], 2500) * .02);
    return { taxable: x.agi - std + cut - S.dep * x.kids * keep };
  },
  MO(S, x) {
    const share = x.agi <= 25000 ? .35 : x.agi <= 50000 ? .25 : x.agi <= 100000 ? .15 : x.agi <= 125000 ? .05 : 0;
    return { taxable: x.agi - S.std[x.st] - Math.min(x.fedTax * share, x.st === 'm' ? 10000 : 5000) };
  },
  NM: (S, x) => ({ taxable: x.agi - S.std[x.st] - (x.st === 's' ? 0 : max0(x.kids - 1) * 4000) }),
  NY(S, x) {
    const taxable = max0(x.agi - S.std[x.st] - S.dep * x.kids);
    return { taxable, tax: newYork(S.br[x.st], x.agi, taxable, x.st) };
  },
  OH(S, x) {
    const each = x.agi <= 40000 ? 2400 : x.agi <= 80000 ? 2150 : x.agi < 500000 ? 1900 : 0;
    const taxable = max0(x.agi - each * (PEOPLE[x.st] + x.kids));
    return { taxable, tax: taxable <= 26050 ? 0 : 332 + (taxable - 26050) * .0275 };
  },
  OR(S, x) {
    const j = x.st === 's' ? 1 : 2, over = x.agi - 125000 * j;
    const cap = over < 0 ? 8750 : max0(7000 - 1750 * Math.floor(over / (5000 * j)));
    const taxable = max0(x.agi - S.std[x.st] - Math.min(x.fedTax, cap));
    const credit = x.agi > 100000 * j ? 0 : 260 * (PEOPLE[x.st] + x.kids);
    return { taxable, tax: bracketTax(taxable, S.br[x.st]) - credit };
  },
  RI(S, x) {
    const keep = max0(1 - steps(x.agi, 261000, 7450) * .2);
    return { taxable: x.agi - keep * (S.std[x.st] + S.ex[x.st] + S.dep * x.kids) };
  },
  SC(S, x) {
    const [d, a, b] = { s: [15000, 40000, 95000], m: [30000, 80000, 190000], h: [22500, 60000, 142500] }[x.st];
    return { taxable: x.agi - d * (1 - Math.min(1, max0(x.agi - a) / (b - a))) };
  },
  UT(S, x) {
    const from = { s: 18213, m: 36426, h: 27320 }[x.st];
    const credit = max0(.06 * (FED.std[x.st] + 2111 * x.kids) - .013 * max0(x.agi - from));
    return { taxable: x.agi, tax: x.agi * .0445 - credit };
  },
  WI(S, x) {
    const a = x.agi, single = max0(13960 - .12 * max0(a - 20120));
    const std = { s: single, m: max0(25840 - .19778 * max0(a - 29040)), h: Math.max(single, 18030 - .22515 * max0(a - 20120)) }[x.st];
    return { taxable: a - std - S.ex[x.st] - S.dep * x.kids };
  },
};

export function stateIncomeTax(code, x) {
  const S = STATES[code];
  if (!S || S.none) return { taxable: 0, tax: 0, local: 0 };
  const { st, kids } = x;
  let r;
  if (S.rule) r = RULES[S.rule](S, x);
  else {
    const base = { fed: x.fedTaxable, pa: x.agi + x.k401, nj: x.agi + x.health }[S.base] ?? x.agi;
    const taxable = max0(base - (S.std?.[st] || 0) - (S.ex?.[st] || 0) - (S.dep || 0) * kids);
    const credits = (S.credit?.[st] || 0) + (S.depCredit || 0) * kids;
    r = { taxable, tax: max0(bracketTax(taxable, S.br[st]) - credits) + (S.over ? max0(taxable - S.over[0]) * S.over[1] : 0) };
  }
  r.taxable = max0(r.taxable);
  r.tax = max0(r.tax ?? bracketTax(r.taxable, S.br[st]));
  r.local = 0;
  if (S.counties && x.county) {
    const c = MD_COUNTIES[x.county];
    if (c) r.local = typeof c === 'number' ? r.taxable * c : bracketTax(r.taxable, c[st] || c.m);
  } else if (S.nyc && x.city === 'nyc') r.local = bracketTax(r.taxable, NYC[st]);
  else if (S.nyc && x.city === 'yonkers') r.local = r.tax * YONKERS;
  else if (S.local && x.localRate > 0) r.local = (S.local === 'wage' ? x.earned : r.taxable) * x.localRate;
  return r;
}

/** State insurance and paid leave items taken from pay. */
export const statePayroll = (code, wages) => (STATES[code]?.pay || []).map(([label, rate, base, cap]) => {
  const amount = (base ? Math.min(wages, base) : wages) * rate;
  return { label, amount: cap ? Math.min(amount, cap) : amount };
});

/** Full-year result for an employee. */
export function paycheck({ gross, st = 's', kids = 0, k401 = 0, health = 0, state, county, city, localRate = 0 }) {
  gross = max0(gross);
  health = Math.min(max0(health), gross);
  k401 = Math.min(max0(k401), gross - health, FED.k401 + FED.k401Catch60);
  const agi = gross - k401 - health;
  const fedTaxable = max0(agi - FED.std[st]);
  const fedTax = max0(federalTax(fedTaxable, st) - childCredit(kids, agi, st));
  const f = fica(gross - health);
  const s = stateIncomeTax(state, { st, kids, agi, fedTaxable, fedTax, fica: f.total, k401, health, earned: gross, county, city, localRate });
  const pay = statePayroll(state, gross);
  const payTotal = pay.reduce((t, p) => t + p.amount, 0);
  const taxes = fedTax + f.total + s.tax + s.local + payTotal;
  return { gross, k401, health, agi, fedTaxable, fedTax, ss: f.ss, med: f.med, state: s.tax, stateTaxable: s.taxable, local: s.local,
    pay, payTotal, taxes, net: gross - k401 - health - taxes, fedRate: federalMarginal(fedTaxable, st) };
}

/** Full-year result for a self-employed person, with optional W-2 wages. */
export function selfEmployed({ profit, wages = 0, st = 's', kids = 0, state, county, city, localRate = 0 }) {
  profit = max0(profit); wages = max0(wages);
  const se = selfEmploymentTax(profit, wages);
  const agi = profit + wages - se.half;
  const before = max0(agi - FED.std[st]);
  const qbi = qbiDeduction(profit - se.half, before, st);
  const fedTaxable = max0(before - qbi);
  const fedTax = max0(federalTax(fedTaxable, st) - childCredit(kids, agi, st));
  const from = FED.addMedFrom[st];
  const addMed = FED.addMed * (max0(wages - from) + (se.total ? max0(se.net - max0(from - wages)) : 0));
  // States mostly do not allow the QBI deduction, so state tax starts from income before it.
  const s = stateIncomeTax(state, { st, kids, agi, fedTaxable: before, fedTax, fica: se.half + fica(wages).total, k401: 0, health: 0, earned: profit + wages, county, city, localRate });
  return { profit, wages, se, agi, qbi, fedTaxable, fedTax, addMed, federal: fedTax + se.total + addMed, state: s.tax, local: s.local, fedRate: federalMarginal(fedTaxable, st) };
}

/** Required yearly payment (Form 1040-ES worksheet, lines 12a to 14b). */
export function estimatedPayments({ expected, withheld = 0, lastTax = null, lastAgi = 0 }) {
  const now = expected * .9;
  const prior = lastTax == null ? Infinity : lastTax * (lastAgi > 150000 ? 1.1 : 1);
  const required = Math.min(now, prior);
  const none = expected - withheld < 1000 || required <= withheld;
  const total = none ? 0 : required - withheld;
  return { now, prior, required, none, total, each: total / 4 };
}
