// Tax numbers for ONE tax year. Every number comes from the official source in `src`.
// Each January: check every number against its source, change it here, run the tests, rebuild.
// s = single, m = married filing jointly, h = head of household.
export const YEAR = 2027;
export const CHECKED = 'December 20, 2026';
// States that had not published new numbers keep the year they come from: `yr` for income tax, `payYr` for payroll charges.
const OLD = 2026;

export const FED = {
  rates: [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37],
  from: {
    s: [0, 12800, 52025, 109125, 208325, 264550, 661375],
    m: [0, 25600, 104050, 218250, 416650, 529100, 793650],
    h: [0, 18250, 69650, 109100, 208300, 264550, 661350],
  },
  std: { s: 16600, m: 33200, h: 24925 },
  ctc: 2300, ctcPhase: { s: 200000, m: 400000, h: 200000 },
  ssRate: 0.062, ssBase: 192300, medRate: 0.0145,
  addMed: 0.009, addMedFrom: { s: 200000, m: 250000, h: 200000 }, addMedWithhold: 200000,
  seFactor: 0.9235, seFloor: 400,
  qbi: { rate: 0.2, start: { s: 208300, m: 416600, h: 208300 }, end: { s: 283300, m: 566600, h: 283300 }, min: 415, minQbi: 1030 },
  k401: 25500, k401Catch50: 8500, k401Catch60: 11750,
  ira: 7500, iraCatch50: 1100,
  rothPhase: { s: [158000, 173000], m: [250000, 260000], h: [158000, 173000] },
  iraPlanPhase: { s: [83000, 93000], m: [133000, 153000], h: [83000, 93000] }, iraSpousePhase: [250000, 260000],
  // The last date is January 15, 2028 moved past a Saturday and the Martin Luther King Jr. Day holiday, as the IRS does.
  estDue: ['April 15, 2027', 'June 15, 2027', 'September 15, 2027', 'January 18, 2028'],
};

export const FED_SRC = {
  brackets: ['IRS Revenue Procedure 2026-35 (2027 tax rates, standard deduction, child credit)', 'https://www.irs.gov/pub/irs-drop/rp-26-35.pdf'],
  es: ['IRS Form 1040-ES (estimated tax rules)', 'https://www.irs.gov/pub/irs-pdf/f1040es.pdf'],
  p505: ['IRS Publication 505 (withholding and estimated tax)', 'https://www.irs.gov/pub/irs-pdf/p505.pdf'],
  retire: ['IRS Notice 2026-66 (2027 retirement plan and IRA limits)', 'https://www.irs.gov/pub/irs-drop/n-26-66.pdf'],
  ss: ['Social Security Administration, 2027 wage base (Federal Register)', 'https://public-inspection.federalregister.gov/2026-21796.pdf'],
  ctc: ['IRS: Child Tax Credit', 'https://www.irs.gov/credits-deductions/individuals/child-tax-credit-and-credit-for-other-dependents'],
};

const flat = (r) => ({ s: [[0, r]], m: [[0, r]], h: [[0, r]] });
const B = (rates, s, m, h) => {
  const z = (a) => a.map((x, i) => [x, rates[i]]);
  return { s: z(s), m: z(m), h: z(h) };
};
const same = (a) => [a, a, a];
const T = (s, m, h) => ({ s, m, h });

/* Fields
   none: no state tax on wages
   base: 'agi' (default) | 'fed' (federal taxable income) | 'pa' (401(k) is taxed) | 'nj' (health premiums are taxed)
   br: brackets   std: standard deduction   ex: exemption for the filer(s)   dep: exemption per child
   credit: credit for the filer(s)   depCredit: credit per child
   pay: payroll items [label, rate, yearly wage base or 0, yearly maximum or 0]
   local: 'wage' | 'taxable' = the user can type a local rate on that base
   rule: special rule in engine.js   limit: what we do not model */
export const STATES = {
  AL: { name: 'Alabama', rule: 'AL', br: B([.02, .04, .05], [0, 500, 3000], [0, 1000, 6000], [0, 500, 3000]), ex: T(1500, 3000, 3000), local: 'wage',
    src: [['Alabama Department of Revenue, withholding tax tables, January 2026', 'https://www.revenue.alabama.gov/wp-content/uploads/2026/01/whbooklet_0126.pdf']],
    limit: 'Some Alabama cities and counties take a job tax from pay. Type the rate in the "Local tax" box to include it.' },
  AK: { name: 'Alaska', none: 1, payYr: 2027, pay: [['Alaska unemployment insurance', .005, 56900, 0]],
    src: [['Alaska Department of Labor, 2027 tax rates', 'https://labor.alaska.gov/estax/2027-experience-rates.html']] },
  AZ: { name: 'Arizona', rule: 'AZ', br: flat(.025), std: T(15750, 31500, 23625),
    src: [['Arizona Legislature, 2026 Laws, Chapter 140', 'https://www.azleg.gov/legtext/57leg/2R/laws/0140.pdf'], ['Arizona Department of Revenue', 'https://azdor.gov/']],
    limit: 'Arizona law says the standard deduction is adjusted for inflation. We could not find a published 2026 amount, so we use the base amount written in the law. Your real tax may be a little lower.' },
  AR: { name: 'Arkansas', rule: 'AR', std: T(2470, 4940, 2470),
    src: [['Arkansas DFA, Withholding Tax Formula', 'https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Formula.pdf']] },
  CA: { name: 'California', br: B([.01, .02, .04, .06, .08, .093, .103, .113, .123],
      [0, 11456, 27157, 42861, 59498, 75197, 384109, 460927, 768213],
      [0, 22912, 54314, 85722, 118996, 150394, 768218, 921854, 1536426],
      [0, 22927, 54316, 70018, 86654, 102356, 522385, 626864, 1044771]),
    over: [1000000, .01], std: T(5900, 11800, 11800), credit: T(158, 316, 158), depCredit: 491,
    payYr: 2027, pay: [['California SDI', .014, 0, 0]],
    src: [['California FTB, 2026 tax rate schedules', 'https://www.ftb.ca.gov/forms/2026/2026-540-tax-rate-schedules.pdf'], ['California FTB, Tax News October 2026 (deduction and credits)', 'https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/2026/10.html'], ['California EDD, payroll tax rates', 'https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/']],
    limit: 'California slowly removes the personal credits at high incomes. We do not model that, so tax at high incomes may be shown a little too low.' },
  CO: { name: 'Colorado', base: 'fed', br: flat(.044), payYr: 2027, pay: [['Colorado FAMLI (employee half)', .0043, 192300, 0]],
    src: [['Colorado FAMLI Division, 2027 premium rate notice', 'https://content.govdelivery.com/accounts/CODLE/bulletins/42d3518'], ['Colorado Department of Revenue, 2026 Form DR 0104EP', 'https://tax.colorado.gov/sites/default/files/documents/DR_0104EP_2026.pdf'], ['Colorado FAMLI, employer premiums', 'https://famli.colorado.gov/employers']],
    limit: 'Some Colorado cities charge a small flat monthly job tax. It is not included.' },
  CT: { name: 'Connecticut', rule: 'CT', br: B([.02, .045, .055, .06, .065, .069, .0699], [0, 10000, 50000, 100000, 200000, 250000, 500000], [0, 20000, 100000, 200000, 400000, 500000, 1000000], [0, 16000, 80000, 160000, 320000, 400000, 800000]),
    payYr: 2027, pay: [['Connecticut Paid Leave', .005, 192300, 0]],
    src: [['Connecticut DRS, 2026 Form CT-1040ES', 'https://portal.ct.gov/-/media/drs/forms/2025/income/ct1040es-flat0126.pdf'], ['CT Paid Leave, contributions', 'https://www.ctpaidleave.org/how-ct-paid-leave-works/contributions']] },
  DE: { name: 'Delaware', br: B([0, .022, .039, .048, .052, .0555, .066], ...same([0, 2000, 5000, 10000, 20000, 25000, 60000])), std: T(3250, 6500, 3250), credit: T(110, 220, 110), depCredit: 110,
    pay: [['Delaware Paid Leave (employee maximum)', .004, 184500, 0]], local: 'wage',
    src: [['Delaware Division of Revenue, 2026 estimated tax instructions', 'https://revenuefiles.delaware.gov/2025/PITForms_Instructions/Instructions/PIT-EST_Instructions_2026-01.pdf'], ['Delaware Department of Labor, Paid Leave FAQ', 'https://laborfiles.delaware.gov/main/pfl/PFML_Overview_FAQ.pdf']],
    limit: 'The paid leave amount is the most an employer can take from your pay. At smaller employers you pay less or nothing.' },
  DC: { name: 'Washington, D.C.', slug: 'washington-dc', br: B([.04, .06, .065, .085, .0925, .0975, .1075], ...same([0, 10000, 40000, 60000, 250000, 500000, 1000000])), std: T(15000, 30000, 22500),
    src: [['DC Office of Tax and Revenue, tax changes notice', 'https://otr.cfo.dc.gov/release/notice-oct-1-2026-tax-changes']] },
  FL: { name: 'Florida', none: 1, src: [['Florida Department of Revenue', 'https://floridarevenue.com/taxes/taxesfees/Pages/default.aspx']] },
  GA: { name: 'Georgia', br: flat(.0499), std: T(15000, 30000, 15000), dep: 5000,
    src: [['Georgia Department of Revenue, 2026 Employer\'s Tax Guide (updated September 2026)', 'https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-september-2026/download']],
    limit: 'Georgia cut its rate during 2026. Employers used 5.19% before May 11, 2026. The rate for the full year is 4.99%, so early 2026 paychecks were a little smaller than shown.' },
  HI: { name: 'Hawaii', br: B([.014, .032, .055, .064, .068, .072, .076, .079, .0825, .09, .10, .11],
      [0, 9600, 14400, 19200, 24000, 36000, 48000, 125000, 175000, 225000, 275000, 325000],
      [0, 19200, 28800, 38400, 48000, 72000, 96000, 250000, 350000, 450000, 550000, 650000],
      [0, 14400, 21600, 28800, 36000, 54000, 72000, 187500, 262500, 337500, 412500, 487500]),
    std: T(8000, 16000, 12000), ex: T(1144, 2288, 1144), dep: 1144, pay: [['Hawaii TDI (employee maximum)', .005, 78010.92, 0]],
    src: [['Hawaii Department of Taxation, FAQ', 'https://tax.hawaii.gov/faq/'], ['Hawaii Department of Taxation, Booklet A', 'https://files.hawaii.gov/tax/news/pubs/25BkltA.pdf'], ['Hawaii DCD, 2026 maximum weekly wage base', 'https://labor.hawaii.gov/dcd/files/2025/12/2026-Maximum-Weekly-Wage-Base.pdf']],
    limit: 'Hawaii TDI is shown at the most an employer can take. Some employers pay it for you.' },
  ID: { name: 'Idaho', base: 'fed', br: B([0, .053], [0, 4811], [0, 9622], [0, 9622]),
    src: [['Idaho State Tax Commission, individual income tax rates', 'https://tax.idaho.gov/taxes/income-tax/individual-income/individual-income-tax-rate-schedule/']],
    limit: 'The small income band taxed at 0% is the last amount Idaho published (tax year 2025). The 2026 amount should change your tax by only a few dollars. Idaho child credits are not included.' },
  IL: { name: 'Illinois', rule: 'IL', br: flat(.0495), ex: T(2925, 5850, 2925), dep: 2925,
    src: [['Illinois Department of Revenue, exemption amount', 'https://tax.illinois.gov/questionsandanswers/answer.851.html']] },
  IN: { name: 'Indiana', yr: 2027, br: flat(.029), ex: T(1000, 2000, 1000), dep: 2500, local: 'taxable',
    src: [['Indiana Department of Revenue, tax rates', 'https://www.in.gov/dor/resources/tax-rates-and-reports/rates-fees-and-penalties/'], ['Indiana DOR, Departmental Notice #1 (county rates)', 'https://secure.in.gov/dor/files/dn01.pdf']],
    limit: 'Every Indiana county has its own income tax. Type your county rate in the "Local tax" box to include it.' },
  IA: { name: 'Iowa', base: 'fed', br: flat(.038), credit: T(40, 80, 80), depCredit: 40,
    src: [['Iowa Department of Revenue, 2026 tax rates', 'https://revenue.iowa.gov/press-release/2025-10-21/idr-announces-2026-individual-income-tax-and-interest-rates']],
    limit: 'Some Iowa school districts add a surtax. It is not included.' },
  KS: { name: 'Kansas', br: B([.052, .0558], [0, 23000], [0, 46000], [0, 23000]), std: T(3605, 8240, 6180), ex: T(9160, 18320, 11480), dep: 2320,
    src: [['Kansas Department of Revenue, 2026 income tax booklet', 'https://www.ksrevenue.gov/incomebook26.html']] },
  KY: { name: 'Kentucky', br: flat(.035), std: T(3360, 3360, 3360), local: 'wage',
    src: [['Kentucky Department of Revenue, 2026 Withholding Formula', 'https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf']],
    limit: 'Many Kentucky cities and counties take a job tax from pay. Type the rate in the "Local tax" box to include it.' },
  LA: { name: 'Louisiana', br: flat(.03), std: T(12838, 25676, 25676),
    src: [['Louisiana Department of Revenue, Bulletin 26-019', 'https://dam.ldr.la.gov/lawspolicies/RIB%2026-019.pdf']] },
  ME: { name: 'Maine', rule: 'ME', br: B([.058, .0675, .0715, .0915], [0, 27400, 64850, 1000000], [0, 54850, 129750, 1500000], [0, 41100, 97300, 1500000]), std: T(15700, 31400, 23550), ex: T(5300, 10600, 5300),
    pay: [['Maine Paid Leave (employee maximum)', .005, 184500, 0]],
    src: [['Maine Revenue Services, 2026 tax rate schedules', 'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/2026-05/ind_tax_rate_sched_2026_rev.pdf'], ['Maine law, Title 36, section 5124-C (standard deduction)', 'https://legislature.maine.gov/statutes/36/title36sec5124-C.html']],
    limit: 'Maine\'s dependent credit is not included, so tax for parents may be shown a little too high.' },
  MD: { name: 'Maryland', rule: 'MD', br: B([.02, .03, .04, .0475, .05, .0525, .055, .0575, .0625, .065], [0, 1000, 2000, 3000, 100000, 125000, 150000, 250000, 500000, 1000000], [0, 1000, 2000, 3000, 150000, 175000, 225000, 300000, 600000, 1200000], [0, 1000, 2000, 3000, 150000, 175000, 225000, 300000, 600000, 1200000]),
    std: T(3400, 6800, 6800), counties: 1,
    src: [['Comptroller of Maryland, 2026 withholding tax facts', 'https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/legal-publications/facts/withholding-tax-facts-2026.pdf']],
    limit: 'Maryland\'s guide gives a $3,400 standard deduction. We use double that for joint and head-of-household filers.' },
  MA: { name: 'Massachusetts', rule: 'MA', br: B([.05, .09], ...same([0, 1107750])), ex: T(4400, 8800, 6800), dep: 1000,
    payYr: 2027, pay: [['Massachusetts Paid Leave (employee maximum)', .0046, 192300, 0]],
    src: [['Mass.gov, tax rates', 'https://www.mass.gov/info-details/massachusetts-tax-rates'], ['Mass.gov, personal exemptions', 'https://www.mass.gov/info-details/personal-income-tax-exemptions'], ['Mass.gov, 4% surtax', 'https://www.mass.gov/info-details/massachusetts-4-surtax-on-taxable-income'], ['Mass.gov, Paid Family and Medical Leave rates', 'https://www.mass.gov/info-details/paid-family-and-medical-leave-employer-contribution-rates-and-calculator']] },
  MI: { name: 'Michigan', br: flat(.0425), ex: T(5900, 11800, 5900), dep: 5900, local: 'wage',
    src: [['Michigan Department of Treasury, 2026 withholding information', 'https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information']],
    limit: 'Detroit, Grand Rapids and some other Michigan cities have their own income tax. Type the rate in the "Local tax" box to include it.' },
  MN: { name: 'Minnesota', rule: 'MN', br: B([.0535, .068, .0785, .0985], [0, 33310, 109430, 203150], [0, 48700, 193480, 337930], [0, 41010, 164800, 270060]), std: T(15300, 30600, 23000), dep: 5300,
    pay: [['Minnesota Paid Leave (employee half)', .0044, 185000, 0]],
    src: [['Minnesota Department of Revenue, rates and brackets', 'https://www.revenue.state.mn.us/minnesota-income-tax-rates-and-brackets'], ['Minnesota Department of Revenue, 2026 deduction and exemption', 'https://www.revenue.state.mn.us/press-release/2025-12-16/minnesota-income-tax-brackets-standard-deduction-and-dependent-exemption'], ['Minnesota Paid Leave, premium rates', 'https://pl.mn.gov/resources/calculators/premium-rate-and-contributions']],
    limit: 'Minnesota\'s own child tax credit is not included.' },
  MS: { name: 'Mississippi', yr: 2027, br: B([0, .0375], ...same([0, 10000])), std: T(2300, 4600, 3400), ex: T(6000, 12000, 9500), dep: 1500,
    src: [['Mississippi Department of Revenue, tax rates by year', 'https://www.dor.ms.gov/general-information'], ['Mississippi Department of Revenue, withholding tables (2026 exemptions and deductions)', 'https://www.dor.ms.gov/sites/default/files/tax-forms/business/89700251revised1.13.2026.pdf']] },
  MO: { name: 'Missouri', rule: 'MO', br: B([0, .02, .025, .03, .035, .04, .045, .047], ...same([0, 1348, 2696, 4044, 5392, 6740, 8088, 9436])), std: FED.std, local: 'wage',
    src: [['Missouri Department of Revenue, tax year changes', 'https://dor.mo.gov/taxation/individual/tax-types/income/year-changes/'], ['Missouri law, section 143.171 (federal tax deduction)', 'https://revisor.mo.gov/main/OneSection.aspx?section=143.171']],
    limit: 'Kansas City and St. Louis have their own tax on earnings. Type the rate in the "Local tax" box to include it.' },
  MT: { name: 'Montana', base: 'fed', br: B([.047, .0565], [0, 47500], [0, 95000], [0, 71250]),
    src: [['Montana Department of Revenue, House Bill 337', 'https://revenue.mt.gov/news/recent-news/HB-337']] },
  NE: { name: 'Nebraska', br: B([.0246, .0351, .0455], [0, 4130, 24760], [0, 8250, 49530], [0, 7700, 39620]), std: T(8850, 17700, 12950), credit: T(176, 352, 176), depCredit: 176,
    src: [['Nebraska Department of Revenue, 2026 tax calculation schedule', 'https://revenue.nebraska.gov/sites/default/files/doc/tax-forms/2026/2026_tax_calculation_schedule.pdf']] },
  NV: { name: 'Nevada', none: 1, src: [['Nevada Department of Taxation', 'https://tax.nv.gov/']] },
  NH: { name: 'New Hampshire', none: 1, src: [['New Hampshire Department of Revenue Administration', 'https://www.revenue.nh.gov/']] },
  NJ: { name: 'New Jersey', base: 'nj', br: {
      s: [[0, .014], [20000, .0175], [35000, .035], [40000, .05525], [75000, .0637], [500000, .0897], [1000000, .1075]],
      m: [[0, .014], [20000, .0175], [50000, .0245], [70000, .035], [80000, .05525], [150000, .0637], [500000, .0897], [1000000, .1075]],
      h: [[0, .014], [20000, .0175], [50000, .0245], [70000, .035], [80000, .05525], [150000, .0637], [500000, .0897], [1000000, .1075]] },
    ex: T(1000, 2000, 1000), dep: 1500,
    pay: [['New Jersey unemployment and workforce funds', .00425, 44800, 0], ['New Jersey disability insurance', .0019, 171100, 0], ['New Jersey family leave insurance', .0023, 171100, 0]],
    src: [['New Jersey Division of Taxation, rate schedules', 'https://www.nj.gov/treasury/taxation/pdf/current/njtaxratesch.pdf'], ['New Jersey Department of Labor, 2026 benefit rates', 'https://www.nj.gov/labor/lwdhome/press/2025/20251229_newbenefitrates2026.shtml']],
    limit: 'New Jersey usually taxes the health premiums you pay from your paycheck, so we do not subtract them for state tax.' },
  NM: { name: 'New Mexico', rule: 'NM', br: B([.015, .032, .043, .047, .049, .059], [0, 5500, 16500, 33500, 66500, 210000], [0, 8000, 25000, 50000, 100000, 315000], [0, 8000, 25000, 50000, 100000, 315000]), std: FED.std,
    src: [['New Mexico Taxation and Revenue, tax rate tables', 'https://realfile.tax.newmexico.gov/2025trt.pdf']],
    limit: 'New Mexico has extra help for low incomes and families that is not included. If you earn little, your real tax may be lower.' },
  NY: { name: 'New York', rule: 'NY', br: B([.039, .044, .0515, .054, .059, .0685, .0965, .103, .109],
      [0, 8500, 11700, 13900, 80650, 215400, 1077550, 5000000, 25000000],
      [0, 17150, 23600, 27900, 161550, 323200, 2155350, 5000000, 25000000],
      [0, 12800, 17650, 20900, 107650, 269300, 1616450, 5000000, 25000000]), std: T(8000, 16050, 11200), dep: 1000, nyc: 1,
    payYr: 2027, pay: [['New York Paid Family Leave', .00452, 0, 451.81], ['New York disability insurance', .005, 0, 31.2]],
    src: [['New York Tax Department, 2026 Form IT-2105-I', 'https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf'], ['New York DFS, 2027 Paid Family Leave rate decision', 'https://www.dfs.ny.gov/apps-and-licensing/health-insurers/pfl-rate-decision-2027-page'], ['New York Workers\' Compensation Board, disability benefits', 'https://www.wcb.ny.gov/content/main/DisabilityBenefits/employer-disability-benefits.jsp']],
    limit: 'New York\'s small household credit and child credits are not included.' },
  NC: { name: 'North Carolina', br: flat(.0399), std: T(12750, 25500, 19125),
    src: [['NCDOR, standard deduction', 'https://www.ncdor.gov/taxes-forms/individual-income-tax/filing-topics/north-carolina-standard-deduction-or-north-carolina-itemized-deductions'], ['NCDOR, tax rate schedules', 'https://www.ncdor.gov/taxes-forms/individual-income-tax/tax-rate-schedules']],
    limit: 'North Carolina\'s child deduction is not included, so tax for parents may be shown a little too high.' },
  ND: { name: 'North Dakota', base: 'fed', br: B([0, .0195, .025], [0, 49575, 250400], [0, 82800, 304850], [0, 66400, 277600]),
    src: [['North Dakota Tax Commissioner, 2026 Form ND-1ES', 'https://www.tax.nd.gov/sites/www/files/documents/forms/individual/2025-iit/28709-form-nd-1es-2026.pdf']] },
  OH: { name: 'Ohio', rule: 'OH', local: 'wage',
    src: [['Ohio Department of Taxation, 2026 IT 1040 booklet (draft)', 'https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/forms/DRAFTS/2026/it1040-booklet-draft.pdf']],
    limit: 'Most Ohio cities tax pay, and some school districts do too. Type the rate in the "Local tax" box to include it. The state numbers come from Ohio\'s draft 2026 booklet.' },
  OK: { name: 'Oklahoma', br: B([0, .025, .035, .045], [0, 3750, 4900, 7200], [0, 7500, 9800, 14400], [0, 7500, 9800, 14400]), std: T(6350, 12700, 9350), ex: T(1000, 2000, 1000), dep: 1000,
    src: [['Oklahoma Tax Commission, Form 511 packet', 'https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/individuals/current/511-Pkt.pdf']] },
  OR: { name: 'Oregon', rule: 'OR', br: B([.0475, .0675, .0875, .099], [0, 4550, 11400, 125000], [0, 9100, 22800, 250000], [0, 9100, 22800, 250000]), std: T(2900, 5800, 4650),
    pay: [['Oregon transit tax', .001, 0, 0], ['Paid Leave Oregon', .006, 184500, 0]],
    src: [['Oregon Department of Revenue, 2026 Publication OR-ESTIMATE', 'https://www.oregon.gov/dor/forms/FormsPubs/publication-or-estimate_101-026_2026.pdf'], ['Oregon DOR, 2026 withholding formulas', 'https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2026.pdf'], ['Paid Leave Oregon', 'https://paidleave.oregon.gov/employers-overview/']],
    limit: 'Portland-area taxes on high incomes are not included.' },
  PA: { name: 'Pennsylvania', base: 'pa', br: flat(.0307), pay: [['Pennsylvania unemployment', .0007, 0, 0]], local: 'wage',
    src: [['Pennsylvania Department of Revenue, tax rates', 'https://www.pa.gov/agencies/revenue/resources/tax-rates'], ['Pennsylvania UC tax highlights', 'https://www.pa.gov/agencies/dli/resources/for-employers-and-educators/how-to-file/uc-tax/yearly-tax-highlights']],
    limit: 'Most Pennsylvania towns have a local earned income tax. Type the rate in the "Local tax" box to include it.' },
  RI: { name: 'Rhode Island', rule: 'RI', br: B([.0375, .0475, .0599], ...same([0, 82050, 186450])), std: T(11200, 22400, 16800), ex: T(5250, 10500, 5250), dep: 5250,
    pay: [['Rhode Island TDI', .011, 100000, 0]],
    src: [['Rhode Island Division of Taxation, 2026 adjustments', 'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf'], ['Rhode Island DLT, 2026 TDI rate', 'https://dlt.ri.gov/press-releases/2026-tax-rates-unemployment-insurance-and-temporary-disability-insurance']] },
  SC: { name: 'South Carolina', rule: 'SC', br: B([.0199, .0521], ...same([0, 30000])),
    src: [['South Carolina Department of Revenue, H.4216 information', 'https://dor.sc.gov/news/information-about-h-4216']],
    limit: 'South Carolina\'s extra deduction for children is not included, so tax for parents may be shown too high.' },
  SD: { name: 'South Dakota', none: 1, src: [['South Dakota Department of Revenue', 'https://dor.sd.gov/']] },
  TN: { name: 'Tennessee', none: 1, src: [['Tennessee Department of Revenue', 'https://www.tn.gov/revenue.html']] },
  TX: { name: 'Texas', none: 1, src: [['Texas Comptroller, taxes', 'https://comptroller.texas.gov/taxes/']] },
  UT: { name: 'Utah', rule: 'UT', br: flat(.0445),
    src: [['Utah State Tax Commission, forms and publications', 'https://tax.utah.gov/forms-pubs-revisions/'], ['Utah State Tax Commission, taxpayer tax credit', 'https://incometax.utah.gov/credits/taxpayer-tax-credit']],
    limit: 'Utah\'s taxpayer credit uses amounts that change each year. We use the 2026 rate with the last published (2025) credit limits, so the result may be off by a few dollars.' },
  VT: { name: 'Vermont', br: B([.0335, .066, .076, .0875], [0, 50750, 122850, 256300], [0, 84700, 204750, 312050], [0, 68000, 175500, 284150]), std: T(7850, 15700, 11800), ex: T(5400, 10800, 5400), dep: 5400,
    src: [['Vermont Department of Taxes, 2026 Form IN-114 instructions', 'https://tax.vermont.gov/sites/tax/files/documents/IN-114-Instr-2026.pdf']],
    limit: 'Your employer may also take up to 0.11% for Vermont\'s child care contribution. It is not included.' },
  VA: { name: 'Virginia', br: B([.02, .03, .05, .0575], ...same([0, 3000, 5000, 17000])), std: T(8750, 17500, 8750), ex: T(930, 1860, 930), dep: 930,
    src: [['Virginia Tax, 2026 Form 760 instructions', 'https://www.tax.virginia.gov/sites/default/files/vatax-pdf/2026-760-instructions.pdf']] },
  WA: { name: 'Washington', none: 1, payYr: 2027, pay: [['Washington Paid Leave (employee share)', .008484, 192300, 0], ['WA Cares Fund', .0058, 0, 0]],
    src: [['Washington ESD, 2027 Paid Leave premium', 'https://esd.wa.gov/about-us/news-release/2026/paid-family-medical-leave-premium-rate-increases-12-2027'], ['Washington Paid Leave, updates', 'https://paidleave.wa.gov/updates/']] },
  WV: { name: 'West Virginia', br: B([.0211, .0281, .0316, .0422, .0458], ...same([0, 10000, 25000, 40000, 60000])), ex: T(2000, 4000, 2000), dep: 2000,
    src: [['West Virginia Tax Division, income tax reduction', 'https://tax.wv.gov/Individuals/Pages/PersonalIncomeTaxReductionBill.aspx']],
    limit: 'Some West Virginia cities charge a small weekly job fee. It is not included.' },
  WI: { name: 'Wisconsin', rule: 'WI', br: B([.035, .044, .053, .0765], [0, 15110, 51950, 332720], [0, 20150, 69260, 443630], [0, 15110, 51950, 332720]), ex: T(700, 1400, 700), dep: 700,
    src: [['Wisconsin Department of Revenue, 2026 Form 1-ES instructions', 'https://www.revenue.wi.gov/TaxForms2026/2026-Form1-ES-Inst.pdf']] },
  WY: { name: 'Wyoming', none: 1, src: [['Wyoming Department of Revenue', 'https://revenue.wyo.gov/']] },
};
for (const s of Object.values(STATES)) {
  s.slug ??= s.name.toLowerCase().replace(/[^a-z]+/g, '-');
  s.yr ??= s.none ? YEAR : OLD;
  if (s.pay) s.payYr ??= OLD;
}

/** Plain words about any state numbers that are not from YEAR yet. */
export function stateYearNote(code) {
  const S = STATES[code], out = [];
  if (S.yr < YEAR) out.push(`${S.name} had not published all of its ${YEAR} income tax numbers when we last checked (${CHECKED}), so state income tax uses its ${S.yr} numbers.`);
  if (S.pay && S.payYr < YEAR) out.push(`${S.name} payroll charges use ${S.payYr} rates.`);
  return out.join(' ');
}

// Maryland county tax, on Maryland taxable income. A number is a flat rate.
export const MD_COUNTIES = {
  'Baltimore City': .032, Allegany: .032,
  'Anne Arundel': { s: [[0, .027], [50000, .0294], [400000, .032]], m: [[0, .027], [75000, .0294], [480000, .032]] },
  'Baltimore County': .032, Calvert: .032, Caroline: .032, Carroll: .0303, Cecil: .0274, Charles: .0303, Dorchester: .033,
  Frederick: { s: [[0, .0225], [25000, .0275], [50000, .0296], [150000, .032]], m: [[0, .0225], [25000, .0275], [100000, .0296], [250000, .032]] },
  Garrett: .0265, Harford: .0306, Howard: .032, Kent: .033, Montgomery: .032, "Prince George's": .032, "Queen Anne's": .032, "St. Mary's": .032,
  Somerset: .032, Talbot: .024, Washington: .0295, Wicomico: .032, Worcester: .0225,
};
// New York City resident tax, on New York taxable income.
export const NYC = {
  s: [[0, .03078], [12000, .03762], [25000, .03819], [50000, .03876]],
  m: [[0, .03078], [21600, .03762], [45000, .03819], [90000, .03876]],
  h: [[0, .03078], [14400, .03762], [30000, .03819], [60000, .03876]],
};
export const YONKERS = 0.1675; // share of New York State tax
