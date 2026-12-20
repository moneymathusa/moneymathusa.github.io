import test from 'node:test';
import assert from 'node:assert/strict';
import { CALCS, run, payoff, payment, loanFor } from '../src/js/calcs.js';
import { STATES } from '../src/js/data.js';

const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `got ${a}, expected ${b}`);

test('loan math: payment and loan are opposites', () => {
  near(payment(200000, .06, 360), 1199.10, .01); // standard textbook value
  near(loanFor(payment(25000, .08, 60), .08, 60), 25000, .01);
  near(payment(12000, 0, 12), 1000, .001);
});

test('debt payoff: one debt matches the loan formula, avalanche never costs more', () => {
  const p = payment(10000, .12, 24), one = payoff([{ name: 'a', bal: 10000, apr: .12, min: p }], 0, 'avalanche');
  assert.ok(one.months === 24 || one.months === 25); near(one.interest, p * 24 - 10000, 1);
  const debts = [{ name: 'a', bal: 900, apr: .1, min: 30 }, { name: 'b', bal: 5000, apr: .28, min: 150 }, { name: 'c', bal: 3000, apr: .2, min: 90 }];
  const a = payoff(debts, 200, 'avalanche'), s = payoff(debts, 200, 'snowball');
  assert.ok(a.interest < s.interest); assert.equal(s.done[0][0], 'a');
  assert.equal(payoff([{ name: 'x', bal: 10000, apr: .3, min: 100 }], 0, 'snowball').never, true);
});

test('401(k): match and IRS limit', () => {
  const { r } = run('k401', { age: 66, retire: 67, salary: 100000, bal: 0, rate: 6, match: 50, upto: 6, ret: 0 });
  near(r.own, 6000); near(r.emp, 3000); near(r.bal, 9000);
  near(run('k401', { age: 30, retire: 31, salary: 500000, rate: 50, bal: 0, match: 0, ret: 0 }).r.bal, 25500); // IRS Notice 2026-66
  near(run('k401', { age: 61, retire: 62, salary: 500000, rate: 50, bal: 0, match: 0, ret: 0 }).r.bal, 37250); // $25,500 + $11,750 at ages 60-63
});

test('IRA: equal tax rates and no side account drag give equal results', () => {
  const { r } = run('ira', { income: 70000, plan: 'n', later: 22, ret: 0 });
  near(r.now, .22, 1e-9); near(r.rothEnd, r.tradEnd, .01);
  assert.equal(run('ira', { income: 175000 }).r.roth, 0);
  assert.equal(run('ira', { income: 88000 }).r.ded, .5);
});

test('FIRE number and time', () => {
  const { r } = run('fire', { spend: 40000, wr: 4, have: 0, save: 1000, real: 0, other: 0 });
  assert.equal(r.goal, 1000000); assert.equal(r.m, 1000);
});

test('car: price, tax and loan add up', () => {
  const { r, v } = run('car');
  near(r.price * 1.07, r.loan + v.down + v.trade);
});

test('rent vs buy: with no growth and no costs, owner only loses interest', () => {
  const z = { price: 100000, down: 20, rate: 0, rent: 0, years: 5, ptax: 0, ins: 0, fix: 0, hoa: 0, pmi: 0, buyc: 0, sellc: 0, up: 0, rup: 0, inv: 0, term: 30 };
  const { r } = run('rentbuy', z);
  near(r.buy[4], r.ren[4], .01);
});

test('every calculator renders with default, zero and huge inputs', () => {
  const bad = /NaN|undefined|Infinity/;
  for (const [name, C] of Object.entries(CALCS)) {
    const states = name === 'paycheck' ? Object.keys(STATES) : [null];
    for (const s of states) {
      const opts = s ? { state: s } : {}, { v, fields } = run(name, {}, opts);
      const all = (n) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'number' ? Math.max(fields.find((f) => f.id === k)?.min ?? 0, Math.min(n, fields.find((f) => f.id === k)?.max ?? 1e9)) : x]));
      for (const vals of [v, all(0), all(1e7)]) {
        const html = C.render(vals, C.compute(vals));
        assert.ok(!bad.test(html), `${name} ${s || ''}: ${html.match(bad)} ${JSON.stringify(vals).slice(0, 200)}`);
      }
    }
  }
});
