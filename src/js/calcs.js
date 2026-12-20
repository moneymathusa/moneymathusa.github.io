// The 10 calculators. Each has: fields (the form), compute (the math), render (the result HTML).
// The build uses the same code to write the first result into the page, so pages work before any script runs.
import { FED, STATES, MD_COUNTIES, YEAR, stateYearNote } from './data.js';
import { paycheck, selfEmployed, estimatedPayments, federalMarginal, fica } from './engine.js';

export const usd = (n) => (n < -0.5 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
export const usd2 = (n) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (n, d = 1) => (n * 100).toFixed(d).replace(/\.0+$/, '') + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const yearsText = (months) => {
  const y = Math.floor(months / 12), m = months % 12;
  return [y && plural(y, 'year'), m && plural(m, 'month')].filter(Boolean).join(' ') || '0 months';
};

/* ---------- Fields ---------- */
const money = (id, label, val, hint, extra) => ({ id, label, val, hint, type: 'money', ...extra });
const percent = (id, label, val, hint, extra) => ({ id, label, val, hint, type: 'percent', max: 100, ...extra });
const num = (id, label, val, hint, extra) => ({ id, label, val, hint, type: 'number', max: 1000, ...extra });
const pick = (id, label, val, opts, hint, extra) => ({ id, label, val, opts, hint, type: 'select', ...extra });

const STATUS = [['s', 'Single'], ['m', 'Married, filing together'], ['h', 'Head of household']];
const status = () => pick('st', 'Tax filing status', 's', STATUS);
const kids = () => num('kids', 'Children under 17', 0, '', { max: 15 });
const stateList = Object.entries(STATES).map(([c, s]) => [c, s.name]);
const stateField = (val = 'TX') => pick('state', 'State', val, stateList);
const PERIODS = { 52: 'week', 26: '2 weeks', 24: 'half month', 12: 'month', 1: 'year' };
const FREQ = [['52', 'Every week'], ['26', 'Every 2 weeks'], ['24', 'Twice a month'], ['12', 'Every month']];

const localFields = (code) => {
  const S = STATES[code];
  if (S?.counties) return [pick('county', 'Maryland county', 'Montgomery', Object.keys(MD_COUNTIES).map((c) => [c, c]))];
  if (S?.nyc) return [pick('city', 'City', '', [['', 'Not New York City or Yonkers'], ['nyc', 'New York City'], ['yonkers', 'Yonkers']])];
  if (S?.local) return [percent('localRate', 'Local tax', 0, code === 'IN' ? 'Your county income tax rate.' : 'Your city or county rate, if you pay one.', { max: 10 })];
  return [];
};

/* ---------- Result pieces ---------- */
const COLORS = { net: 1, fed: 2, fica: 3, state: 4, save: 5 };
const bar = (parts) => {
  const total = parts.reduce((t, p) => t + Math.max(0, p[1]), 0) || 1;
  return `<div class="bar" aria-hidden="true">${parts.filter((p) => p[1] > 0).map(([c, v]) => `<span class="c${COLORS[c]}" style="width:${(v / total * 100).toFixed(2)}%"></span>`).join('')}</div>`;
};
const top = (label, big, sub = '') => `<div class="head"><p class="lab">${label}</p><p class="big" data-say="${label}">${big}</p>${sub ? `<p class="sub">${sub}</p>` : ''}</div>`;
// rows: [label, ...cells, { c: color, k: 'total' | 'sub' }]
const table = (heads, rows, cap) => `<div class="scroll"><table>${cap ? `<caption>${cap}</caption>` : ''}<thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => {
  const o = typeof r.at(-1) === 'object' ? r.at(-1) : {};
  const cells = typeof r.at(-1) === 'object' ? r.slice(0, -1) : r;
  return `<tr${o.k ? ` class="${o.k}"` : ''}><th scope="row">${o.c ? `<i class="c${COLORS[o.c]}"></i>` : ''}${cells[0]}</th>${cells.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`;
}).join('')}</tbody></table></div>`;
const note = (t, kind = '') => `<p class="note ${kind}">${t}</p>`;

/** Line chart. series: [{name, v: [..]}], one value per x step. */
function chart(title, xName, xs, series) {
  const W = 640, H = 250, L = 8, R = 8, T = 14, Bm = 26;
  const hi = Math.max(1, ...series.flatMap((s) => s.v));
  const mag = 10 ** Math.floor(Math.log10(hi)), topV = [1, 1.5, 2, 3, 4, 5, 7.5, 10].map((k) => k * mag).find((k) => k >= hi);
  const X = (i) => L + (W - L - R) * (xs.length > 1 ? i / (xs.length - 1) : 0), Y = (v) => T + (H - T - Bm) * (1 - Math.max(0, v) / topV);
  const short = (n) => (n >= 1e6 ? '$' + +(n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? '$' + +(n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n));
  const grid = [0, .5, 1].map((f) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(topV * f)}" y2="${Y(topV * f)}"/>${f ? `<text class="ax" x="${L}" y="${Y(topV * f) + 14}">${short(topV * f)}</text>` : ''}`).join('');
  const n = xs.length, ticks = [...new Set([0, Math.round((n - 1) / 2), n - 1])];
  const lines = series.map((s, k) => `<path class="ln l${k + 1}" d="${s.v.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')}"/>`).join('');
  const data = esc(JSON.stringify({ x: xs, n: xName, s: series.map((s) => [s.name, s.v.map(Math.round)]), y: series.map((s) => s.v.map((v) => +Y(v).toFixed(1))), L, R, W }));
  return `<figure class="chart" data-chart="${data}"><figcaption>${title}${series.length > 1 ? `<span class="key">${series.map((s, k) => `<span><i class="k${k + 1}"></i>${s.name}</span>`).join('')}</span>` : ''}</figcaption>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}. ${series.map((s) => `${esc(s.name)} ends at ${usd(s.v.at(-1))}`).join('. ')}">${grid}${lines}<g class="hover"></g>${ticks.map((i) => `<text class="ax" x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${xName} ${xs[i]}</text>`).join('')}</svg><div class="tip" hidden></div></figure>`;
}

/* ---------- Loans and growth ---------- */
export const payment = (loan, apr, months) => {
  const r = apr / 12;
  return months <= 0 ? 0 : r ? loan * r / (1 - (1 + r) ** -months) : loan / months;
};
export const loanFor = (pay, apr, months) => {
  const r = apr / 12;
  return r ? pay * (1 - (1 + r) ** -months) / r : pay * months;
};

export function payoff(debts, extra, order) {
  let list = debts.filter((d) => d.bal > 0).map((d) => ({ ...d }));
  const budget = list.reduce((t, d) => t + d.min, 0) + extra;
  const sort = { snowball: (a, b) => a.bal - b.bal || b.apr - a.apr, avalanche: (a, b) => b.apr - a.apr || a.bal - b.bal }[order];
  const line = [list.reduce((t, d) => t + d.bal, 0)], done = [];
  let interest = 0, month = 0;
  while (list.length && month < 600) {
    month++;
    for (const d of list) { const i = d.bal * d.apr / 12; d.bal += i; interest += i; }
    let cash = budget;
    for (const d of list) { const p = Math.min(d.min, d.bal, cash); d.bal -= p; cash -= p; }
    for (const d of [...list].sort(sort)) { const p = Math.min(cash, d.bal); d.bal -= p; cash -= p; }
    for (const d of list) if (d.bal < .005) done.push([d.name, month]);
    list = list.filter((d) => d.bal >= .005);
    line.push(list.reduce((t, d) => t + d.bal, 0));
  }
  return { months: month, interest, line, done, never: list.length > 0, budget };
}

/* ---------- Calculators ---------- */
const payRows = (r, per, cols) => {
  const c = (v, sign = '−') => cols.map((d) => (v ? sign : '') + (per && d > 1 ? usd2(v / d) : usd(v / d)));
  return [
    ['Pay before tax', ...c(r.gross, '')],
    r.k401 && ['401(k) savings', ...c(r.k401), { c: 'save' }],
    r.health && ['Health insurance', ...c(r.health), { c: 'save' }],
    ['Federal income tax', ...c(r.fedTax), { c: 'fed' }],
    ['Social Security', ...c(r.ss), { c: 'fica' }],
    ['Medicare', ...c(r.med), { c: 'fica' }],
    r.hasState && [`${r.stateName} income tax`, ...c(r.state), { c: 'state' }],
    r.local > 0 && ['Local income tax', ...c(r.local), { c: 'state' }],
    ...r.pay.map((p) => [p.label, ...c(p.amount), { c: 'state' }]),
    ['Take-home pay', ...c(r.net, ''), { c: 'net', k: 'total' }],
  ].filter(Boolean);
};
const payBar = (r) => bar([['net', r.net], ['fed', r.fedTax], ['fica', r.ss + r.med], ['state', r.state + r.local + r.payTotal], ['save', r.k401 + r.health]]);
const withState = (r, code) => Object.assign(r, { stateName: STATES[code].name, hasState: !STATES[code].none });

export const CALCS = {
  paycheck: {
    button: 'Calculate take-home pay',
    fields: (o = {}) => [
      money('pay', 'Your pay before tax', 60000),
      pick('per', 'That amount is for one', '1', [['1', 'Year'], ['12', 'Month'], ['24', 'Half month'], ['26', '2 weeks'], ['52', 'Week']]),
      pick('freq', 'How often you are paid', '26', FREQ),
      status(), kids(),
      o.state ? { id: 'state', type: 'hidden', val: o.state } : stateField(),
      ...(o.state ? localFields(o.state) : []),
      percent('k401', '401(k) savings', 0, 'Share of your pay, before tax.', { adv: 1 }),
      money('health', 'Health insurance you pay each paycheck', 0, 'The part taken from your pay before tax.', { adv: 1 }),
    ],
    compute(v) {
      const gross = v.pay * v.per;
      const r = withState(paycheck({ gross, st: v.st, kids: v.kids, k401: Math.min(gross * v.k401 / 100, FED.k401), health: v.health * v.freq, state: v.state, county: v.county, city: v.city, localRate: (v.localRate || 0) / 100 }), v.state);
      r.capped = gross * v.k401 / 100 > FED.k401;
      return r;
    },
    render(v, r) {
      const per = PERIODS[v.freq];
      return top(`Take-home pay every ${per}`, usd2(r.net / v.freq), `${usd(r.net)} a year. You keep ${pct(r.gross ? r.net / r.gross : 0)} of your pay.`) + payBar(r)
        + table(['', `Every ${per}`, 'Every year'], payRows(r, 1, [+v.freq, 1]))
        + (r.capped ? note(`Your 401(k) is held at the ${YEAR} limit of ${usd(FED.k401)}.`) : '')
        + note(`Your next $100 of pay is taxed at ${pct(r.fedRate, 0)} federal income tax, plus Social Security, Medicare and any state tax.`)
        + (stateYearNote(v.state) ? note(stateYearNote(v.state)) : '');
    },
  },

  selfemployed: {
    button: 'Calculate my tax',
    fields: () => [
      money('profit', 'Yearly profit from self-employment', 60000, 'Income minus business costs.'),
      money('wages', 'Yearly pay from a W-2 job', 0, 'Leave 0 if you have no job.'),
      status(), kids(), stateField('FL'),
    ],
    compute: (v) => selfEmployed(v),
    render(v, r) {
      const all = r.federal + r.state, keep = r.profit + r.wages - all - fica(r.wages).total + FED.addMed * Math.max(0, r.wages - FED.addMedWithhold);
      const share = r.profit ? r.se.total / r.profit : 0;
      return top('Self-employment tax for the year', usd(r.se.total), `This is ${pct(share)} of your profit. Income tax is extra.`)
        + bar([['net', keep], ['fed', r.fedTax], ['fica', r.se.total + r.addMed], ['state', r.state]])
        + table(['', 'Every year'], [
          ['Profit', usd(r.profit)],
          ['Profit counted for this tax (92.35%)', usd(r.se.net), { k: 'sub' }],
          ['Social Security part (12.4%)', usd(r.se.ss), { c: 'fica' }],
          ['Medicare part (2.9%)', usd(r.se.med), { c: 'fica' }],
          ...(r.addMed > 0 ? [['Additional Medicare tax (0.9%)', usd(r.addMed), { c: 'fica' }]] : []),
          ['Federal income tax', usd(r.fedTax), { c: 'fed' }],
          [`${STATES[v.state].name} income tax`, usd(r.state), { c: 'state' }],
          ['Total tax', usd(all), { k: 'total' }],
        ])
        + table(['Deductions used', 'Every year'], [['Half of self-employment tax', usd(r.se.half)], ['Business income deduction (QBI)', usd(r.qbi)], ['Standard deduction', usd(FED.std[v.st])]])
        + (r.wages ? note('Income tax covers your job and your business together. Social Security and Medicare from your job are already taken by your employer, so they are not in this total.') : '')
        + (r.se.total === 0 && r.profit > 0 ? note('Net earnings under $400 have no self-employment tax.') : '');
    },
  },

  quarterly: {
    button: 'Calculate my payments',
    fields: () => [
      money('profit', `Profit you expect in ${YEAR}`, 70000, 'Self-employment income minus business costs.'),
      money('wages', `W-2 pay you expect in ${YEAR}`, 0, 'Leave 0 if you have no job.'),
      money('withheld', 'Federal income tax taken from that pay', 0, 'For the full year.'),
      status(), kids(), stateField('FL'),
      money('lastTax', `Total tax on your ${YEAR - 1} return`, 0, 'Form 1040, line 24. Leave 0 if you do not know.', { adv: 1 }),
      money('lastAgi', `Adjusted gross income in ${YEAR - 1}`, 0, 'Form 1040, line 11.', { adv: 1 }),
    ],
    compute(v) {
      const r = selfEmployed(v);
      return { r, e: estimatedPayments({ expected: r.federal, withheld: v.withheld, lastTax: v.lastTax > 0 ? v.lastTax : null, lastAgi: v.lastAgi }) };
    },
    render(v, { r, e }) {
      const each = Math.ceil(e.each), stateEach = Math.round(r.state / 4);
      return top('Federal payment each quarter', e.none ? '$0' : usd(each), e.none ? 'You probably do not need to make federal estimated payments.' : `${usd(each * 4)} in four equal payments.`)
        + table([`${YEAR} due date`, 'Federal', ...(r.state ? [`${STATES[v.state].name}*`] : [])], FED.estDue.map((d) => [d, e.none ? '$0' : usd(each), ...(r.state ? [usd(stateEach)] : [])]))
        + table(['How we got this', 'Every year'], [
          ['Federal income tax', usd(r.fedTax)], ['Self-employment tax', usd(r.se.total + r.addMed)], ['Total federal tax', usd(r.federal), { k: 'total' }],
          ['90% of this year\'s tax', usd(e.now)],
          ...(v.lastTax > 0 ? [[`${v.lastAgi > 150000 ? '110%' : '100%'} of last year's tax`, usd(e.prior)]] : []),
          ['You must prepay the smaller amount', usd(e.required)], ['Tax taken from your pay', (v.withheld ? '−' : '') + usd(v.withheld)],
        ])
        + (v.lastTax > 0 || e.none ? '' : note('Add last year\'s tax under "More options". If it was lower, your safe payment may be smaller.'))
        + (r.state ? note(`* A simple split of your full state tax into four. ${STATES[v.state].name} has its own rules and dates.`) : '')
        + (e.required < e.now && !e.none ? note(`These payments avoid the penalty, but you may still owe about ${usd(r.federal - v.withheld - each * 4)} when you file.`, 'warn') : '');
    },
  },

  debt: {
    button: 'Compare both plans',
    fields: () => [
      { id: 'debts', type: 'debts', label: 'Your debts', rows: [['Personal loan', 1800, 11, 60], ['Credit card', 6200, 27, 190], ['Car loan', 8800, 7.5, 260], ['', 0, 0, 0], ['', 0, 0, 0]] },
      money('extra', 'Extra money you can pay each month', 200, 'On top of the minimum payments.'),
    ],
    compute(v) {
      const debts = [0, 1, 2, 3, 4].map((i) => ({ name: v[`d${i}n`] || `Debt ${i + 1}`, bal: v[`d${i}b`] || 0, apr: (v[`d${i}r`] || 0) / 100, min: v[`d${i}m`] || 0 }));
      return { debts, a: payoff(debts, v.extra, 'avalanche'), s: payoff(debts, v.extra, 'snowball'), base: payoff(debts, 0, 'avalanche') };
    },
    render(v, { a, s, base }) {
      if (!a.line[0]) return top('Debt-free in', '0 months', 'Type at least one debt to start.');
      if (a.never || s.never) return top('Debt-free in', 'Never, at this pace', 'Your payments are too small to beat the interest.') + note('Add more to the extra payment. Check that each minimum payment is right.', 'warn');
      const save = s.interest - a.interest, n = Math.max(a.line.length, s.line.length), pad = (l) => Array.from({ length: n }, (_, i) => l[i] ?? 0);
      const same = Math.abs(save) < 1 && a.months === s.months;
      const order = (p) => p.done.map(([name, m]) => `<li>${esc(name)} <span>month ${m}</span></li>`).join('');
      return top('Debt-free in', yearsText(a.months), same ? 'Both plans cost the same here.' : save > 0 ? `Avalanche saves ${usd(save)} in interest compared with snowball.` : `Snowball costs ${usd(-save)} less here.`)
        + table(['', 'Avalanche', 'Snowball'], [
          ['Time to pay off', yearsText(a.months), yearsText(s.months)], ['Total interest', usd(a.interest), usd(s.interest)],
          ['First debt gone', `Month ${a.done[0][1]}`, `Month ${s.done[0][1]}`], ['Paid every month', usd(a.budget), usd(s.budget)],
        ])
        + chart('Total debt left', 'Month', [...Array(n).keys()], [{ name: 'Avalanche', v: pad(a.line) }, { name: 'Snowball', v: pad(s.line) }])
        + `<div class="two"><div><h3>Avalanche order</h3><ol>${order(a)}</ol></div><div><h3>Snowball order</h3><ol>${order(s)}</ol></div></div>`
        + (v.extra > 0 && !base.never ? note(`With no extra money it would take ${yearsText(base.months)} and cost ${usd(base.interest)} in interest. Your extra ${usd(v.extra)} a month saves ${usd(base.interest - a.interest)}.`) : '');
    },
  },

  k401: {
    button: 'Show my balance',
    fields: () => [
      num('age', 'Your age', 30, '', { min: 16, max: 80 }), num('retire', 'Age you plan to retire', 67, '', { min: 17, max: 90 }),
      money('salary', 'Yearly pay', 65000), money('bal', '401(k) balance now', 10000),
      percent('rate', 'You save', 8, 'Share of your pay.'),
      percent('match', 'Employer match', 50, '50 means 50 cents for each $1 you save.', { max: 200 }),
      percent('upto', 'Match applies up to', 6, 'Share of your pay.'),
      percent('ret', 'Yearly growth', 6, 'A guess. Markets go up and down.', { adv: 1, max: 20 }), percent('raise', 'Yearly raise', 2, '', { adv: 1, max: 20 }), percent('infl', 'Yearly inflation', 2.5, '', { adv: 1, max: 20 }),
    ],
    compute(v) {
      const years = Math.max(0, Math.round(v.retire) - Math.round(v.age));
      let bal = v.bal, own = 0, emp = 0, pay = v.salary, first = null, capped = false;
      const line = [bal], none = [v.bal], g = v.ret / 100;
      for (let y = 0; y < years; y++) {
        const age = Math.round(v.age) + y;
        const limit = FED.k401 + (age >= 60 && age <= 63 ? FED.k401Catch60 : age >= 50 ? FED.k401Catch50 : 0);
        const want = pay * v.rate / 100, mine = Math.min(want, limit);
        if (want > limit) capped = true;
        const theirs = Math.min(mine, pay * v.upto / 100) * v.match / 100;
        first ??= { mine, theirs, full: pay * v.upto / 100 * v.match / 100 };
        // Contributions arrive through the year, so they get about half a year of growth.
        bal = bal * (1 + g) + (mine + theirs) * (1 + g / 2);
        none.push(none.at(-1) * (1 + g) + mine * (1 + g / 2));
        own += mine; emp += theirs; pay *= 1 + v.raise / 100; line.push(bal);
      }
      return { years, bal, own, emp, line, none, first, capped, real: bal / (1 + v.infl / 100) ** years };
    },
    render(v, r) {
      if (!r.years) return top('Balance at retirement', usd(r.bal), 'Pick a retirement age above your age.');
      return top(`Balance at age ${Math.round(v.retire)}`, usd(r.bal), `About ${usd(r.real)} in today's money, after inflation.`)
        + table(['Where the money comes from', 'Total'], [['Balance you have now', usd(v.bal)], ['Money you save', usd(r.own)], ['Money from your employer', usd(r.emp)], ['Growth', usd(r.bal - v.bal - r.own - r.emp)], ['Balance', usd(r.bal), { k: 'total' }]])
        + chart('Balance by age', 'Age', r.line.map((_, i) => Math.round(v.age) + i), [{ name: 'With the match', v: r.line }, { name: 'Without the match', v: r.none }])
        + (r.first.theirs < r.first.full - 1 ? note(`You get ${usd(r.first.theirs)} of match this year. Save ${pct(v.upto / 100)} of your pay to get the full ${usd(r.first.full)}.`, 'warn') : note(`You get the full match: ${usd(r.first.theirs)} this year.`))
        + (r.capped ? note(`In some years you reach the IRS limit (${usd(FED.k401)} in ${YEAR}, more from age 50). We hold today's limits for all years.`) : '');
    },
  },

  ira: {
    button: 'Compare accounts',
    fields: () => [
      num('age', 'Your age', 32, '', { min: 16, max: 80 }), num('retire', 'Age you plan to retire', 67, '', { min: 17, max: 90 }),
      money('income', 'Yearly income', 70000, 'Your adjusted gross income, about your pay minus 401(k) savings.'), pick('st', 'Tax filing status', 's', STATUS),
      pick('plan', 'Do you have a retirement plan at work?', 'y', [['y', 'Yes'], ['n', 'No']]),
      money('amt', 'You save each year', 5000), percent('later', 'Your tax rate in retirement', 12, 'A guess. Include state tax if you will pay it.', { max: 60 }),
      percent('ret', 'Yearly growth', 6, '', { adv: 1, max: 20 }), percent('stateRate', 'State tax rate now', 0, '', { adv: 1, max: 15 }),
      pick('invest', 'Will you invest the tax you save now?', 'y', [['y', 'Yes, all of it'], ['n', 'No, I will spend it']], '', { adv: 1 }),
    ],
    compute(v) {
      const limit = FED.ira + (v.age >= 50 ? FED.iraCatch50 : 0), amt = Math.min(v.amt, limit);
      const years = Math.max(0, Math.round(v.retire) - Math.round(v.age)), g = v.ret / 100;
      const now = federalMarginal(v.income - FED.std[v.st], v.st) * (v.income > FED.std[v.st] ? 1 : 0) + v.stateRate / 100, later = v.later / 100;
      const part = ([a, b]) => Math.min(1, Math.max(0, (b - v.income) / (b - a)));
      const roth = part(FED.rothPhase[v.st]), ded = v.plan === 'y' ? part(FED.iraPlanPhase[v.st]) : 1;
      const grow = (c, rate) => { const l = [0]; for (let i = 0; i < years; i++) l.push((l[i] + c) * (1 + rate)); return l; };
      const full = grow(amt, g), saved = amt * ded * now, side = grow(saved, g);
      const rothEnd = full.at(-1);
      // A non-deductible part was taxed already, so only its growth is taxed later.
      const basis = amt * (1 - ded) * years;
      const tradTax = (full.at(-1) - basis) * later;
      const sideEnd = v.invest === 'y' ? side.at(-1) - (side.at(-1) - saved * years) * .15 : 0;
      return { limit, amt, years, now, later, roth, ded, saved, rothEnd, trad: full.at(-1), tradTax, sideEnd, tradEnd: full.at(-1) - tradTax + sideEnd, over: v.amt > limit };
    },
    render(v, r) {
      const d = r.rothEnd - r.tradEnd, near = Math.abs(d) < r.rothEnd * .02;
      const who = near ? 'About the same' : d > 0 ? 'Roth IRA' : 'Traditional IRA';
      return top('More money after tax', who, near ? 'The two accounts end within 2% of each other.' : `${who} ends ${usd(Math.abs(d))} ahead after ${plural(r.years, 'year')}.`)
        + table(['', 'Roth', 'Traditional'], [
          ['You put in each year', usd(r.amt), usd(r.amt)], ['Tax saved each year now', '$0', usd(r.saved)], ['Account at retirement', usd(r.rothEnd), usd(r.trad)],
          ['Tax in retirement', '$0', r.tradTax ? '−' + usd(r.tradTax) : '$0'], ['Tax savings you invested', '$0', usd(r.sideEnd)], ['Yours after tax', usd(r.rothEnd), usd(r.tradEnd), { k: 'total' }],
        ])
        + note(`Your tax rate now is about ${pct(r.now)}. You guessed ${pct(r.later)} in retirement. ${r.now > r.later ? 'A lower rate later helps the traditional IRA.' : r.now < r.later ? 'A higher rate later helps the Roth IRA.' : 'Equal rates make the two accounts close.'}`)
        + (r.roth <= 0 ? note(`At this income you cannot put money straight into a Roth IRA in ${YEAR}.`, 'warn') : r.roth < 1 ? note(`At this income your Roth IRA limit is cut to about ${usd(r.limit * r.roth)} in ${YEAR}.`, 'warn') : '')
        + (r.ded <= 0 ? note('At this income, with a plan at work, traditional IRA money is not tax-deductible.', 'warn') : r.ded < 1 ? note(`At this income only about ${pct(r.ded, 0)} of a traditional IRA contribution is tax-deductible.`, 'warn') : '')
        + (r.over ? note(`We used ${usd(r.limit)}, the ${YEAR} IRA limit for your age.`) : '');
    },
  },

  rentbuy: {
    button: 'Compare renting and buying',
    fields: () => [
      money('price', 'Home price', 350000), percent('down', 'Down payment', 10), percent('rate', 'Mortgage rate', 6.5, 'Use a rate a lender offers you.', { max: 25 }),
      money('rent', 'Monthly rent for a similar home', 1900), num('years', 'Years you will stay', 7, '', { min: 1, max: 40 }),
      percent('ptax', 'Property tax each year', 1.1, 'Share of the home price.', { adv: 1 }), percent('ins', 'Home insurance each year', .5, 'Share of the home price.', { adv: 1 }),
      percent('fix', 'Repairs each year', 1, 'Share of the home price.', { adv: 1 }), money('hoa', 'Monthly HOA fee', 0, '', { adv: 1 }), percent('pmi', 'Mortgage insurance each year', .6, 'Share of the loan, while you owe over 80% of the first price.', { adv: 1 }),
      percent('buyc', 'Costs to buy', 3, 'Share of the price.', { adv: 1 }), percent('sellc', 'Costs to sell', 7, 'Share of the price.', { adv: 1 }),
      percent('up', 'Home price growth each year', 3, '', { adv: 1, max: 20 }), percent('rup', 'Rent growth each year', 3, '', { adv: 1, max: 20 }), percent('inv', 'Growth on money you invest', 5, '', { adv: 1, max: 20 }),
      num('term', 'Mortgage length in years', 30, '', { adv: 1, min: 5, max: 40 }),
    ],
    compute(v) {
      const p = v.price, cash = p * (v.down + v.buyc) / 100, loan0 = p * (1 - v.down / 100), term = Math.max(1, v.term) * 12;
      const pay = payment(loan0, v.rate / 100, term), g = (1 + v.inv / 100) ** (1 / 12) - 1, years = Math.max(30, Math.min(40, Math.round(v.years)));
      let loan = loan0, rentPot = cash, buyPot = 0, rent = v.rent, own = null;
      const buy = [], ren = [];
      for (let y = 1; y <= years; y++) {
        const value = p * (1 + v.up / 100) ** (y - 1);
        for (let m = 0; m < 12; m++) {
          const i = loan * v.rate / 1200, pr = loan > 0 ? Math.min(loan, pay - i) : 0;
          const pmi = loan > p * .8 ? loan0 * v.pmi / 1200 : 0;
          const cost = (loan > 0 ? i + pr : 0) + value * (v.ptax + v.ins + v.fix) / 1200 + v.hoa + pmi;
          own ??= { pay, pmi, tax: value * v.ptax / 1200, ins: value * v.ins / 1200, fix: value * v.fix / 1200, hoa: v.hoa, cost };
          loan -= pr;
          const diff = cost - rent; // whoever pays less invests the difference
          rentPot = rentPot * (1 + g) + Math.max(0, diff); buyPot = buyPot * (1 + g) + Math.max(0, -diff);
        }
        rent *= 1 + v.rup / 100;
        buy.push(p * (1 + v.up / 100) ** y * (1 - v.sellc / 100) - loan + buyPot); ren.push(rentPot);
      }
      const even = buy.findIndex((b, i) => b >= ren[i]);
      return { cash, own, buy, ren, even: even < 0 ? null : even + 1, n: Math.min(years, Math.max(1, Math.round(v.years))), loan0 };
    },
    render(v, r) {
      const d = r.buy[r.n - 1] - r.ren[r.n - 1], who = d >= 0 ? 'Buying' : 'Renting', o = r.own, show = Math.max(r.n, Math.min(30, (r.even || 15) + 5));
      return top(`Better choice if you stay ${plural(r.n, 'year')}`, who, `${who} leaves you about ${usd(Math.abs(d))} richer.`)
        + table(['', 'Buy', 'Rent'], [['Cash needed at the start', usd(r.cash), '$0'], ['First month cost', usd(o.cost), usd(v.rent)], [`Wealth after ${plural(r.n, 'year')}`, usd(r.buy[r.n - 1]), usd(r.ren[r.n - 1]), { k: 'total' }]])
        + chart('Wealth if you leave after each year', 'Year', [...Array(show).keys()].map((i) => i + 1), [{ name: 'Buy', v: r.buy.slice(0, show) }, { name: 'Rent', v: r.ren.slice(0, show) }])
        + note(r.even ? `Buying starts to win after about ${plural(r.even, 'year')}.` : 'With these numbers, buying does not win within 30 years.')
        + table(['First month of owning', 'Cost'], [['Mortgage payment', usd(o.pay)], ['Property tax', usd(o.tax)], ['Home insurance', usd(o.ins)], ['Repairs', usd(o.fix)], ...(o.pmi ? [['Mortgage insurance', usd(o.pmi)]] : []), ...(o.hoa ? [['HOA fee', usd(o.hoa)]] : []), ['Total', usd(o.cost), { k: 'total' }]]);
    },
  },

  car: {
    button: 'Show my car budget',
    fields: () => [
      money('income', 'Monthly take-home pay', 4000), percent('share', 'Share for the car payment', 10, 'Many budgets use 10% or less. This is a rule of thumb, not a law.'),
      money('down', 'Down payment', 3000), money('trade', 'Trade-in value', 0), percent('apr', 'Loan rate (APR)', 8, 'Use the rate a lender offers you.', { max: 40 }),
      pick('months', 'Loan length', '60', [['36', '3 years'], ['48', '4 years'], ['60', '5 years'], ['72', '6 years'], ['84', '7 years']]),
      percent('tax', 'Sales tax and fees', 7, 'Share of the car price.', { max: 20 }), money('run', 'Monthly insurance and fuel', 300, '', { adv: 1 }),
    ],
    compute(v) {
      const pay = v.income * v.share / 100, n = +v.months, loan = loanFor(pay, v.apr / 100, n), cash = v.down + v.trade;
      const price = (months) => (loanFor(pay, v.apr / 100, months) + cash) / (1 + v.tax / 100);
      return { pay, n, loan, price: price(n), interest: pay * n - loan, alt: [36, 48, 60, 72, 84].map((m) => ({ m, price: price(m), interest: pay * m - loanFor(pay, v.apr / 100, m) })) };
    },
    render(v, r) {
      const all = v.income ? (r.pay + v.run) / v.income : 0;
      return top('Car price you can afford', usd(r.price), `With a payment of ${usd(r.pay)} a month for ${plural(r.n / 12, 'year')}.`)
        + table(['', 'Amount'], [['Loan', usd(r.loan)], ['Down payment and trade-in', usd(v.down + v.trade)], ['Sales tax and fees', '−' + usd(r.price * v.tax / 100)], ['Car price', usd(r.price), { k: 'total' }], ['Interest you pay on the loan', usd(r.interest)], ['Payment, insurance and fuel', `${usd(r.pay + v.run)} a month`]])
        + table(['Same payment, other loan lengths', 'Car price', 'Interest'], r.alt.map((a) => [`${a.m / 12} years`, usd(a.price), usd(a.interest), ...(a.m === r.n ? [{ k: 'on' }] : [])]))
        + note(`Payment, insurance and fuel together use ${pct(all, 0)} of your take-home pay.${all > .2 ? ' That is a lot. Try a cheaper car or a smaller payment.' : ''}`, all > .2 ? 'warn' : '');
    },
  },

  hourly: {
    button: 'Calculate my salary',
    fields: () => [
      money('rate', 'Pay per hour', 25, '', { dec: 1 }), num('hours', 'Hours each week', 40, '', { max: 100 }), num('weeks', 'Weeks you are paid each year', 52, 'Count paid time off. Leave out unpaid weeks.', { max: 52 }),
      num('ot', 'Overtime hours each week', 0, 'Paid at 1.5 times your rate.', { max: 80 }),
      status(), kids(), stateField('TX'), percent('k401', '401(k) savings', 0, 'Share of your pay, before tax.', { adv: 1 }),
    ],
    compute(v) {
      const gross = v.rate * (v.hours + v.ot * 1.5) * v.weeks, hrs = (v.hours + v.ot) * v.weeks;
      return Object.assign(withState(paycheck({ gross, st: v.st, kids: v.kids, k401: Math.min(gross * v.k401 / 100, FED.k401), state: v.state }), v.state), { hrs, weeks: v.weeks || 1 });
    },
    render(v, r) {
      const hr = r.hrs || 1, w = r.weeks;
      return top('Yearly salary before tax', usd(r.gross), `${usd(r.net)} a year after tax. Each hour leaves you ${usd2(r.net / hr)}.`) + payBar(r)
        + table(['', 'Before tax', 'After tax'], [['Hour', usd2(r.gross / hr), usd2(r.net / hr)], ['Week', usd(r.gross / w), usd(r.net / w)], ['2 weeks', usd(r.gross / w * 2), usd(r.net / w * 2)], ['Month', usd(r.gross / 12), usd(r.net / 12)], ['Year', usd(r.gross), usd(r.net), { k: 'total' }]])
        + table(['Where your pay goes', 'Every year'], payRows(r, 0, [1]));
    },
  },

  fire: {
    button: 'Find my FIRE number',
    fields: () => [
      num('age', 'Your age', 32, '', { min: 16, max: 80 }), money('spend', 'Yearly spending in retirement', 40000, 'In today\'s money. Include tax and health insurance.'),
      money('have', 'Invested now', 50000), money('save', 'You invest each month', 1200), percent('wr', 'Yearly withdrawal rate', 4, '4% is the classic guess. Lower is safer.', { max: 20 }),
      percent('real', 'Yearly growth after inflation', 5, '', { adv: 1, max: 15 }), money('other', 'Other yearly income in retirement', 0, 'Pension, rent or part-time work.', { adv: 1 }), num('old', 'Normal retirement age', 65, 'Used for the Coast FIRE number.', { adv: 1, min: 40, max: 90 }),
    ],
    compute(v) {
      const need = Math.max(0, v.spend - v.other), wr = Math.max(.1, v.wr) / 100, goal = need / wr, g = (1 + v.real / 100) ** (1 / 12) - 1;
      let bal = v.have, m = 0; const line = [bal];
      while (bal < goal && m < 1200) { bal = bal * (1 + g) + v.save; m++; if (m % 12 === 0) line.push(bal); }
      if (m % 12 || line.length < 2) line.push(bal);
      const coast = goal / (1 + v.real / 100) ** Math.max(0, v.old - v.age);
      const when = (target) => { let b = v.have, k = 0; while (b < target && k < 1200) { b = b * (1 + g) + v.save; k++; } return k >= 1200 ? null : k; };
      return { goal, m, never: bal < goal, line, coast, levels: [['Lean', .7], ['Your plan', 1], ['Fat', 1.5]].map(([n, k]) => [n, need * k, goal * k, when(goal * k)]), done: v.have >= goal };
    },
    render(v, r) {
      const at = (m) => (m == null ? 'Not at this pace' : m === 0 ? 'Now' : `Age ${Math.floor(v.age + m / 12)}`);
      return top('Your FIRE number', usd(r.goal), r.done ? 'You already have enough for this plan.' : r.never ? 'At this pace you do not reach it. Save more or spend less.' : `You reach it in ${yearsText(r.m)}, at about age ${Math.floor(v.age + r.m / 12)}.`)
        + (r.never || r.done ? '' : chart('Your investments, in today\'s money', 'Year', r.line.map((_, i) => i), [{ name: 'Invested', v: r.line }]))
        + table(['Plan', 'Yearly spending', 'Number', 'When'], r.levels.map(([n, s, g, m]) => [n, usd(s), usd(g), at(m), ...(n === 'Your plan' ? [{ k: 'on' }] : [])]))
        + note(v.have >= r.coast ? `You have passed Coast FIRE. With no more saving, your money could grow to the full number by age ${Math.round(v.old)}.` : `Your Coast FIRE number is ${usd(r.coast)}. With that much invested today, you could stop saving and still reach the full number by age ${Math.round(v.old)}.`);
    },
  },
};

/* ---------- Form helpers, shared by the build and the browser ---------- */
const clamp = (f, n) => Math.min(Math.max(Number.isFinite(n) ? n : 0, f.min ?? 0), f.max ?? 1e9);
export const parseNum = (s) => parseFloat(String(s).replace(/[^0-9.]/g, '')) || 0;
export const showNum = (n) => (n % 1 ? String(n) : n.toLocaleString('en-US'));

/** Reads values. `get(id)` returns the raw text, or undefined to use the default. */
export function readValues(fields, get) {
  const v = {};
  for (const f of fields) {
    if (f.type === 'debts') {
      f.rows.forEach((row, i) => ['n', 'b', 'r', 'm'].forEach((k, j) => {
        const raw = get(`d${i}${k}`) ?? row[j];
        v[`d${i}${k}`] = k === 'n' ? String(raw).slice(0, 40) : clamp({ max: k === 'r' ? 100 : 1e8 }, parseNum(raw));
      }));
    } else if (f.type === 'select' || f.type === 'hidden') v[f.id] = get(f.id) ?? f.val;
    else v[f.id] = clamp(f, parseNum(get(f.id) ?? f.val));
  }
  return v;
}
/** Runs a calculator with some values changed. Used for the worked examples. */
export function run(name, over = {}, opts = {}) {
  const C = CALCS[name], fields = C.fields(opts), v = { ...readValues(fields, () => undefined), ...over };
  return { v, r: C.compute(v), fields };
}

export function fieldHtml(f) {
  const h = f.hint ? `<small id="h-${f.id}">${f.hint}</small>` : '', d = f.hint ? ` aria-describedby="h-${f.id}"` : '';
  if (f.type === 'hidden') return `<input type="hidden" name="${f.id}" value="${f.val}">`;
  if (f.type === 'debts') {
    return `<fieldset class="debts"><legend>${f.label}</legend><div class="drow dh" aria-hidden="true"><span>Name</span><span>Balance</span><span>Rate %</span><span>Minimum</span></div>${f.rows.map((r, i) => `<div class="drow">${[['n', 'name'], ['b', 'balance in dollars'], ['r', 'yearly rate in percent'], ['m', 'minimum monthly payment in dollars']].map(([k, l], j) => `<input name="d${i}${k}" aria-label="Debt ${i + 1} ${l}" autocomplete="off" ${j ? 'inputmode="decimal"' : 'maxlength="40"'} value="${j ? (r[j] ? showNum(r[j]) : '') : r[0]}">`).join('')}</div>`).join('')}</fieldset>`;
  }
  const lab = `<label for="f-${f.id}">${f.label}</label>`;
  if (f.type === 'select') return `<div class="f">${lab}<select id="f-${f.id}" name="${f.id}"${d}>${f.opts.map(([k, t]) => `<option value="${esc(k)}"${k === f.val ? ' selected' : ''}>${t}</option>`).join('')}</select>${h}</div>`;
  const pre = f.type === 'money' ? '<b>$</b>' : '', post = f.type === 'percent' ? '<b>%</b>' : '';
  return `<div class="f">${lab}<span class="in">${pre}<input id="f-${f.id}" name="${f.id}" inputmode="decimal" autocomplete="off" value="${showNum(f.val)}"${d}>${post}</span>${h}</div>`;
}
