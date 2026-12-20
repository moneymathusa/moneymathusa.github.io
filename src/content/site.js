// About, Contact and the legal pages.
const DATE = 'December 20, 2026';

export const sitePages = (site, root) => {
  const contact = site.email ? `<a href="mailto:${site.email}">${site.email}</a>` : `<a href="${site.issues}" rel="noopener">our public message board on GitHub</a>`;
  return [
    {
      path: '/about/', name: 'About', title: `About ${site.name}`, h1: 'About this site', desc: 'Who makes these calculators, where the tax numbers come from, how they are tested, and how the site earns money.',
      body: `<p>${site.name} is a small independent site. It answers everyday money questions in plain English: what will my paycheck be, how much tax do I owe on side income, when will my debt be gone.</p>
<h2>Where the numbers come from</h2><p>Tax rates, deductions and limits come from the IRS and from each state's tax or labor office. We do not copy them from other calculators. Each page lists its sources with links, so you can check them yourself.</p>
<p>When a state has not published a number for the year, we say so on that state's page and explain what we used.</p>
<h2>How we test the math</h2><p>The paycheck, self-employed, quarterly and hourly calculators share one tax engine. Before each update, automatic tests compare it with examples printed in official documents. These include the IRS tax rate tables, the IRS example for estimated payments, and state examples from Alabama, Arkansas, California, Connecticut, Kentucky, Missouri, Ohio and others.</p>
<p>The code is public, so anyone can read it or report a mistake: <a href="${site.repo}" rel="noopener">see it on GitHub</a>.</p>
<h2>What we are not</h2><p>We are not tax professionals, financial advisers or a government office. These tools give estimates to help you plan. For a decision that matters, check with a professional.</p>
<h2>How the site makes money</h2><p>The calculators are free. Some pages may have affiliate links, which are always labeled. They never change a result. Read the <a href="${root}/affiliate-disclosure/">affiliate disclosure</a>.</p>`,
    },
    {
      path: '/contact/', name: 'Contact', title: `Contact ${site.name}`, h1: 'Contact', desc: 'Found a wrong number or have an idea for a calculator? Here is how to reach us.',
      body: `<p>Found a wrong number, a broken page, or have an idea for a new calculator? Write to us at ${contact}.</p>
<p>If you report a number, please include the page, what you typed, and a link to the official source if you have one. Wrong tax numbers are always fixed first.</p>
<p><b>Keep it safe.</b> ${site.email ? 'Please do' : 'Messages there are public. Do'} not send your Social Security number, bank details or tax documents. We cannot give personal tax or financial advice.</p>`,
    },
    {
      path: '/privacy-policy/', name: 'Privacy policy', title: `Privacy Policy | ${site.name}`, h1: 'Privacy policy', desc: 'What this site collects (almost nothing), how the calculators work in your browser, and how affiliate links are tracked.',
      body: `<p>Last updated ${DATE}.</p>
<h2>What you type stays with you</h2><p>The calculators run inside your browser. The pay, debt and savings numbers you type are not sent to us and are not saved.</p>
<h2>What we collect</h2><p>We do not ask for your name or email, and you cannot create an account. This site does not set cookies and does not use analytics or advertising trackers. If you write to us, we see your email address and use it only to answer you.</p>
<h2>Our host</h2><p>The site is hosted on GitHub Pages. GitHub may log technical data such as your IP address, for security. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub privacy statement</a>.</p>
<h2>Links to other sites</h2><p>We link to government offices and other sites. They have their own privacy rules. If you click a link labeled as an affiliate link, the partner may use a cookie to know that you came from here.</p>
<h2>If you contact us</h2><p>We use your message only to answer you and fix the problem.</p>
<h2>Children</h2><p>This site is for adults. We do not knowingly collect information from children.</p>
<h2>Changes</h2><p>If we add analytics or ads later, we will update this page first and ask for consent where the law requires it.</p>`,
    },
    {
      path: '/terms/', name: 'Terms of use', title: `Terms of Use | ${site.name}`, h1: 'Terms of use', desc: 'The rules for using these free calculators.',
      body: `<p>Last updated ${DATE}. By using this site you agree to these terms.</p>
<h2>Free to use</h2><p>You may use the calculators for yourself or at work. You may link to any page. Please do not copy whole pages to another site or present them as your own.</p>
<h2>Estimates only</h2><p>The results are estimates. They can be wrong, incomplete or out of date. You are responsible for decisions you make with them. Check important numbers with the IRS, your state or a professional.</p>
<h2>No warranty</h2><p>The site is provided "as is", without any warranty. As far as the law allows, we are not responsible for any loss that comes from using it.</p>
<h2>Other sites</h2><p>We do not control the sites we link to, and we are not responsible for what they say or sell.</p>
<h2>Fair use of the site</h2><p>Do not try to break, overload or misuse the site.</p>
<h2>Changes</h2><p>We may change the site or these terms. The date at the top shows the latest version.</p>`,
    },
    {
      path: '/disclaimer/', name: 'Disclaimer', title: `Disclaimer | ${site.name}`, h1: 'Disclaimer', desc: 'These calculators give estimates, not tax, legal or financial advice. Read what that means.',
      body: `<p>Last updated ${DATE}.</p>
<p><b>The calculators and articles here are for general information only. They are not tax, legal, investment or financial advice.</b></p>
<h2>Tax results</h2><p>We use official numbers for the tax year shown on each page. But we cannot know everything about you. Other income, credits, local taxes, your Form W-4 and changes in the law can all change your real tax. Only your tax return gives the final amount.</p>
<h2>Savings, home and investment results</h2><p>Growth rates, home prices and inflation are guesses that you choose. Real results will be different. Investments can lose money, and past results do not promise future results.</p>
<h2>Not a government site</h2><p>We are not part of the IRS, the Social Security Administration or any state. Links to them are there to help you check our work.</p>
<h2>Talk to a professional</h2><p>Before a big decision, speak with a tax professional or a licensed financial adviser. The IRS offers <a href="https://www.irs.gov/individuals/free-tax-return-preparation-for-qualifying-taxpayers" rel="noopener">free tax help for people who qualify</a>.</p>`,
    },
    {
      path: '/affiliate-disclosure/', name: 'Affiliate disclosure', title: `Affiliate Disclosure | ${site.name}`, h1: 'Affiliate disclosure', desc: 'How affiliate links work on this site, how we label them, and what they never change.',
      body: `<p>Last updated ${DATE}.</p>
<p>Some pages may have affiliate links. If you click one and buy or sign up, the company may pay us. You pay the same price.</p>
<h2>How to spot them</h2><p>Every affiliate link sits in a box labeled "Affiliate link". Boxes labeled "Helpful tool, not an ad" have no payment behind them, and neither do the links in our sources.</p>
<h2>Our partners now</h2><ul><li>DealCheck, a rental property calculator, on the rent vs buy page.</li></ul>
<h2>What they never change</h2><ul><li>Calculator results and tax numbers.</li><li>Which official sources we use.</li><li>What we say about a product's limits or costs.</li></ul>
<h2>Why we use them</h2><p>They help keep the calculators free. You never have to use them.</p>
<p>We follow the US Federal Trade Commission rules on <a href="https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking" rel="noopener">clear disclosure</a>.</p>`,
    },
  ];
};
