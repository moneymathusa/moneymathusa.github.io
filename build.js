// Builds the whole site into docs/. Run: node build.js
import { mkdirSync, writeFileSync, rmSync, cpSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { STATES, FED, FED_SRC, YEAR, CHECKED, stateYearNote } from './src/js/data.js';
import { paycheck } from './src/js/engine.js';
import { CALCS, run, fieldHtml, usd, pct } from './src/js/calcs.js';
import { PAGES, SLOTS, byCalc } from './src/content/calculators.js';
import { STATE_TEXT } from './src/content/states.js';
import { sitePages } from './src/content/site.js';

const site = JSON.parse(readFileSync('site.json', 'utf8'));
const root = new URL(site.url).pathname.replace(/\/$/, ''); // '' for username.github.io
const OUT = 'docs';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'assets'), { recursive: true });
for (const f of ['data', 'engine', 'calcs', 'app']) cpSync(`src/js/${f}.js`, `${OUT}/assets/${f}.js`);
cpSync('src/site.css', `${OUT}/assets/site.css`);
cpSync('src/favicon.svg', `${OUT}/favicon.svg`);
writeFileSync(`${OUT}/.nojekyll`, '');
const ver = createHash('sha1').update(readFileSync('src/site.css')).digest('hex').slice(0, 8);

const esc = (s) => String(s).replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const strip = (s) => s.replace(/<[^>]+>/g, '');
const all = Object.entries(STATES).sort((a, b) => a[1].name.localeCompare(b[1].name));
const stateUrl = (c) => `${root}/paycheck-calculator/${STATES[c].slug}/`;
const urls = [];

function page({ path, title, desc, main, crumbs = [], ld = [], script = false, noindex = false, cls = '' }) {
  const url = site.url.replace(/\/$/, '') + path;
  if (!noindex) urls.push(url);
  if (crumbs.length) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...crumbs, [title, path]].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site.url.replace(/\/$/, '') + p })) });
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
${site.googleVerification ? `<meta name="google-site-verification" content="${esc(site.googleVerification)}">\n` : ''}<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta name="theme-color" content="#0f3d2e">
<link rel="icon" href="${root}/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}/assets/site.css?v=${ver}">
${script ? ['data', 'engine', 'calcs'].map((f) => `<link rel="modulepreload" href="${root}/assets/${f}.js">`).join('\n') + `\n<script type="module" src="${root}/assets/app.js"></script>` : ''}
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body${cls ? ` class="${cls}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap"><a class="brand" href="${root}/">${esc(site.name)}</a><nav aria-label="Main"><a href="${root}/#calculators">Calculators</a><a href="${root}/paycheck-calculator/#states">States</a><a href="${root}/about/">About</a></nav></div></header>
<main id="main" class="wrap">
${crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="${root}/">Home</a>${crumbs.map(([n, p]) => `<a href="${root}${p}">${n}</a>`).join('')}</nav>` : ''}
${main}
</main>
<footer><div class="wrap">
<div class="cols"><div><h2>Calculators</h2><ul>${PAGES.map((p) => `<li><a href="${root}/${p.slug}/">${p.name}</a></li>`).join('')}</ul></div>
<div><h2>Site</h2><ul>${sitePages(site, root).map((p) => `<li><a href="${root}${p.path}">${p.name}</a></li>`).join('')}</ul></div></div>
<p>Estimates only, not financial or tax advice. We are not part of the IRS or any government office.</p>
</div></footer>
</body>
</html>
`;
  const file = join(OUT, path.endsWith('/') ? path + 'index.html' : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

/* ---------- Shared blocks ---------- */
function calculator(name, opts = {}) {
  const { v, r, fields } = run(name, {}, opts), C = CALCS[name], adv = fields.filter((f) => f.adv);
  return `<section class="calc" aria-label="Calculator">
<form data-calc="${name}"${opts.state ? ` data-state="${opts.state}"` : ''}>
${fields.filter((f) => !f.adv).map(fieldHtml).join('\n')}
${adv.length ? `<details><summary>More options</summary>${adv.map(fieldHtml).join('\n')}</details>` : ''}
<button type="submit">${C.button}</button>
<noscript><p class="note">Turn on JavaScript to change the numbers. The result shown is an example.</p></noscript>
</form>
<div class="stub"><div id="result">${C.render(v, r)}</div><p class="fine">Estimates only, not financial advice. ${byCalc[name].noTax ? '' : `Tax year ${YEAR}. `}<a href="#sources">Sources</a></p></div>
<p id="say" class="sr" role="status"></p>
</section>`;
}
const tbl = (heads, rows, mark) => `<div class="scroll"><table><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr${mark === i ? ' class="on"' : ''}><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const examples = (list) => `<h2>Examples</h2><div class="examples">${list.map((e) => `<div><h3>${e.title}</h3><p>${e.body}</p></div>`).join('')}</div>`;
const faq = (list) => `<h2>Common questions</h2><div class="faq">${list.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`;
const faqLd = (list) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) });
function partner(slot) {
  const s = SLOTS[slot];
  if (s.link) return `<aside class="partner" data-slot="${slot}"><p class="tag">Affiliate link</p><h2>${s.title}</h2><p><a href="${esc(s.link.url)}" rel="sponsored nofollow noopener" target="_blank">${s.link.name}</a>. ${s.link.text}</p><p class="fine">We may earn money if you sign up, at no extra cost to you. <a href="${root}/affiliate-disclosure/">How this works</a></p></aside>`;
  return `<aside class="partner" data-slot="${slot}"><p class="tag">Helpful tool, not an ad</p><h2>${s.title}</h2><p><a href="${s.free[1]}" rel="noopener">${s.free[0]}</a>. ${s.free[2]}</p></aside>`;
}
const sources = (list, tax = true) => `<section id="sources"><h2>Sources</h2><ul>${list.map(([t, u]) => `<li><a href="${u}" rel="noopener">${t}</a></li>`).join('')}</ul><p>${tax ? `All tax numbers are for tax year ${YEAR}. ` : ''}Last checked ${CHECKED}.</p></section>`;
const related = (ids) => `<h2>Related calculators</h2><ul class="cards">${ids.map((c) => `<li><a href="${root}/${byCalc[c].slug}/"><b>${byCalc[c].name}</b><span>${byCalc[c].card}</span></a></li>`).join('')}</ul>`;
const limits = (list) => (list.length ? `<h2>What this estimate leaves out</h2><ul>${list.map((l) => `<li>${l}</li>`).join('')}</ul>` : '');
const stateGrid = () => `<ul class="states">${all.map(([c, s]) => `<li><a href="${stateUrl(c)}">${s.name}</a></li>`).join('')}</ul>`;

/* ---------- Calculator pages ---------- */
for (const p of PAGES) {
  const t = p.table?.();
  page({
    path: `/${p.slug}/`, title: p.title, desc: p.desc, script: true, ld: [faqLd(p.faq)], crumbs: [],
    main: `<h1>${p.h1}</h1><p class="lead">${p.lead}</p>
${calculator(p.calc)}
<div class="text">
${p.calc === 'paycheck' ? `<section id="states"><h2>Pick your state</h2><p>Each state page has its own tax table, salary table and local tax options.</p>${stateGrid()}</section>` : ''}
${p.body}
${t ? `<h2>${t.title}</h2><p>${t.intro}</p>${tbl(t.heads, t.rows)}` : ''}
${examples(p.examples)}
${partner(p.slot)}
${faq(p.faq)}
${limits(p.limits || [])}
${sources(p.src, !p.noTax)}
${related(p.rel)}
</div>`,
  });
}

/* ---------- State pages ---------- */
const LV = [30000, 40000, 50000, 60000, 75000, 100000, 125000, 150000, 200000];
const poss = (n) => n + (n.endsWith('s') ? '\'' : '\'s');

function rateSection(c, S) {
  if (S.none) {
    const pay = S.pay ? `<p>These state charges still come out of your pay:</p>${tbl(['Charge', 'Rate', 'On pay up to'], S.pay.map(([l, r, b]) => [l, pct(r, 3).replace(/0+%$/, '%'), b ? usd(b) : 'No limit']))}` : '';
    return `<h2>${S.name} tax on pay in ${S.pay ? S.payYr : YEAR}</h2><p>The state income tax rate on wages is 0%.</p>${pay}`;
  }
  const range = (br, i) => (br[i + 1] ? `${usd(br[i][0])} to ${usd(br[i + 1][0])}` : br[i][0] ? `Over ${usd(br[i][0])}` : 'All taxable income');
  let rates;
  const p2 = (r) => pct(r, 3).replace(/(\.\d*?)0+%$/, '$1%').replace('.%', '%');
  if (c === 'OH') rates = tbl(['Taxable income', 'Tax'], [['Up to $26,050', '$0'], ['Over $26,050', '$332 plus 2.75% of the part above $26,050']]);
  else if (c === 'AR') rates = tbl(['Taxable income', 'Rate'], [['Up to $5,599', '0%'], ['$5,600 to $11,199', '2%'], ['$11,200 to $15,999', '3%'], ['$16,000 to $26,399', '3.4%'], ['$26,400 and up', '3.7%']]);
  else {
    const same = JSON.stringify(S.br.s) === JSON.stringify(S.br.m);
    const n = Math.max(S.br.s.length, S.br.m.length);
    if (S.br.s.length === 1) rates = `<p>${S.name} has one flat rate: <b>${p2(S.br.s[0][1])}</b> of taxable income.</p>`;
    else if (same || S.br.s.length !== S.br.m.length) rates = tbl(['Taxable income', 'Rate'], S.br.s.map((b, i) => [range(S.br.s, i), p2(b[1])])) + (same ? '<p>The same brackets apply to single and married filers.</p>' : '<p>These are the brackets for single filers. Married couples have wider ones, and the calculator uses them.</p>');
    else rates = tbl(['Rate', 'Single', 'Married, filing together'], Array.from({ length: n }, (_, i) => [p2(S.br.s[i][1]), range(S.br.s, i), range(S.br.m, i)]));
  }
  const rows = [];
  if (S.base === 'fed') rows.push(['Standard deduction (same as federal)', usd(FED.std.s), usd(FED.std.m)]);
  else if (S.std) rows.push(['Standard deduction', usd(S.std.s), usd(S.std.m)]);
  if (S.ex) rows.push(['Personal exemption', usd(S.ex.s), usd(S.ex.m)]);
  if (c === 'MD') rows.push(['Personal exemption', usd(3200), usd(6400)]);
  if (S.dep) rows.push(['Exemption for each child', usd(S.dep), usd(S.dep)]);
  if (S.credit) rows.push(['Tax credit', usd(S.credit.s), usd(S.credit.m)]);
  if (S.depCredit) rows.push(['Tax credit for each child', usd(S.depCredit), usd(S.depCredit)]);
  return `<h2>${S.name} income tax rates ${S.yr}</h2>${S.yr < YEAR ? `<p class="note">${S.name} had not published all of its ${YEAR} income tax numbers when we last checked on ${CHECKED}. These are its ${S.yr} rates, and the calculator uses them. We will update this page when the new numbers are out.</p>` : ''}${rates}
${rows.length ? `<h3>What lowers your ${S.name} tax</h3>${tbl(['', 'Single', 'Married, filing together'], rows)}` : ''}
${S.pay ? `<h3>Other ${S.name} charges on your pay${S.payYr < YEAR ? ` (${S.payYr} rates)` : ''}</h3>${tbl(['Charge', 'Rate', 'Limit'], S.pay.map(([l, r, b, m]) => [l, p2(r), m ? `${usd(m)} a year` : b ? `On pay up to ${usd(b)}` : 'No limit']))}` : ''}`;
}

function stateExamples(c, S) {
  const [a, b, d] = STATE_TEXT[c].pay, go = (o) => paycheck({ state: c, ...o });
  const stTax = (r) => r.state + r.local + r.payTotal;
  const x = go({ gross: a }), y = go({ gross: b, st: 'm', kids: 2 }), base = go({ gross: d }), z = go({ gross: d, k401: d * .1 });
  const list = [
    { title: `Single, ${usd(a)} a year`, body: `Paid every two weeks, the check is ${usd(x.net / 26)}. Over the year, ${usd(x.fedTax)} goes to federal income tax, ${usd(x.ss + x.med)} to Social Security and Medicare, and ${S.none && !S.pay ? `nothing to ${S.name}` : `${usd(stTax(x))} to ${S.name}`}.` },
    { title: `Married with two children, ${usd(b)} from one job`, body: `Two child tax credits cut federal income tax to ${usd(y.fedTax)}. ${S.none ? '' : `${S.name} income tax is ${y.state < 1 ? '$0' : usd(y.state)}. `}The family takes home ${usd(y.net / 12)} a month, or ${pct(y.net / b, 0)} of the salary.` },
  ];
  if (c === 'NY') { const n = go({ gross: d, city: 'nyc' }); list.push({ title: `${usd(d)} inside and outside New York City`, body: `Outside the city you take home ${usd(base.net)}. In the city you take home ${usd(n.net)}. City tax is ${usd(n.local)}.` }); }
  else if (c === 'MD') { const n = go({ gross: d, county: 'Montgomery' }), w = go({ gross: d, county: 'Worcester' }); list.push({ title: `${usd(d)} in two counties`, body: `County tax is ${usd(n.local)} in Montgomery County and ${usd(w.local)} in Worcester County. That is a difference of ${usd(n.local - w.local)} a year for the same job pay.` }); }
  else if (c === 'IN') { const n = go({ gross: d, localRate: .0202 }); list.push({ title: `${usd(d)} in Marion County`, body: `The 2.02% county tax is ${usd(n.local)}, on top of ${usd(n.state)} of state tax. Take-home pay is ${usd(n.net)}.` }); }
  else if (c === 'PA') list.push({ title: `${usd(d)} with 10% in a 401(k)`, body: `Savings of ${usd(d * .1)} lower federal tax by ${usd(base.fedTax - z.fedTax)}. Pennsylvania tax stays at ${usd(z.state)}, because the state taxes 401(k) money now.` });
  else list.push({ title: `Single, ${usd(d)} with 10% in a 401(k)`, body: `You save ${usd(d * .1)} for retirement, but take-home pay drops by only ${usd(base.net - z.net)}. Lower federal${S.none ? '' : ` and ${S.name}`} income tax covers the other ${usd(d * .1 - base.net + z.net)}.` });
  return list;
}

for (const [c, S] of Object.entries(STATES)) {
  const T = STATE_TEXT[c], at = (g, o = {}) => paycheck({ gross: g, state: c, ...o });
  const r60 = at(60000), r75 = at(75000), path = `/paycheck-calculator/${S.slug}/`;
  const taxed = !S.none;
  const q = [
    [`How much is $60,000 a year after tax in ${S.name}?`, `About ${usd(r60.net)} a year for a single person, or ${usd(r60.net / 12)} a month and ${usd(r60.net / 26)} every two weeks. ${taxed ? `${S.name} income tax is ${usd(r60.state)} of that difference.` : `There is no ${S.name} income tax in that number.`}${S.local || S.counties ? ' Local tax is extra.' : ''}`],
    ...T.q,
  ];
  const near = [c, ...T.near].map((k) => ({ k, r: paycheck({ gross: 75000, state: k }) }));
  const rank = [...near].sort((a, b) => b.r.net - a.r.net), best = rank[0];
  const cmp = best.k === c ? `${S.name} leaves the most in your pocket of these five.` : `The same job pays ${usd(best.r.net - near[0].r.net)} more after tax in ${STATES[best.k].name}.`;
  const desc = taxed ? `See your ${YEAR} take-home pay in ${S.name}. A $75,000 salary leaves about ${usd(r75.net)} after federal and state tax. Free, with rates and official sources.`
    : `${S.name} has no state income tax on pay. A $75,000 salary leaves about ${usd(r75.net)} in ${YEAR}. See your own paycheck after federal tax.`;
  page({
    path, title: `${S.name} Paycheck Calculator ${YEAR}`, desc, script: true, ld: [faqLd(q)], crumbs: [['Paycheck calculator', '/paycheck-calculator/']],
    main: `<h1>${S.name} paycheck calculator ${YEAR}</h1>
<p class="lead">${taxed ? `See what is left of your pay after federal and ${S.name} tax.` : `${S.name} does not tax your pay. See what is left after federal tax${S.pay ? ' and state payroll charges' : ''}.`}</p>
${calculator('paycheck', { state: c })}
<div class="text">
<h2>What is different about ${S.name}</h2>
${T.note.map((t) => `<p>${t}</p>`).join('')}
${rateSection(c, S)}
<h2>Take-home pay in ${S.name} by salary</h2>
<p>Yearly amounts for ${YEAR}, with no 401(k) or health insurance. The married column is a couple with one income and no children.${S.local || S.counties ? ' Local tax is not included.' : ''}</p>
${tbl(['Salary', 'Single', 'Single, per month', 'Married'], LV.map((g) => [usd(g), usd(at(g).net), usd(at(g).net / 12), usd(at(g, { st: 'm' }).net)]))}
${examples(stateExamples(c, S))}
<h2>${S.name} compared with other states</h2>
<p>A single person who earns $75,000 a year. ${cmp}</p>
${tbl(['State', 'State tax and charges', 'Take-home pay'], near.map(({ k, r }) => [k === c ? S.name : `<a href="${stateUrl(k)}">${STATES[k].name}</a>`, usd(r.state + r.payTotal), usd(r.net)]), 0)}
${partner('budget')}
${faq(q)}
${limits([...(S.limit ? [S.limit] : []), 'Tips, overtime and senior deductions on the federal return are not included. Your real federal tax may be lower.'])}
${sources([...S.src, FED_SRC.brackets, FED_SRC.ss, FED_SRC.es])}
${related(['hourly', 'quarterly', 'k401', 'car'])}
<h2>Other states</h2>${stateGrid()}
</div>`,
  });
}

/* ---------- Home ---------- */
const groups = [['Pay and tax', ['paycheck', 'hourly', 'selfemployed', 'quarterly']], ['Saving and retirement', ['k401', 'ira', 'fire']], ['Debt and big purchases', ['debt', 'car', 'rentbuy']]];
page({
  path: '/', title: `${site.name}: Free Paycheck, Tax and Savings Tools`, desc: `Free US money calculators for ${YEAR}: paycheck after tax in every state, 1099 tax, debt payoff, 401(k), IRA, rent or buy, car budget and FIRE.`, script: true, cls: 'home',
  ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.url }],
  main: `<section class="intro"><div><h1>Know what your money will do</h1><p class="lead">Ten free calculators for pay, tax, saving and debt in the United States. Every tax number comes from an official ${YEAR} source, and we link to it.</p>
<div class="go"><label for="go">What is my paycheck after tax in</label><select id="go" data-go><option value="">Choose a state</option>${all.map(([c, s]) => `<option value="${stateUrl(c)}">${s.name}</option>`).join('')}</select></div></div>
<div class="stub mini"><p class="lab">$75,000 a year, single, ${YEAR}</p>${tbl(['State', 'Take-home'], ['TX', 'FL', 'IL', 'NY', 'CA', 'OR'].map((c) => [`<a href="${stateUrl(c)}">${STATES[c].name}</a>`, usd(paycheck({ gross: 75000, state: c }).net)]))}</div></section>
<section id="calculators">${groups.map(([t, ids]) => `<h2>${t}</h2><ul class="cards">${ids.map((c) => `<li><a href="${root}/${byCalc[c].slug}/"><b>${byCalc[c].name}</b><span>${byCalc[c].card}</span></a></li>`).join('')}</ul>`).join('')}</section>
<section><h2>Paycheck calculators by state</h2>${stateGrid()}</section>
<section class="text"><h2>How we keep the numbers right</h2><p>We read the tax rates from the IRS and each state's tax office. The site's math is tested against examples that the IRS and the states print in their own guides. Each page shows its sources and what the estimate leaves out.</p><p>Your numbers stay on your device. The calculators run in your browser and send nothing to us. <a href="${root}/about/">More about this site</a></p></section>`,
});

/* ---------- Site pages, 404, sitemap, robots ---------- */
for (const p of sitePages(site, root)) page({ path: p.path, title: p.title, desc: p.desc, main: `<h1>${p.h1}</h1><div class="text">${p.body}</div>` });
page({ path: '/404.html', title: 'Page not found', desc: 'This page does not exist.', noindex: true, main: `<h1>We could not find that page</h1><p class="lead">The address may have changed. Try one of these.</p><ul class="cards">${PAGES.map((p) => `<li><a href="${root}/${p.slug}/"><b>${p.name}</b><span>${p.card}</span></a></li>`).join('')}</ul>` });
const day = site.updated;
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${site.url.replace(/\/$/, '')}/sitemap.xml\n`);
console.log(`Built ${urls.length} pages into ${OUT}/ for ${site.url}`);
