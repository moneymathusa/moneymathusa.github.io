// Checks the engine against numbers printed in official documents.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STATES, FED, MD_COUNTIES, YEAR, stateYearNote } from '../src/js/data.js';
import { federalTax, childCredit, fica, selfEmploymentTax, qbiDeduction, stateIncomeTax, statePayroll, paycheck, selfEmployed, estimatedPayments, bracketTax } from '../src/js/engine.js';

const near = (a, b, tol = 0.01, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, expected ${b}`);
const x = (o) => ({ st: 's', kids: 0, agi: 0, fedTaxable: 0, fedTax: 0, fica: 0, k401: 0, health: 0, earned: 0, ...o });

test('IRS Rev. Proc. 2026-35: tax printed at the start of every 2027 bracket', () => {
  const official = {
    s: [[12800, 1280], [52025, 5987], [109125, 18549], [208325, 42357], [264550, 60349], [661375, 199237.75]],
    m: [[25600, 2560], [104050, 11974], [218250, 37098], [416650, 84714], [529100, 120698], [793650, 213290.5]],
    h: [[18250, 1825], [69650, 7993], [109100, 16672], [208300, 40480], [264550, 58480], [661350, 197360]],
  };
  for (const st in official) for (const [ti, tax] of official[st]) near(federalTax(ti, st), tax, 0.01, `${st} ${ti}`);
});

test('IRS Pub. 505 (2026): required annual payment example', () => {
  // "total tax on the 2025 return was $42,581 ... expected tax for 2026 is $71,253 ... 2025 AGI was $180,000"
  const r = estimatedPayments({ expected: 71253, lastTax: 42581, lastAgi: 180000 });
  near(r.now, 64128, 1); near(r.prior, 46839, 1); near(r.required, 46839, 1);
});

test('IRS Form 1040-ES: self-employment tax worksheet, line by line, with the 2027 wage base', () => {
  const profit = 100000, wages = 120000;
  assert.equal(FED.ssBase, 192300); // SSA, Federal Register 2026-21796
  const l3 = profit * .9235, l4 = l3 * .029, l7 = 192300 - wages, l9 = Math.min(l3, l7) * .124;
  const r = selfEmploymentTax(profit, wages);
  near(r.total, l4 + l9); near(r.half, (l4 + l9) / 2);
  assert.equal(selfEmploymentTax(50000, 192300).ss, 0);
  assert.equal(selfEmploymentTax(433).total, 0); // under $400 of net earnings
  assert.ok(selfEmploymentTax(434).total > 0);
});

test('Estimated tax: $1,000 rule and withholding rule', () => {
  assert.equal(estimatedPayments({ expected: 5000, withheld: 4100 }).none, true);
  assert.equal(estimatedPayments({ expected: 5000, withheld: 3900 }).none, false);
  assert.equal(estimatedPayments({ expected: 20000, withheld: 8000, lastTax: 8000 }).none, true);
});

test('Social Security and Medicare', () => {
  near(fica(60000).total, 60000 * .0765);
  near(fica(192300).ss, 11922.6); near(fica(300000).ss, 11922.6);
  near(fica(250000).med, 250000 * .0145 + 50000 * .009);
});

test('Child tax credit phase-out', () => {
  assert.equal(childCredit(2, 100000, 's'), 4600);
  assert.equal(childCredit(1, 210000, 's'), 1800);
  assert.equal(childCredit(1, 200001, 's'), 2250);
  assert.equal(childCredit(1, 300000, 's'), 0);
});

test('Business income deduction: cap, phase-out and $415 minimum (2027)', () => {
  near(qbiDeduction(50000, 100000, 's'), 10000);
  near(qbiDeduction(50000, 20000, 's'), 4000);
  near(qbiDeduction(1100, 30000, 's'), 415);
  near(qbiDeduction(1000, 30000, 's'), 200); // under $1,030 of income: no minimum
  near(qbiDeduction(200000, 245800, 's'), 20000); // halfway through the phase-out
  near(qbiDeduction(200000, 400000, 's'), 415);
});

test('State examples printed in official documents', () => {
  const tax = (code, o) => stateIncomeTax(code, x(o)).tax;
  // Alabama withholding booklet: married, 2 dependents, $850 a week
  const al = stateIncomeTax('AL', x({ st: 'm', kids: 2, agi: 44200, fedTax: 1830 }));
  near(al.taxable, 32370); near(al.tax, 1538.5);
  // Arkansas formula: $25,524 a year, 2 exemptions
  near(tax('AR', { agi: 25524, kids: 1 }), 438, 0.5);
  // California FTB schedule Y: joint, taxable income $125,000
  near(bracketTax(125000, STATES.CA.br.m), 4590, 1);
  // Connecticut CT-1040ES table B
  near(bracketTax(13000, STATES.CT.br.s), 335); near(bracketTax(525000, STATES.CT.br.s), 32998, 1);
  near(bracketTax(22500, STATES.CT.br.m), 513, 1); near(bracketTax(20000, STATES.CT.br.h), 500);
  // Kentucky: $3,270 a month = $104.65
  near(tax('KY', { agi: 3270 * 12 }) / 12, 104.65, 0.01);
  // Missouri: taxable income $12,300 = $398, and $4,000 = $60
  near(bracketTax(12300, STATES.MO.br.s), 398, 1); near(bracketTax(4000, STATES.MO.br.s), 60, 1);
  // Ohio booklet: income after exemptions $68,050 = $1,487
  near(tax('OH', { agi: 68050 + 2150 }), 1487, 0.5);
  // Virginia: taxable $90,000
  near(bracketTax(90000, STATES.VA.br.s), 720 + .0575 * 73000);
  // Vermont head of household schedule Z
  near(bracketTax(175500, STATES.VT.br.h), 9373, 0.5); near(bracketTax(284150, STATES.VT.br.h), 17630, 1);
  // South Carolina: 5.21% minus $966 above $30,000
  near(bracketTax(80000, STATES.SC.br.s), 80000 * .0521 - 966);
  // New Mexico rate table
  near(bracketTax(99950, STATES.NM.br.s), 4356, 0.5); near(bracketTax(99950, STATES.NM.br.m), 4087, 0.5); // the table uses the middle of each $100 row
  // Minnesota: deduction is cut by 80% at the top
  near(stateIncomeTax('MN', x({ agi: 1200000 })).taxable, 1200000 - 15300 * .2);
});

test('New York recapture matches the printed base amounts', () => {
  // Form IT-2105-I tax computation worksheets: recapture base + benefit at full phase-in.
  const br = STATES.NY.br;
  const full = (ti, st) => stateIncomeTax('NY', x({ st, agi: ti + STATES.NY.std[st] })).tax - bracketTax(ti, br[st]);
  near(full(215400, 's'), 567, 1.5); // all income at 5.9%
  near(full(400000, 's'), 567 + 2047, 2);
  near(full(161550, 'm'), 333, 1.5);
  near(full(300000, 'm'), 333 + 807, 2);
  near(full(500000, 'm'), 1140 + 3071, 2);
});

test('State payroll items and caps', () => {
  near(statePayroll('NY', 200000)[0].amount, 451.81); // NY DFS 2027 decision
  near(statePayroll('NJ', 44800)[0].amount, 190.4);
  near(statePayroll('NJ', 300000)[1].amount, 325.09); near(statePayroll('NJ', 300000)[2].amount, 393.53);
  near(statePayroll('RI', 150000)[0].amount, 1100);
});

test('All 50 states and DC: tax is sensible at every income', () => {
  assert.equal(Object.keys(STATES).length, 51);
  for (const [code, S] of Object.entries(STATES)) {
    assert.ok(S.src.length && S.src.every((l) => l[1].startsWith('https://')), `${code} needs a source`);
    for (const st of ['s', 'm', 'h']) {
      let last = -1, lastNet = -1;
      for (let gross = 0; gross <= 1500000; gross += gross < 200000 ? 1000 : 10000) {
        const r = paycheck({ gross, st, state: code });
        assert.ok(Number.isFinite(r.net) && r.state >= 0, `${code} ${st} ${gross}`);
        assert.ok(r.state >= last - 1, `${code} ${st}: tax fell at ${gross} (${last} to ${r.state})`);
        // Above $1 million New York really does take back more than $1 per extra $1 for a short range.
        assert.ok(r.net > lastNet || gross > 1000000, `${code} ${st}: take-home fell at ${gross}`);
        assert.ok(gross === 0 || r.state / gross < .125, `${code} ${st} ${gross}: rate too high`);
        near(r.net + r.taxes + r.k401 + r.health, gross);
        last = r.state; lastNet = r.net;
      }
      const kids = paycheck({ gross: 80000, st, kids: 2, state: code });
      assert.ok(kids.net >= paycheck({ gross: 80000, st, state: code }).net, `${code}: children should not raise tax`);
    }
  }
});

test('Pre-tax rules: 401(k) saves income tax, not Social Security', () => {
  const a = paycheck({ gross: 80000, state: 'TX' }), b = paycheck({ gross: 80000, k401: 10000, state: 'TX' }), c = paycheck({ gross: 80000, health: 10000, state: 'TX' });
  assert.equal(a.ss, b.ss); assert.ok(c.ss < a.ss); assert.ok(b.fedTax < a.fedTax);
  near(paycheck({ gross: 80000, k401: 10000, state: 'PA' }).state, 80000 * .0307);
});

test('Local taxes', () => {
  const md = paycheck({ gross: 80000, state: 'MD', county: 'Howard' });
  near(md.local, md.stateTaxable * .032);
  assert.equal(Object.keys(MD_COUNTIES).length, 24);
  assert.ok(paycheck({ gross: 80000, state: 'NY', city: 'nyc' }).local > 2000);
  near(paycheck({ gross: 80000, state: 'OH', localRate: .025 }).local, 2000);
});

test('Self-employed total adds up', () => {
  const r = selfEmployed({ profit: 80000 });
  near(r.se.total, 80000 * .9235 * .153);
  near(r.agi, 80000 - r.se.half);
  near(r.fedTaxable, (r.agi - FED.std.s) * .8, 0.01); // 20% deduction is capped by taxable income here
  near(selfEmployed({ profit: 300000 }).addMed, (300000 * .9235 - 200000) * .009);
});

test('2027 limits from IRS Notice 2026-66 and the year shown for each state', () => {
  assert.equal(YEAR, 2027);
  assert.deepEqual([FED.k401, FED.k401Catch50, FED.k401Catch60, FED.ira, FED.iraCatch50], [25500, 8500, 11750, 7500, 1100]);
  assert.deepEqual(FED.std, { s: 16600, m: 33200, h: 24925 });
  assert.equal(stateYearNote('TX'), '');
  assert.equal(stateYearNote('MS'), '');
  assert.match(stateYearNote('NC'), /2026 numbers/);
  assert.match(stateYearNote('NJ'), /payroll charges use 2026 rates/);
  near(statePayroll('WA', 300000)[0].amount, 192300 * .008484);
});
