// Text for the 10 calculator pages. Example numbers are worked out by the calculators themselves.
import { run, usd, usd2, pct, yearsText, payment } from '../js/calcs.js';
import { FED, FED_SRC, YEAR as Y, STATES } from '../js/data.js';
import { paycheck, selfEmploymentTax, fica } from '../js/engine.js';

const ex = (title, body) => ({ title, body });
const CFPB = (t, u) => [t, 'https://www.consumerfinance.gov/' + u];

/* ---- worked examples ---- */
const pc = (gross, state, o = {}) => paycheck({ gross, state, ...o });
const tx = pc(60000, 'TX'), ca = pc(60000, 'CA'), k = pc(60000, 'TX', { k401: 6000 }), fam = pc(95000, 'GA', { st: 'm', kids: 2 });
const se1 = run('selfemployed', { profit: 40000, state: 'TX' }).r, se2 = run('selfemployed', { profit: 15000, wages: 60000, state: 'OH' }).r, se3 = run('selfemployed', { profit: 120000, st: 'm', kids: 1, state: 'CA' }).r;
const q1 = run('quarterly', { profit: 50000, state: 'TX' }).r, q2 = run('quarterly', { profit: 90000, lastTax: 9000, lastAgi: 60000, state: 'CO' }).r, q3 = run('quarterly', { profit: 12000, wages: 70000, withheld: 7500, state: 'PA' }).r;
const d1 = run('debt').r, debtOne = (extra) => run('debt', { d0n: 'Card', d0b: 6000, d0r: 24, d0m: 180, d1b: 0, d2b: 0, extra }).r.a, o0 = debtOne(0), o1 = debtOne(100);
const r1 = run('k401', { age: 25, salary: 50000, bal: 0, rate: 6 }).r, r2 = run('k401', { age: 35, salary: 50000, bal: 0, rate: 6 }).r, r3 = run('k401', { age: 30, salary: 70000, bal: 0, rate: 3 }).r, r4 = run('k401', { age: 30, salary: 70000, bal: 0, rate: 6 }).r;
const i1 = run('ira', { income: 40000, later: 12 }), i2 = run('ira', { income: 130000, plan: 'n', later: 12 }), i3 = run('ira', { income: 130000, plan: 'y', later: 12 });
const b1 = run('rentbuy', { years: 3 }).r, b2 = run('rentbuy', { years: 10, rent: 2600 }).r, b3 = run('rentbuy', { years: 10, rent: 1500 }).r;
const c1 = run('car', { income: 3500 }).r, c2 = run('car', { income: 5500, down: 6000 }).r, c10 = payment(25000, .05, 60), c11 = payment(25000, .12, 60);
const h1 = run('hourly', { rate: 18, state: 'FL' }).r, h2 = run('hourly', { rate: 32, state: 'NY' }).r, h3 = run('hourly', { rate: 22, ot: 10, state: 'OH' }).r;
const f1 = run('fire', { spend: 30000, have: 0, save: 1500 }).r, f2 = run('fire', { spend: 60000, have: 150000, save: 3000 }).r, f3 = run('fire', { spend: 40000, wr: 3.5 }).r;

export const PAGES = [
  {
    calc: 'paycheck', slug: 'paycheck-calculator', nav: 'Paycheck', name: 'Paycheck calculator', card: 'See your take-home pay in any state.',
    title: `Paycheck Calculator ${Y}: Take-Home Pay After Tax by State`,
    desc: `Free ${Y} paycheck calculator for all 50 states and D.C. See your take-home pay after federal tax, Social Security, Medicare and state tax.`,
    h1: `Paycheck calculator ${Y}`, lead: 'Type your pay and pick your state. You see what reaches your bank account, and where the rest goes.',
    body: `
<h2>How your take-home pay is worked out</h2>
<p>Your employer takes several things from your pay before you get it. They come out in this order:</p>
<ol class="plain">
<li><b>Health insurance.</b> Most workplace plans come out before any tax, so they lower all your taxes.</li>
<li><b>401(k) savings.</b> These lower your income tax, but not Social Security and Medicare.</li>
<li><b>Social Security and Medicare.</b> You pay ${pct(FED.ssRate)} for Social Security on pay up to ${usd(FED.ssBase)}, and ${pct(FED.medRate, 2)} for Medicare on all pay. Pay over $200,000 has 0.9% more.</li>
<li><b>Federal income tax.</b> You first subtract the standard deduction, ${usd(FED.std.s)} if you are single in ${Y}. The rest is taxed in steps, from 10% to 37%.</li>
<li><b>State and local tax.</b> Nine states do not tax pay. The others each have their own rules, and we use each state's own ${Y} numbers.</li>
</ol>
<p>The calculator works out your tax for the full year, then divides it by your number of paychecks. A real pay stub can differ by a few dollars, because payroll software uses withholding tables and your Form W-4.</p>
<h2>Moving up a tax bracket never lowers your pay</h2>
<p>Only the part of your income inside a bracket is taxed at that rate. If you are single and earn one dollar more than the 12% bracket allows, only that one dollar is taxed at 22%. Your other pay is taxed as before.</p>`,
    examples: [
      ex('Single, $60,000, Texas or California', `In Texas you take home ${usd(tx.net)} a year. In California the same salary leaves ${usd(ca.net)}. The ${usd(tx.net - ca.net)} gap is California income tax (${usd(ca.state)}) and SDI (${usd(ca.payTotal)}).`),
      ex('The same person saves 10% in a 401(k)', `Savings of $6,000 lower the Texas paycheck by only ${usd(tx.net - k.net)} a year, not $6,000. The other ${usd(6000 - tx.net + k.net)} would have gone to federal income tax.`),
      ex('Married with two children, $95,000, Georgia', `Federal income tax is ${usd(fam.fedTax)}, after ${usd(4400)} of child tax credits. Georgia takes ${usd(fam.state)}. The family keeps ${usd(fam.net)}, which is ${pct(fam.net / fam.gross, 0)} of the salary.`),
    ],
    faq: [
      ['Why does my real paycheck look different?', 'Common reasons are extra withholding on your W-4, a second job, a local tax, a bonus, dental or life insurance, or a 401(k) loan. Compare each line on your pay stub with the table to find the gap.'],
      ['Which states do not tax pay?', 'Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington and Wyoming. Alaska and Washington still take small payroll charges.'],
      ['Are tips and overtime tax-free now?', `Not fully. For ${Y}, many workers can deduct up to $25,000 of tips and up to $12,500 of overtime premium pay ($25,000 for couples) on their federal return, with income limits. Social Security and Medicare still apply. This calculator does not include these deductions, so your real federal tax may be lower.`],
      ['My spouse works too. What do I do?', 'This calculator treats the pay you type as the only income in the home. With two incomes, add both salaries together to see the yearly tax for the couple.'],
    ],
    rel: ['hourly', 'k401', 'car', 'quarterly'], slot: 'budget', src: [FED_SRC.brackets, FED_SRC.ss, FED_SRC.es, FED_SRC.p505, FED_SRC.ctc],
  },
  {
    calc: 'selfemployed', slug: 'self-employment-tax-calculator', nav: 'Self-employed', name: 'Self-employment tax calculator', card: 'Work out 1099 tax on freelance or gig income.',
    title: `Self-Employment Tax Calculator ${Y} (1099 Income)`,
    desc: `Work out your ${Y} self-employment tax and income tax on 1099, freelance or gig income. Includes the 15.3% rate, QBI deduction and state tax.`,
    h1: `Self-employment tax calculator ${Y}`, lead: 'For freelancers, gig workers and anyone with 1099 income. Type your profit to see the tax you need to save for.',
    body: `
<h2>What self-employment tax is</h2>
<p>Employees pay half of Social Security and Medicare, and the employer pays the other half. When you work for yourself, you are both. So you pay both halves: 12.4% for Social Security plus 2.9% for Medicare, or 15.3%.</p>
<p>You do not pay it on every dollar. The IRS uses 92.35% of your profit, to copy the break that employees get. The Social Security part stops when your job pay and business income together reach ${usd(FED.ssBase)} in ${Y}.</p>
<h2>Three things that lower your income tax</h2>
<ul>
<li><b>Half of your self-employment tax</b> comes off your income.</li>
<li><b>The standard deduction</b> still applies: ${usd(FED.std.s)} for a single person in ${Y}.</li>
<li><b>The business income deduction (QBI)</b> takes off up to 20% of your profit. It starts to shrink when taxable income passes ${usd(FED.qbi.start.s)}, or ${usd(FED.qbi.start.m)} for couples filing together.</li>
</ul>
<h2>Profit matters, not the total on your 1099</h2>
<p>Subtract your business costs first: software, supplies, work miles, payment fees, and a home office if you use part of your home only for work. Tax is charged on what is left. A $100 cost often saves a freelancer $25 to $35 in tax, so keep receipts.</p>`,
    examples: [
      ex('Full-time freelancer, $40,000 profit, Texas', `Self-employment tax is ${usd(se1.se.total)}. Federal income tax is ${usd(se1.fedTax)}. The total, ${usd(se1.federal)}, is ${pct(se1.federal / 40000)} of profit.`),
      ex('A job and a side business, Ohio', `You earn $60,000 at work and $15,000 on the side. The side income adds ${usd(se2.se.total)} of self-employment tax. Your employer does not withhold for it, so you must save for it yourself.`),
      ex('Married with one child, $120,000 profit, California', `Self-employment tax is ${usd(se3.se.total)}, more than the federal income tax of ${usd(se3.fedTax)}. California adds ${usd(se3.state)}. The QBI deduction removes ${usd(se3.qbi)} from taxable income.`),
    ],
    faq: [
      ['How much should I save from each 1099 payment?', 'Run the calculator, then divide the total tax by your profit. Many people with no other income land between 20% and 30%. Move that share to a separate savings account each time you are paid.'],
      ['Do I pay if I only made a little?', 'You owe self-employment tax when net earnings are $400 or more. That is about $434 of profit. You still report smaller amounts as income.'],
      ['Do I get a 1099 for everything?', 'No. You must report all your income, even when a customer or app does not send a form.'],
      ['Is an LLC taxed differently?', 'A one-person LLC normally pays the same tax as a freelancer. The IRS treats it as the same thing unless you choose another tax type.'],
    ],
    rel: ['quarterly', 'ira', 'paycheck', 'hourly'], slot: 'tax', src: [FED_SRC.es, FED_SRC.brackets, FED_SRC.ss, ['IRS: Self-employment tax', 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes']],
    limits: ['We assume you have no employees and your business is the kind that qualifies for the QBI deduction. Above the income limit the real deduction depends on your type of work.', 'State tax starts from income before the QBI deduction. A few states allow that deduction, so tax there may be a little lower.', 'City taxes are not included.'],
  },
  {
    calc: 'quarterly', slug: 'quarterly-estimated-tax-calculator', nav: 'Quarterly tax', name: 'Quarterly estimated tax calculator', card: 'Find what to pay the IRS each quarter, and when.',
    title: `Quarterly Estimated Tax Calculator ${Y} with Due Dates`,
    desc: `Find your ${Y} estimated tax payments for Form 1040-ES. See each due date, the safe harbor rule and how to avoid an IRS penalty.`,
    h1: `Quarterly estimated tax calculator ${Y}`, lead: 'If no employer takes tax from your income, the IRS expects payments four times a year. See how much, and when.',
    body: `
<h2>Who has to pay every quarter</h2>
<p>You usually need to pay when you expect to owe $1,000 or more after the tax taken from any job. This is common for freelancers, landlords and people with a side business.</p>
<h2>The safe harbor rule</h2>
<p>You avoid the penalty if your payments and withholding reach the <b>smaller</b> of these two amounts:</p>
<ul><li>90% of the tax you will owe for ${Y}, or</li><li>100% of the total tax on your ${Y - 1} return. This becomes 110% if your ${Y - 1} adjusted gross income was over $150,000.</li></ul>
<p>The second one is useful when your income is growing. You already know last year's number, so there is no guessing. But you may still owe money when you file. Keep saving for it.</p>
<h2>The quarters are not equal</h2>
<p>The IRS "quarters" cover three, two, three and four months. The second payment comes only two months after the first. Many new freelancers miss it.</p>
<h2>How to pay</h2>
<p>You can pay free on the IRS website with Direct Pay from a bank account. Choose "Estimated tax" and the right year. You can also mail a check with a voucher from Form 1040-ES.</p>`,
    examples: [
      ex('First-year freelancer, $50,000 profit, Texas', `Total federal tax is about ${usd(q1.r.federal)}. 90% of that is ${usd(q1.e.required)}, so each payment is ${usd(Math.ceil(q1.e.each))}.`),
      ex('Income is growing: $90,000 this year', `Federal tax this year is about ${usd(q2.r.federal)}. But last year's tax was $9,000 and income was under $150,000. Four payments of ${usd(q2.e.each)} avoid the penalty. You would still owe about ${usd(q2.r.federal - 9000)} when you file.`),
      ex('A job plus a $12,000 side business', `With $70,000 of wages and $7,500 withheld, total federal tax is ${usd(q3.r.federal)}. You need ${usd(Math.ceil(q3.e.each))} each quarter. You could also ask your employer to take more from your check instead.`),
    ],
    faq: [
      ['What if I miss a due date?', 'Pay as soon as you can. The penalty works like interest and grows each day until you pay, so a late payment is better than none.'],
      ['My income goes up and down. Do I have to pay equal amounts?', 'No. You can pay based on what you earned in each period. This is called the annualized income method, and you show it on Form 2210 when you file.'],
      ['Can I pay everything at once?', `Yes. You can pay the full year by the first due date, ${FED.estDue[0]}.`],
      ['Can I skip the January payment?', 'Yes, if you file your return and pay all the tax you owe by January 31, 2028.'],
      ['Do states want quarterly payments too?', 'Most states with an income tax do, and many use the same dates. Check your state\'s website, because the minimum amounts are different.'],
    ],
    rel: ['selfemployed', 'paycheck', 'ira', 'fire'], slot: 'tax', src: [FED_SRC.es, FED_SRC.p505, FED_SRC.brackets],
    limits: ['The special rule for farmers and fishermen is not included.', 'We count only your job, your business and the child tax credit. Other income and credits change the result.'],
  },
  {
    calc: 'debt', slug: 'debt-payoff-calculator', nav: 'Debt payoff', name: 'Debt payoff calculator', card: 'Compare the snowball and avalanche plans.',
    title: 'Debt Snowball vs Avalanche Calculator (Free)',
    desc: 'Type your debts and compare the snowball and avalanche plans. See your debt-free date, the interest you pay and the order to clear each debt.',
    h1: 'Debt payoff calculator: snowball vs avalanche', lead: 'Type up to five debts. See which plan clears them faster and how much interest you save.',
    body: `
<h2>Two plans, one difference</h2>
<p>In both plans you pay the minimum on every debt, then put all extra money on one debt. When that debt is gone, its payment moves to the next one. Only the order is different.</p>
<ul><li><b>Avalanche:</b> highest interest rate first. It always costs the least.</li><li><b>Snowball:</b> smallest balance first. You finish the first debt sooner, which helps many people keep going.</li></ul>
<h2>How to choose</h2>
<p>Look at the interest line in the result. If avalanche saves you a few dollars, choose the plan that feels better. If it saves hundreds, avalanche is worth the wait. The worst plan is to stop, so pick the one you will follow.</p>
<h2>Small extra payments do a lot</h2>
<p>On a credit card, most of the minimum payment goes to interest. Extra money goes straight to the balance. Change the extra amount by $50 and watch the date move.</p>`,
    examples: [
      ex('Three debts and $200 extra', `This is the example already in the calculator. Avalanche takes ${yearsText(d1.a.months)} and costs ${usd(d1.a.interest)} in interest. Snowball costs ${usd(d1.s.interest)}. But snowball clears its first debt in month ${d1.s.done[0][1]}, and avalanche in month ${d1.a.done[0][1]}.`),
      ex('One $6,000 card at 24%', `Paying $180 a month takes ${yearsText(o0.months)} and costs ${usd(o0.interest)} in interest. Paying $280 a month takes ${yearsText(o1.months)} and costs ${usd(o1.interest)}. The extra $100 a month saves ${usd(o0.interest - o1.interest)}.`),
    ],
    faq: [
      ['Should I save money or pay debt first?', 'Many people keep a small emergency fund first, so a car repair does not go back on a card. After that, high-interest debt usually comes before extra saving. An employer 401(k) match is a good exception.'],
      ['What if my minimum payment changes?', 'Credit card minimums fall as the balance falls. The calculator keeps your payment the same, which clears the debt faster. Try to do that in real life too.'],
      ['Does paying off debt hurt my credit score?', 'Usually it helps, because you use less of your credit limit. A score can dip a little when you close an old account. That does not mean you should keep the debt.'],
      ['Should I pay a company to settle my debts?', 'Be careful. Some charge high fees and can damage your credit. A nonprofit credit counselor is often a safer first step. The CFPB link below explains how to find one.'],
    ],
    rel: ['paycheck', 'car', 'rentbuy', 'k401'], slot: 'debt', src: [CFPB('CFPB: How to reduce your debt', 'archive/blog/how-reduce-your-debt/'), CFPB('CFPB: What is credit counseling?', 'ask-cfpb/what-is-credit-counseling-en-1451/')], noTax: 1,
    limits: ['Interest is added once a month. Cards add it daily, so real interest is slightly higher.', 'We assume no new spending, no late fees and no rate changes.'],
  },
  {
    calc: 'k401', slug: '401k-calculator', nav: '401(k)', name: '401(k) calculator', card: 'See your savings grow with an employer match.',
    title: `401(k) Calculator ${Y} with Employer Match`,
    desc: `See what your 401(k) could be worth when you retire. Includes your employer match, yearly raises, inflation and the ${Y} IRS limits.`,
    h1: '401(k) calculator with employer match', lead: 'See your balance at retirement, how much comes from your employer, and what it is worth in today\'s money.',
    body: `
<h2>Start with the match</h2>
<p>A common offer is "50% of the first 6%". If you save 6% of your pay, your employer adds another 3%. That is an instant 50% gain, before any growth. If you save less than 6%, you leave part of it behind.</p>
<h2>${Y} limits</h2>
<ul><li>You can save up to <b>${usd(FED.k401)}</b> of your own pay.</li><li>From age 50 you can add ${usd(FED.k401Catch50)} more.</li><li>From age 60 to 63 the extra amount is ${usd(FED.k401Catch60)} instead, if your plan allows it.</li></ul>
<p>The employer match does not count toward these limits.</p>
<h2>Read the "today's money" number</h2>
<p>A million dollars in 35 years will not buy what it buys now. The second number in the result removes inflation, so it is the fair one to use when you plan.</p>
<h2>Check the vesting rule</h2>
<p>Your own savings are always yours. The match may become yours only after some years of work. If you plan to change jobs, look for "vesting" in your plan papers.</p>`,
    examples: [
      ex('Start at 25 or at 35', `Both people earn $50,000 and save 6% with a 50% match until 67. The one who starts at 25 ends with ${usd(r1.bal)}. The one who starts at 35 ends with ${usd(r2.bal)}. Ten more years of saving is worth ${usd(r1.bal - r2.bal)}.`),
      ex('Missing half the match', `At 30, with $70,000 of pay, you save 3% and end with ${usd(r3.bal)}. At 6% you end with ${usd(r4.bal)}. Your saving doubles, and so does the employer money, from ${usd(r3.emp)} to ${usd(r4.emp)}.`),
      ex('What it costs your paycheck', `On $60,000 in Texas, saving 10% lowers your take-home pay by ${usd((tx.net - k.net) / 26)} every two weeks, while ${usd2(6000 / 26)} goes into your account.`),
    ],
    faq: [
      ['What growth rate should I use?', 'Nobody knows the future. The calculator starts at 6%. Try 4% for a careful plan and 8% for a hopeful one, and plan for the careful one.'],
      ['Should I choose a Roth 401(k)?', 'A Roth 401(k) is taxed now and tax-free later. It helps most when you expect a higher tax rate in retirement. The balance here is before tax, so it fits both types.'],
      ['What happens if I save too much?', 'Payroll normally stops you at the limit. If you had two jobs in one year, add both amounts yourself. Ask the plan to return any extra before the tax deadline.'],
      ['Can I take the money out early?', 'Usually you pay income tax and a 10% penalty before age 59½. There are some exceptions.'],
    ],
    rel: ['ira', 'fire', 'paycheck', 'debt'], slot: 'invest', src: [FED_SRC.retire, ['IRS: 401(k) plans', 'https://www.irs.gov/retirement-plans/401k-plans']],
    limits: ['Growth is the same every year in this calculator. Real markets go up and down.', 'Plan fees are not included. Lower the growth rate by your fee to see the effect.'],
  },
  {
    calc: 'ira', slug: 'roth-vs-traditional-ira-calculator', nav: 'Roth or traditional IRA', name: 'Roth vs traditional IRA calculator', card: 'Find which IRA leaves you more after tax.',
    title: `Roth vs Traditional IRA Calculator ${Y}`,
    desc: `Compare a Roth IRA and a traditional IRA after tax. Includes ${Y} contribution limits, income limits and your tax rate now and later.`,
    h1: 'Roth vs traditional IRA calculator', lead: 'Pay tax now or pay tax later? See which account leaves you more to spend, and if your income allows it.',
    body: `
<h2>The one question that matters</h2>
<p>With a Roth IRA you pay tax now, and the money comes out tax-free in retirement. With a traditional IRA you may skip the tax now, and you pay when you take money out. So compare two tax rates: yours today and yours in retirement.</p>
<ul><li>Lower rate today? <b>Roth</b> usually wins.</li><li>Lower rate in retirement? <b>Traditional</b> usually wins, if you invest the tax you save.</li><li>Same rate? They end close together, and Roth is more flexible.</li></ul>
<h2>${Y} limits</h2>
<p>You can put in up to ${usd(FED.ira)} across all your IRAs, or ${usd(FED.ira + FED.iraCatch50)} from age 50. You need at least that much income from work.</p>
<div class="scroll"><table><thead><tr><th scope="col">Income where the limit starts to shrink, and where it ends</th><th scope="col">Single</th><th scope="col">Married together</th></tr></thead><tbody>
<tr><th scope="row">Roth IRA contribution</th>${['s', 'm'].map((s) => `<td>${FED.rothPhase[s].map(usd).join(' to ')}</td>`).join('')}</tr>
<tr><th scope="row">Traditional IRA deduction, with a plan at work</th>${['s', 'm'].map((s) => `<td>${FED.iraPlanPhase[s].map(usd).join(' to ')}</td>`).join('')}</tr></tbody></table></div>
<p>If only your spouse has a plan at work, your deduction shrinks between ${usd(FED.iraSpousePhase[0])} and ${usd(FED.iraSpousePhase[1])} of joint income.</p>
<h2>The mistake that makes traditional look worse</h2>
<p>A traditional IRA only keeps up if the tax you save each year is invested too. Many people spend that refund. Open "More options" and switch that choice to see how much it changes.</p>`,
    examples: [
      ex('$40,000 income, 12% now and 12% later', `Saving $5,000 a year from 32 to 67, the Roth ends with ${usd(i1.r.rothEnd)} and the traditional with ${usd(i1.r.tradEnd)}. The gap is small. It comes from tax on the invested savings.`),
      ex('$130,000 income, no plan at work', `Your rate is ${pct(i2.r.now, 0)} now and you expect 12% later. The traditional IRA ends with ${usd(i2.r.tradEnd)} and the Roth with ${usd(i2.r.rothEnd)}.`),
      ex('$130,000 income with a plan at work', `Now the traditional IRA gives no deduction, because income is above $91,000. It ends with ${usd(i3.r.tradEnd)}, while the Roth ends with ${usd(i3.r.rothEnd)}. The Roth is the clear choice.`),
    ],
    faq: [
      ['Can I have both?', `Yes. The yearly limit of ${usd(FED.ira)} covers both together. Having both lets you choose which one to take money from later.`],
      ['Can I take money out of a Roth IRA early?', 'You can take out the money you put in at any time, with no tax or penalty. The growth is different: it normally has to stay until age 59½ and for at least five years.'],
      ['What if I earn too much for a Roth IRA?', 'Some people put after-tax money in a traditional IRA and then convert it. This is often called a backdoor Roth. It has tax traps if you already have other IRA money, so ask a tax professional first.'],
      ['When is the deadline?', `You can put in money for ${Y} until the tax filing deadline in April ${Y + 1}.`],
    ],
    rel: ['k401', 'fire', 'selfemployed', 'paycheck'], slot: 'invest', src: [FED_SRC.retire, FED_SRC.brackets, ['IRS Publication 590-A', 'https://www.irs.gov/publications/p590a']],
    limits: ['We use one tax rate for retirement and one growth rate for all years.', 'Growth on the invested tax savings is taxed once, at 15%, when you retire.', 'Income limits in this tool are a close estimate. The IRS worksheet rounds in steps.'],
  },
  {
    calc: 'rentbuy', slug: 'rent-vs-buy-calculator', nav: 'Rent or buy', name: 'Rent vs buy calculator', card: 'See when buying a home beats renting.',
    title: 'Rent vs Buy Calculator: When Does Buying Win?',
    desc: 'Compare renting and buying a home year by year. Includes the mortgage, property tax, repairs, selling costs and growth on your down payment.',
    h1: 'Rent vs buy calculator', lead: 'See which choice leaves you richer, and how many years you must stay before buying wins.',
    body: `
<h2>How a fair comparison works</h2>
<p>A mortgage payment and a rent payment are not the same thing. Part of the mortgage builds wealth. But owners also pay property tax, insurance, repairs and big selling costs. And a renter can invest the down payment.</p>
<p>So we follow two people with the same money. One buys. The other rents and invests the down payment. Each month, the person with the lower cost invests the difference. At the end we compare what they own.</p>
<h2>Time is the biggest factor</h2>
<p>Buying and selling a home can cost close to 10% of its price. In the early years, most of your mortgage payment is interest. So moving after two or three years often makes buying the more expensive choice.</p>
<h2>Numbers to check before you trust the answer</h2>
<ul><li><b>Property tax</b> is very different from place to place. Look at a real listing.</li><li><b>Repairs</b> at 1% of the price each year is a common guess. Old homes need more.</li><li><b>Home price growth</b> is a guess. Try 0% and see if you could live with that result.</li></ul>`,
    examples: [
      ex('You stay 3 years', `With a $350,000 home and $1,900 rent, the renter is ahead by ${usd(b1.ren[2] - b1.buy[2])} after three years. The costs to buy and sell take more than the home gains.`),
      ex('Rent is high: $2,600', `For the same home, higher rent changes the answer. Buying starts to win after ${b2.even} years, and after ten years the owner is ahead by ${usd(b2.buy[9] - b2.ren[9])}.`),
      ex('Rent is low: $1,500', `${b3.even ? `Buying now needs ${b3.even} years to win` : 'Buying does not win within 30 years'}. After ten years the renter is ahead by ${usd(b3.ren[9] - b3.buy[9])}. Cheap rent is worth a lot.`),
    ],
    faq: [
      ['Does this include the mortgage interest deduction?', 'No. Most households take the standard deduction, so they get no extra tax benefit from mortgage interest. If you itemize, buying is a little better than shown.'],
      ['Is renting throwing money away?', 'No. Rent buys you a place to live. Owners also spend money they never get back: interest, property tax, insurance and repairs. Compare those costs with rent, not the full mortgage payment.'],
      ['How much down payment do I need?', 'Some loans need 3% to 5%, and 20% usually avoids mortgage insurance. The calculator adds that insurance when you owe more than 80% of the price.'],
      ['What mortgage rate should I type?', 'Use a real offer. Ask two or three lenders on the same day, because rates and fees differ.'],
    ],
    rel: ['car', 'debt', 'fire', 'paycheck'], slot: 'home', src: [CFPB('CFPB: Buying a house', 'owning-a-home/'), CFPB('CFPB: What is private mortgage insurance?', 'ask-cfpb/what-is-private-mortgage-insurance-en-122/')], noTax: 1,
    limits: ['The starting numbers are examples, not market data. Change them to match your home and city.', 'Income tax effects and tax on home sale profit are not included.', 'We assume you keep the same mortgage the whole time.'],
  },
  {
    calc: 'car', slug: 'car-affordability-calculator', nav: 'Car budget', name: 'Car affordability calculator', card: 'Find the car price that fits your pay.',
    title: 'How Much Car Can I Afford? Auto Loan Calculator',
    desc: 'Find the car price that fits your take-home pay. See the loan amount, total interest and how 36, 48, 60 and 72 month loans compare.',
    h1: 'How much car can I afford?', lead: 'Start from your take-home pay, not from the sticker price. See the car price and the interest behind the payment.',
    body: `
<h2>Work from pay to price</h2>
<p>Car sellers often ask "what monthly payment do you want?". A longer loan can make almost any car fit that payment, while you pay much more in total. This calculator goes the other way. You choose a safe share of your pay, and it finds the price.</p>
<h2>Do not forget the other costs</h2>
<p>Insurance, fuel, repairs, parking and registration come on top. Ask for an insurance quote before you buy, because two cars with the same price can cost very different amounts to insure. Keep all car costs under about 20% of your take-home pay if you can.</p>
<h2>Short loans cost less</h2>
<p>Look at the table of loan lengths in the result. A seven-year loan lets you buy a more expensive car with the same payment, but you pay far more interest. You can also owe more than the car is worth for years.</p>`,
    examples: [
      ex('$3,500 a month take-home', `10% is $350 a month. With $3,000 down and a five-year loan at 8%, the price is about ${usd(c1.price)}.`),
      ex('$5,500 a month and $6,000 down', `A $550 payment supports a price of about ${usd(c2.price)}. Over five years you pay ${usd(c2.interest)} in interest.`),
      ex('Why your credit score matters', `A $25,000 loan for five years costs ${usd(c10)} a month at 5% and ${usd(c11)} at 12%. That is ${usd((c11 - c10) * 60)} more for the same car.`),
    ],
    faq: [
      ['Should I use the dealer\'s loan?', 'Get an offer from a bank or credit union first. Then ask the dealer to beat it. Compare the APR and the number of months, not only the payment.'],
      ['Is car loan interest tax-deductible?', `For some people, yes. In ${Y} you may deduct up to $10,000 of interest on a qualifying vehicle bought new after 2024 for personal use. It shrinks above $100,000 of income, or $200,000 for couples. The vehicle must meet IRS rules.`],
      ['Is it better to pay cash?', 'Cash means no interest. But keep an emergency fund. Using all your savings for a car can push the next surprise onto a credit card.'],
      ['What about leasing?', 'A lease payment is lower because you only pay for the years you drive it, and you own nothing at the end. This calculator is for loans.'],
    ],
    rel: ['paycheck', 'debt', 'rentbuy', 'hourly'], slot: 'car', src: [CFPB('CFPB: Auto loans', 'consumer-tools/auto-loans/'), FED_SRC.p505], noTax: 1,
    limits: ['The share of income is a rule of thumb. Lenders use their own rules.', 'Some states tax the full price and some subtract your trade-in. We tax the full price.'],
  },
  {
    calc: 'hourly', slug: 'hourly-to-salary-calculator', nav: 'Hourly to salary', name: 'Hourly to salary calculator', card: 'Turn an hourly wage into yearly pay after tax.',
    title: `Hourly to Salary Calculator ${Y} (Before and After Tax)`,
    desc: `Turn an hourly wage into weekly, monthly and yearly pay, before and after tax, for any state in ${Y}. Includes overtime.`,
    h1: `Hourly to salary calculator ${Y}`, lead: 'See your yearly pay before and after tax, and what one hour of work really leaves you.',
    body: `
<h2>The quick way</h2>
<p>For a full-time job, double your hourly rate and add three zeros. $25 an hour is about $50,000 a year. The exact number is $52,000, because 40 hours times 52 weeks is 2,080 hours.</p>
<h2>Count only the weeks you are paid</h2>
<p>With paid vacation, use 52 weeks. If you take two unpaid weeks, use 50. This is an easy mistake when you compare an hourly job with a salaried one. Two unpaid weeks cut your yearly pay by almost 4%.</p>
<h2>Overtime</h2>
<p>Federal law gives most hourly workers 1.5 times their rate after 40 hours in a week. Some states have stronger rules. Overtime is not taxed at a special higher rate. A big check can have more withheld, but it evens out when you file.</p>`,
    examples: [
      ex('$18 an hour in Florida', `Full time, that is ${usd(h1.gross)} a year and ${usd(h1.net)} after tax. Each hour leaves you ${usd2(h1.net / h1.hrs)}.`),
      ex('$32 an hour in New York State', `That is ${usd(h2.gross)} a year, or ${usd(h2.net / 12)} a month after tax. People who live in New York City also pay a city tax.`),
      ex('$22 an hour with 10 overtime hours, Ohio', `Overtime pays $33 an hour. Yearly pay goes from $45,760 to ${usd(h3.gross)}, and you take home ${usd(h3.net)} before any city tax.`),
    ],
    table: () => {
      const rows = [15, 18, 20, 22, 25, 28, 30, 35, 40, 50, 60, 75].map((r) => { const g = r * 2080; return [`$${r}`, usd(g), usd(pc(g, 'TX').net), usd(pc(g, 'CA').net)]; });
      return { title: `Hourly wage to yearly pay, ${Y}`, intro: 'Single person, 40 hours a week, 52 paid weeks. Texas has no state income tax, so it also fits Florida and the other states that do not tax pay.', heads: ['Per hour', 'Yearly pay', 'After tax in Texas', 'After tax in California'], rows };
    },
    faq: [
      ['Is an hourly job better than a salary?', 'Compare the full package. Look at overtime pay, health insurance, paid days off and a 401(k) match. A salary of $60,000 with good health insurance can beat $32 an hour without it.'],
      ['How many work hours are in a year?', 'A full-time year is 2,080 hours: 40 hours times 52 weeks. Payroll teams use the same number.'],
      ['Is overtime tax-free?', `Not completely. For ${Y} many workers can deduct the extra half of overtime pay on their federal return, up to $12,500 ($25,000 for couples), with income limits. This tool does not include that, so your federal tax may be lower.`],
      ['How do I turn a salary into an hourly rate?', 'Divide the yearly salary by 2,080. A $70,000 salary is about $33.65 an hour. If you really work 50 hours a week, divide by 2,600 instead.'],
    ],
    rel: ['paycheck', 'car', 'selfemployed', 'debt'], slot: 'budget', src: [FED_SRC.brackets, FED_SRC.es, FED_SRC.p505, ['U.S. Department of Labor: Overtime pay', 'https://www.dol.gov/agencies/whd/overtime']],
    limits: ['City and county taxes are not included here. Use the paycheck page for your state to add them.'],
  },
  {
    calc: 'fire', slug: 'fire-calculator', nav: 'FIRE', name: 'FIRE calculator', card: 'Find your early retirement number and date.',
    title: 'FIRE Calculator: Your Early Retirement Number',
    desc: 'Find your FIRE number and the age you can retire. Compare Lean, regular, Fat and Coast FIRE using your own spending and savings.',
    h1: 'FIRE calculator', lead: 'FIRE means financial independence, retire early. Find how much you need and when you could get there.',
    body: `
<h2>Where the number comes from</h2>
<p>Take your yearly spending and divide it by your withdrawal rate. At 4%, you need 25 times your spending. A person who spends $40,000 a year needs $1,000,000.</p>
<p>The 4% idea comes from studies of US market history that looked at retirements of about 30 years. If you stop work at 40, your money may have to last 50 years or more. Many early retirees plan with 3% to 3.5% for this reason.</p>
<h2>Spending counts twice</h2>
<p>When you cut $100 a month of spending, you save $1,200 more each year. You also need $30,000 less at a 4% rate. That is why your saving rate matters more than your investment returns in the first years.</p>
<h2>Costs people forget</h2>
<ul><li><b>Health insurance</b> before Medicare starts at 65.</li><li><b>Taxes</b> on money from a traditional 401(k) or IRA.</li><li><b>Big one-time costs</b>, such as a roof or a car.</li><li><b>Getting to the money.</b> Most retirement accounts have a penalty before age 59½, so early retirees often keep some savings in a normal account.</li></ul>`,
    examples: [
      ex('Spending $30,000, starting from zero', `The number is ${usd(f1.goal)}. Investing $1,500 a month at 5% above inflation takes ${yearsText(f1.m)}.`),
      ex('Spending $60,000 with $150,000 saved', `The number is ${usd(f2.goal)}. Investing $3,000 a month takes ${yearsText(f2.m)}.`),
      ex('A safer 3.5% rate', `Spending $40,000 at 3.5% needs ${usd(f3.goal)}, not $1,000,000. With the example savings it takes ${yearsText(f3.m)} in place of ${yearsText(run('fire').r.m)}.`),
    ],
    faq: [
      ['What are Lean, Fat and Coast FIRE?', 'Lean FIRE means a small budget. Fat FIRE means a large one. Coast FIRE means you have enough invested that growth alone will reach your number by normal retirement age, so you only need to earn your living costs until then.'],
      ['Should I count Social Security?', 'You can. Type your expected yearly amount in "Other yearly income", but it only starts at 62 or later. Your own estimate is free on the Social Security website.'],
      ['Does my home count?', 'Not toward the number, unless you plan to sell it. But a paid-off home lowers your spending, and that lowers the number.'],
      ['Why is the growth rate after inflation?', 'So that every number is in today\'s money. If you expect 7.5% growth and 2.5% inflation, type 5%.'],
    ],
    rel: ['k401', 'ira', 'rentbuy', 'paycheck'], slot: 'invest', src: [['Investor.gov (SEC): Introduction to investing', 'https://www.investor.gov/introduction-investing'], ['Social Security Administration: my Social Security', 'https://www.ssa.gov/myaccount/']], noTax: 1,
    limits: ['Growth is smooth in this tool. A bad market in the first years of retirement can be a serious problem in real life.', 'The 4% rate is a guess based on the past. It is not a promise.'],
  },
];
export const byCalc = Object.fromEntries(PAGES.map((p) => [p.calc, p]));

/* ---- Partner spots ----
   When an affiliate program approves you, fill in `link` with { name, url, text }.
   The page then shows it with an "Affiliate link" label and rel="sponsored".
   Until then each spot shows a free official tool, with no paid link. */
export const SLOTS = {
  budget: { title: 'Plan what to do with your pay', link: null, free: ['Free: consumer.gov budget worksheet', 'https://consumer.gov/your-money/making-budget', 'A simple worksheet from the US government. You fill it with your take-home pay and your bills.'] },
  tax: { title: 'File and pay your tax', link: null, free: ['Free: IRS Direct Pay', 'https://www.irs.gov/payments/direct-pay-with-bank-account', 'Pay estimated tax from your bank account with no fee.'] },
  debt: { title: 'Get help with debt', link: null, free: ['Free: CFPB guide to credit counseling', 'https://www.consumerfinance.gov/ask-cfpb/what-is-credit-counseling-en-1451/', 'How to find a nonprofit counselor and what to ask.'] },
  invest: { title: 'Learn before you invest', link: null, free: ['Free: Investor.gov tools from the SEC', 'https://www.investor.gov/free-financial-planning-tools', 'Check fees, and check that a broker or adviser is registered.'] },
  home: { title: 'Thinking of buying a home to rent out?', link: { name: 'DealCheck', url: 'https://dealcheck.io?fp_ref=moneymathusa', text: 'Checks the numbers of a rental property: cash flow, costs and return. There is a free plan; paid plans start at $10 a month. For your own home, the free CFPB guide in the sources below is the better start.' }, free: ['Free: CFPB home buying guide', 'https://www.consumerfinance.gov/owning-a-home/', 'Explains loan types and the forms lenders must give you.'] },
  car: { title: 'Shop for a car loan', link: null, free: ['Free: CFPB auto loan guide', 'https://www.consumerfinance.gov/consumer-tools/auto-loans/', 'Worksheets to compare loan offers before you go to a dealer.'] },
};
