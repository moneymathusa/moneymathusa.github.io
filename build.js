// Builds the whole site into docs/. Run: node build.js
import { GEO } from './src/geo.js';
import { mkdirSync, writeFileSync, rmSync, cpSync, readFileSync, readdirSync } from 'node:fs';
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
for (const f of ['data', 'engine', 'calcs', 'app', 'nav']) cpSync(`src/js/${f}.js`, `${OUT}/assets/${f}.js`);
cpSync('src/site.css', `${OUT}/assets/site.css`);
// IndexNow key: lets Bing, Yahoo and DuckDuckGo know when pages change.
for (const f of readdirSync('src').filter((n) => /^[0-9a-f]{32}\.txt$/.test(n))) cpSync(`src/${f}`, `${OUT}/${f}`);
for (const f of ['favicon.svg', 'og.png', 'apple-touch-icon.png']) cpSync(`src/${f}`, `${OUT}/${f}`);
writeFileSync(`${OUT}/.nojekyll`, '');
const ver = createHash('sha1').update(readFileSync('src/site.css')).digest('hex').slice(0, 8);

const esc = (s) => String(s).replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const strip = (s) => s.replace(/<[^>]+>/g, '');
const all = Object.entries(STATES).sort((a, b) => a[1].name.localeCompare(b[1].name));
const stateUrl = (c) => `${root}/paycheck-calculator/${STATES[c].slug}/`;
const urls = [];

/* ---------- Icons (simple line drawings, 24x24) ---------- */
const ico = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  paycheck: ico('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
  hourly: ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>'),
  selfemployed: ico('<rect x="3" y="5" width="18" height="11" rx="1.5"/><path d="M1.5 19h21M9 16v3M15 16v3"/>'),
  quarterly: ico('<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2"/>'),
  k401: ico('<path d="M3 17l5.5-5.5 4 4L21 7"/><path d="M15 7h6v6"/>'),
  ira: ico('<path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z"/><path d="M8.5 12l2.4 2.4 4.6-4.8"/>'),
  fire: ico('<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.7-5.3 3.6-8.3 1.5 1.2 2.2 2.6 2.3 4 1.4-.9 2.4-2.7 2.3-5 2.9 2 4.8 5.5 4.8 9.3 0 3.6-2.6 6.2-6.5 6.2z"/>'),
  debt: ico('<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 9.5h19M6 15h4"/>'),
  car: ico('<path d="M3.5 16.5V12l2-5h13l2 5v4.5"/><path d="M3.5 12h17M3.5 16.5h17"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>'),
  rentbuy: ico('<path d="M3 11l9-7.5 9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>'),
};
const LOGO = (id = 'lg') => `<svg viewBox="0 0 32 32" aria-hidden="true"><clipPath id="${id}"><rect width="32" height="32" rx="7"/></clipPath><g clip-path="url(#${id})"><rect width="32" height="32" fill="#0a3161"/><rect y="21" width="32" height="3.7" fill="#b31942"/><rect y="24.7" width="32" height="3.6" fill="#fff"/><rect y="28.3" width="32" height="3.7" fill="#b31942"/><path fill="#fff" d="M16.0 3.6 L17.79 8.74 L23.23 8.85 L18.89 12.14 L20.47 17.35 L16.0 14.24 L11.53 17.35 L13.11 12.14 L8.77 8.85 L14.21 8.74Z"/></g></svg>`;
const GROUPS = [['Pay and tax', ['paycheck', 'hourly', 'selfemployed', 'quarterly']], ['Saving and retirement', ['k401', 'ira', 'fire']], ['Debt and big purchases', ['debt', 'car', 'rentbuy']]];
const card = (c) => `<li><a href="${root}/${byCalc[c].slug}/"><span class="ic">${ICONS[c]}</span><b>${byCalc[c].name}</b><span>${byCalc[c].card}</span></a></li>`;

/* 3D map of the 50 states and D.C. drawn from real outlines (src/geo.js). */
const SMALL = ['VT', 'NH', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD', 'DC'];
const NUDGE = { FL: [14, 8], LA: [-12, 0], MI: [10, 14], KY: [6, 4], ID: [0, 18], CA: [-8, 6], NY: [6, 0], WV: [-4, 4], VA: [8, 2], HI: [-28, -6], AK: [0, 0] };
const usMap = () => {
  const codes = Object.keys(STATES), name = (c) => STATES[c].name;
  const shadow = codes.map((c) => `<path d="${GEO[name(c)].d}"/>`).join('');
  const states = codes.map((c) => {
    const S = STATES[c], g = GEO[S.name], n = paycheck({ gross: 75000, state: c }).net;
    const small = SMALL.indexOf(c), [dx, dy] = NUDGE[c] || [0, 0];
    let lab = `<text x="${g.c[0] + dx}" y="${g.c[1] + dy}">${c}</text>`;
    if (small >= 0) {
      const y = 150 + small * 38;
      lab = `<line x1="${g.c[0]}" y1="${g.c[1]}" x2="990" y2="${y}"/><rect class="tag" x="990" y="${y - 14}" width="46" height="28" rx="6"/><text x="1013" y="${y}">${c}</text>`;
    }
    return `<a href="${stateUrl(c)}"${S.none ? ' class="no"' : ''} aria-label="${S.name}"><title>${S.name}: ${usd(n)} take-home on $75,000</title><path d="${g.d}"/>${lab}</a>`;
  }).join('');
  return `<div class="stage"><svg class="usmap" viewBox="-62 -10 1112 640" role="group" aria-label="Paycheck calculator by state"><g class="shadow" aria-hidden="true">${shadow}</g>${states}</svg></div><p class="legend"><span><i class="no"></i>No state income tax on pay</span><span><i></i>State income tax</span><span>Tap a state to open its calculator.</span></p><p class="credit">Map outlines: us-atlas, from US Census Bureau data.</p>`;
};

function page({ path, title, desc, main, crumbs = [], ld = [], script = false, noindex = false, cls = '', trust = false }) {
  const url = site.url.replace(/\/$/, '') + path;
  if (!noindex) urls.push(url);
  // The page title and first paragraph go in a blue band at the top.
  let heroHtml = '', body = main;
  const m = cls === 'home' ? null : main.match(/^\s*<h1>([\s\S]*?)<\/h1>\s*(<p class="lead">[\s\S]*?<\/p>)?/);
  if (m) {
    body = main.slice(m[0].length);
    const tax = trust !== false;
    heroHtml = `<div class="hero"><div class="wrap">${crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="${root}/">Home</a>${crumbs.map(([n, p]) => `<a href="${root}${p}">${n}</a>`).join('')}</nav>` : ''}<h1>${m[1]}</h1>${m[2] || ''}${tax ? `<ul class="trust"><li>Updated ${CHECKED}</li><li>${trust === 'money' ? 'Plain-English math' : `Official ${YEAR} IRS and state numbers`}</li><li>Free, no sign-up</li><li>Private: runs in your browser</li></ul>` : ''}</div></div>`;
  }
  if (crumbs.length) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...crumbs, [title, path]].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site.url.replace(/\/$/, '') + p })) });
  const html = `<!doctype html>
<html lang="en-US">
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
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${site.url.replace(/\/$/, '')}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(site.name)}: free US paycheck, tax and savings calculators">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#071f3f">
<link rel="icon" href="${root}/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}/apple-touch-icon.png">
<link rel="stylesheet" href="${root}/assets/site.css?v=${ver}">
<script type="module" src="${root}/assets/nav.js"></script>
${script ? ['data', 'engine', 'calcs'].map((f) => `<link rel="modulepreload" href="${root}/assets/${f}.js">`).join('\n') + `\n<script type="module" src="${root}/assets/app.js"></script>` : ''}
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body${cls ? ` class="${cls}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap"><a class="brand" href="${root}/">${LOGO('lg1')}<span>Money Math <em>USA</em></span></a>
<button class="burger" type="button" aria-expanded="false" aria-controls="menu"><span aria-hidden="true">☰</span> Menu</button>
<nav id="menu" class="menu" aria-label="Main">
<details class="dd"><summary>Calculators</summary><div class="panel cols3">${GROUPS.map(([g, ids]) => `<div><p class="ph">${g}</p><ul>${ids.map((c) => `<li><a href="${root}/${byCalc[c].slug}/"><span class="ic">${ICONS[c]}</span>${byCalc[c].nav}</a></li>`).join('')}</ul></div>`).join('')}</div></details>
<details class="dd"><summary>States</summary><div class="panel wide"><div class="pick"><label for="nav-st">Paycheck calculator for</label><select id="nav-st" data-go><option value="">Choose a state</option>${all.map(([c, s]) => `<option value="${stateUrl(c)}">${s.name}</option>`).join('')}</select></div><p class="ph">All 50 states and D.C. <span class="key"><i></i>No state income tax</span></p><ul class="stlist">${all.map(([c, s]) => `<li><a href="${stateUrl(c)}"${s.none ? ' class="no"' : ''}>${s.name}</a></li>`).join('')}</ul><a class="more" href="${root}/paycheck-calculator/#states">See the map →</a></div></details>
<details class="dd"><summary>Help</summary><div class="panel"><ul>${sitePages(site, root).map((p) => `<li><a href="${root}${p.path}">${p.name}</a></li>`).join('')}</ul></div></details>
</nav></div></header>
<div class="stripe" aria-hidden="true"></div>
${heroHtml}
<main id="main"${cls === 'home' ? '' : ' class="wrap"'}>
${body}
</main>
<footer><div class="stripe" aria-hidden="true"></div><div class="wrap">
<nav class="flinks" aria-label="Site">${sitePages(site, root).map((p) => `<a href="${root}${p.path}">${p.name}</a>`).join('')}</nav>
<p class="made">${LOGO('lg2')} Free calculators for Americans, updated for ${YEAR}.</p>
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
const sources = (list, tax = true) => `<details class="box" id="sources"><summary><h2>Sources${tax ? ` (official, tax year ${YEAR})` : ''}</h2></summary><ul>${list.map(([t, u]) => `<li><a href="${u}" rel="noopener">${t}</a></li>`).join('')}</ul><p>${tax ? `All tax numbers are for tax year ${YEAR}. ` : ''}Last checked ${CHECKED}.</p></details>`;
const related = (ids) => `<h2>Related calculators</h2><p class="chips">${ids.map((c) => `<a href="${root}/${byCalc[c].slug}/">${byCalc[c].name}</a>`).join('')}</p>`;
/* Shorter pages: each <h2> section below the calculator becomes a bar that opens on tap.
   Boxes, the partner spot, the state map and the link lists stay as they are. */
const KEEP = /^(Related calculators|Other states)$/;
function fold(html) {
  const kept = [];
  const safe = html.replace(/<aside[\s\S]*?<\/aside>|<details class="box"[\s\S]*?<\/details>|<section id="states">[\s\S]*?<\/section>/g, (m) => `\u0000${kept.push(m) - 1}\u0000`);
  const out = safe.split(/(\u0000\d+\u0000)|(?=<h2>)/).filter(Boolean).map((part) => {
    const m = part.match(/^<h2>([\s\S]*?)<\/h2>([\s\S]*)$/);
    if (!m || KEEP.test(m[1])) return part;
    return `<details class="box"><summary><h2>${m[1]}</h2></summary>${m[2].trim()}</details>\n`;
  }).join('');
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[+i]);
}
const limits = (list) => (list.length ? `<details class="box"><summary><h2>What this estimate leaves out</h2></summary><ul>${list.map((l) => `<li>${l}</li>`).join('')}</ul></details>` : '');

/* ---------- Calculator pages ---------- */
const ORG = { '@type': 'Organization', name: site.name, url: site.url, logo: site.url.replace(/\/$/, '') + '/apple-touch-icon.png', email: site.email };
const appLd = (name, url, desc) => ({ '@context': 'https://schema.org', '@type': 'WebApplication', name, url: site.url.replace(/\/$/, '') + url, description: desc, applicationCategory: 'FinanceApplication', operatingSystem: 'Any (runs in the browser)', inLanguage: 'en-US', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, dateModified: site.updated, publisher: ORG });
for (const p of PAGES) {
  const t = p.table?.();
  page({
    path: `/${p.slug}/`, title: p.title, desc: p.desc, script: true, ld: [appLd(p.name, `/${p.slug}/`, p.desc), faqLd(p.faq)], crumbs: [], trust: p.noTax ? 'money' : true,
    main: `<h1>${p.h1}</h1><p class="lead">${p.lead}</p>
${calculator(p.calc)}
<div class="text">${fold(`
${p.calc === 'paycheck' ? `<section id="states"><h2>Pick your state</h2><p>Each state page has its own tax table, salary table and local tax options.</p>${usMap()}</section>` : ''}
${p.body}
${t ? `<h2>${t.title}</h2><p>${t.intro}</p>${tbl(t.heads, t.rows)}` : ''}
${examples(p.examples)}
${partner(p.slot)}
${faq(p.faq)}
${limits(p.limits || [])}
${sources(p.src, !p.noTax)}
${related(p.rel)}
`)}</div>`,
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
    path, title: `${S.name} Paycheck Calculator ${YEAR}`, desc, script: true, ld: [appLd(`${S.name} paycheck calculator`, path, desc), faqLd(q)], crumbs: [['Paycheck calculator', '/paycheck-calculator/']], trust: true,
    main: `<h1>${S.name} paycheck calculator ${YEAR}</h1>
<p class="lead">${taxed ? `See what is left of your pay after federal and ${S.name} tax.` : `${S.name} does not tax your pay. See what is left after federal tax${S.pay ? ' and state payroll charges' : ''}.`}</p>
${calculator('paycheck', { state: c })}
<div class="text">${fold(`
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
<h2>Other states</h2><p class="chips">${T.near.map((k) => `<a href="${stateUrl(k)}">${STATES[k].name}</a>`).join('')}<a href="${root}/paycheck-calculator/#states">All states on the map</a></p>
`)}</div>`,
  });
}

/* ---------- Home ---------- */
const FACT = (icon, b, s) => `<li>${ico(icon)}<span><b>${b}</b>${s}</span></li>`;
page({
  path: '/', title: `Free Paycheck Calculator ${YEAR} for All 50 States | ${site.name}`, desc: `Free US money calculators for ${YEAR}: take-home pay after tax in every state, 1099 and quarterly tax, debt payoff, 401(k), IRA, rent or buy, car budget and FIRE.`, script: true, cls: 'home',
  ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, alternateName: ['MoneyMathUSA', 'Money Math'], url: site.url, inLanguage: 'en-US', publisher: ORG }, { '@context': 'https://schema.org', ...ORG }],
  main: `<div class="home-hero"><div class="wrap"><div><p class="kicker">Updated for the ${YEAR} tax year</p><h1>See your real paycheck, <span>in every state.</span></h1><p class="lead">Ten free calculators for pay, taxes, saving and debt in the United States. Every tax number comes from the IRS or your state, and we show the source.</p>
<form class="go" action="${root}/paycheck-calculator/" data-goform><label for="go">What is my paycheck after tax in</label><div><select id="go" data-go><option value="">Choose your state</option>${all.map(([c, s]) => `<option value="${stateUrl(c)}">${s.name}</option>`).join('')}</select><button class="btn" type="submit">See my pay</button></div></form>
<p class="pop"><span>Popular:</span>${[['paycheck', 'Paycheck'], ['hourly', 'Hourly to salary'], ['selfemployed', '1099 tax'], ['k401', '401(k)']].map(([c, n]) => `<a href="${root}/${byCalc[c].slug}/">${n}</a>`).join('')}</p></div></div></div>
<div class="facts"><div class="wrap"><ul>
${FACT('<path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z"/><path d="M8.5 12l2.4 2.4 4.6-4.8"/>', 'Official numbers', `IRS and state sources for ${YEAR}`)}
${FACT('<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>', 'Private', 'Your numbers never leave your device')}
${FACT('<circle cx="12" cy="12" r="9"/><path d="M9 12.5l2 2 4-4.5"/>', '100% free', 'No sign-up, no email, no catch')}
${FACT('<path d="M3 20h18M5 20V10l7-6 7 6v10"/><path d="M9 20v-5h6v5"/>', 'All 50 states + D.C.', 'Plus NYC, Yonkers and county taxes')}
</ul></div></div>
<div class="wrap">
<section id="calculators" class="sec"><h2>All calculators</h2><ul class="cards mini">${GROUPS.flatMap(([, ids]) => ids).map(card).join('')}</ul></section>
<section class="sec" id="states"><h2>Paycheck calculator by state</h2><p>Tap your state. Dark blue states do not tax your pay.</p>${usMap()}</section>
<section class="text"><details class="box"><summary><h2>How we keep the numbers right</h2></summary><p>We read the tax rates from the IRS and each state's tax office. The site's math is tested against examples that the IRS and the states print in their own guides. Each page shows its sources and what the estimate leaves out.</p><p>Your numbers stay on your device. The calculators run in your browser and send nothing to us. <a href="${root}/about/">More about this site</a></p></details></section>
</div>`,
});

/* ---------- Site pages, 404, sitemap, robots ---------- */
for (const p of sitePages(site, root)) page({ path: p.path, title: p.title, desc: p.desc, main: `<h1>${p.h1}</h1><div class="text">${p.body}</div>` });
page({ path: '/404.html', title: 'Page not found', desc: 'This page does not exist.', noindex: true, main: `<h1>We could not find that page</h1><p class="lead">The address may have changed. Try one of these.</p><ul class="cards">${PAGES.map((p) => card(p.calc)).join('')}</ul>` });
const day = site.updated;
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${site.url.replace(/\/$/, '')}/sitemap.xml\n`);
console.log(`Built ${urls.length} pages into ${OUT}/ for ${site.url}`);
