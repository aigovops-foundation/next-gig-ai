/* ---------- What does it pay? (#pay) ----------
   A static guide page: every line is fixed text written here, nothing stored is shown and
   nothing is sent. It links to pay sources around the world and says what each one counts, how
   fresh it is and how it is gathered. Keep every fact to what its source says, and update
   PAY_CHECKED when you re-check them. Levels.fyi's terms limit copying its salary data, so this
   page links to its report and quotes one rounded figure for comparison; don't paste its tables. */
const PAY_CHECKED = 'Dec 21, 2026';
const PAY_RULES = [
  'Check at least two sources: one official survey, plus real job ads or pay reports from workers.',
  'Compare like with like. Base pay, bonus and stock are different things, and so are hourly, monthly and yearly figures, before or after tax.',
  'Look for the median for your job, place and level. Half of people earn more and half earn less. An average is pulled up by a few very high earners.',
];
// [place, source name, address, what it shows, how fresh, how it is gathered, watch out]
const PAY_JOBS = [
  [
    'United States',
    'Bureau of Labor Statistics: pay by job',
    'https://www.bls.gov/oes/',
    'Wages for about 830 jobs, for the country, states and metro areas.',
    'May 2025 figures, published in May 2026.',
    'A government survey of about 1.1 million workplaces, combined over three years.',
    'Leaves out overtime, year-end style bonuses and benefits.',
  ],
  [
    'Canada',
    'Job Bank: compare wages',
    'https://www.jobbank.gc.ca/trend-analysis/search-wages',
    'Low, median and high wages for 516 jobs, by province and region.',
    'Mostly 2024 and 2025 pay, updated each year, usually in the fall.',
    'Mainly Statistics Canada’s Labour Force Survey of households.',
    'Leaves out benefits, and doesn’t adjust for years of experience.',
  ],
  [
    'United Kingdom',
    'Office for National Statistics: pay by job',
    'https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours/datasets/occupation4digitsoc2010ashetable14',
    'Weekly, hourly and yearly pay for detailed job groups.',
    'April 2026 figures, published in October 2026. They are provisional until 2027.',
    'Employers report pay for a 1% sample of employees, picked from tax records.',
    'It is a spreadsheet to download. Small job groups can have gaps.',
  ],
  [
    'Germany',
    'Entgeltatlas, from the Federal Employment Agency (in German)',
    'https://web.arbeitsagentur.de/entgeltatlas/',
    'Median monthly pay before tax, by job group and region.',
    'Pay as of December 31, 2025.',
    'Employers’ social insurance records.',
    'Full-time employees only. Pay above €8,050 a month shows only as “more than €8,050”.',
  ],
  [
    'Switzerland',
    'Salarium, from the Federal Statistical Office',
    'https://www.salarium.bfs.admin.ch/',
    'An estimate of typical pay from your industry, region, job group, education and age.',
    'Built on a national pay survey that runs every two years.',
    'Employers report the pay of their staff.',
    'Pick the job group that matches what you do, not your title.',
  ],
  [
    'Singapore',
    'Ministry of Manpower: Occupational Wages',
    'https://stats.mom.gov.sg/Pages/Occupational-Wages-Tables2025.aspx',
    'Median monthly pay by job and industry, with the middle half of the range.',
    'June 2025 figures, published in June 2026.',
    'A government survey of 5,232 private employers.',
    'Full-time residents at firms with 25 or more staff. Leaves out bonuses and stock.',
  ],
  [
    'Japan',
    'job tag, from the Ministry of Health, Labour and Welfare (in Japanese)',
    'https://shigoto.mhlw.go.jp/User/',
    'Yearly and hourly pay on each job’s page, plus a search by pay.',
    '2025 survey figures, added in April 2026.',
    'The national Basic Survey on Wage Structure.',
    'The figures are for job groups, so check that the description fits yours.',
  ],
  [
    'Australia',
    'Bureau of Statistics: Employee earnings',
    'https://www.abs.gov.au/statistics/labour/earnings-and-working-conditions/employee-earnings/latest-release',
    'Median weekly and hourly pay for broad job groups.',
    'August 2025 figures, published in December 2025.',
    'A government survey of households.',
    'Broad groups such as professionals or managers, not single job titles. Weekly figures include part-time work.',
  ],
  [
    'Mexico',
    'Data México, from the Ministry of Economy (in Spanish and English)',
    'https://www.economia.gob.mx/datamexico/es/profile/occupation/profesionistas-y-tecnicos',
    'Average monthly pay by job group, for formal and informal work.',
    'First quarter of 2026 when we checked.',
    'Public data brought together by the ministry.',
    'Averages, not medians. The site itself warns that some of its pay figures are imprecise.',
  ],
];
const PAY_WORLD = [
  [
    'More than 160 countries',
    'WageIndicator Salary Check',
    'https://wageindicator.org/work/salary/check-countries',
    'Estimated pay for your job and experience, in many languages. A good first stop in Africa, Latin America and much of Asia.',
    'Uses the past five years of data and is updated twice a year.',
    'People choose to fill in a survey, mostly online. In some countries it is done face to face.',
    'WageIndicator says its survey doesn’t represent all workers. Leaves out bonuses.',
  ],
  [
    'Many countries, in one format',
    'International Labour Organization: wages',
    'https://ilostat.ilo.org/topics/wages/',
    'Average and median earnings by country, with broad job groups.',
    'Varies by country.',
    'Each country’s own official surveys and records.',
    'Countries measure pay in different ways, so compare them with care.',
  ],
  [
    'Mostly high-income countries',
    'OECD: average annual wages',
    'https://www.oecd.org/en/data/indicators/average-annual-wages.html',
    'One average yearly wage for each country, as if everyone worked full time.',
    'A new figure each year. Check the latest year on the chart.',
    'Calculated from national statistics.',
    'Tells you about the country, not about your job.',
  ],
  [
    'European Union',
    'Eurostat: earnings statistics',
    'https://ec.europa.eu/eurostat/statistics-explained/index.php/Earnings_statistics',
    'Median hourly pay by country, in euros and adjusted for prices.',
    'October 2022 figures. The survey runs every four years.',
    'A survey of employers with 10 or more staff.',
    'Older than the national sources above. Leaves out very small firms and public administration.',
  ],
  [
    'India',
    'Periodic Labour Force Survey, from the statistics ministry',
    'https://www.mospi.gov.in/uploads/latestReleases/latest_release_1774607827733_3e8964a9-268b-4cc9-ad65-cfc8a9e32f08_Press_note_AR_PLFS_2025_23032025_V2.1_26032026_final.pdf',
    'Average earnings for salaried and self-employed people, for women and men.',
    'January to December 2025.',
    'A government survey of about 270,000 households.',
    'Averages, with no figures by job title in the summary.',
  ],
  [
    'South Africa',
    'Statistics South Africa: Quarterly Employment Statistics',
    'https://www.statssa.gov.za/publications/P0277/P0277March2026.pdf',
    'Average monthly earnings by industry.',
    'February 2026 figures. A new edition comes out each quarter.',
    'A government survey of about 20,000 employers.',
    'Formal jobs outside farming only, by industry and not by job title.',
  ],
];
const PAY_ABROAD = [
  'An exchange rate alone misleads. Rent, food and health care cost less in some countries, so the same money goes further. The World Bank publishes price-adjusted rates (called PPP) that allow for this.',
  'Ask what comes with the pay: health insurance, pension, paid leave, notice period and a 13th month of pay. These change the real value a lot.',
  'Check hours and tax. Pay is often quoted before tax, per month in some countries and per year in others.',
  'For a remote job, ask which country’s pay scale applies, which currency you are paid in and who your legal employer is.',
];
const PAY_RIGHTS = [
  'European Union: new rules say employers must tell you the starting pay or range in the job ad or before the interview, and can’t ask what you earned before. Each country has to put this into its own law, and by September 2026 many had not finished, so check yours.',
  'United States: there is no national rule, but several states, including California, Colorado, Illinois, New York and Washington, require a pay range in many job ads.',
  'Anywhere: you can ask. Try “What range is budgeted for this role?” before you give a number of your own.',
];
const PAY_STEPS = [
  'Write down the official median for your job, in the place where you would work.',
  'Add the pay ranges from five current job ads for the same job and level.',
  'If stock or a big bonus is part of the offer, compare the whole package on Levels.fyi, and compare base pay separately.',
  'Set the lowest number you would accept, before anyone asks. Talk it over with your pod.',
];
const PAY_SOURCES = [
  ['Levels.fyi End of Year Report 2026', 'https://www.levels.fyi/2026'],
  [
    'Bureau of Labor Statistics: software developers',
    'https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm',
  ],
  [
    'European Commission: new rules on pay transparency',
    'https://commission.europa.eu/news-and-media/news/new-eu-rules-pay-transparency-explained-2026-06-05_en',
  ],
  [
    'Eversheds Sutherland: where each EU country stands (September 2026)',
    'https://www.eversheds-sutherland.com/en/united-kingdom/insights/eu-pay-transparency-directive-snapshot-update-september-2026',
  ],
  [
    'Brightmine: US pay transparency laws by state',
    'https://www.brightmine.com/us/resources/hr-compliance/pay-transparency/u-s-pay-transparency-laws-by-state-and-locality/',
  ],
  ['World Bank: how PPP works', 'https://www.worldbank.org/en/programs/icp/faq'],
];
const payList = (a, tag = 'ul') =>
  `<${tag} style="margin:0;padding-left:20px">${a.map((x) => `<li style="margin-bottom:6px">${esc(x)}</li>`).join('')}</${tag}>`;
const payCards = (a) =>
  `<div class="roles" style="margin-bottom:16px">${a.map(([place, name, url, shows, fresh, how, watch]) => `<article class="panel role"><h4 style="margin:0 0 4px">${esc(place)}</h4><a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a><dl style="margin:0"><dt>What it shows</dt><dd>${esc(shows)}</dd><dt>How fresh</dt><dd>${esc(fresh)}</dd><dt>How it is gathered</dt><dd>${esc(how)}</dd><dt>Watch out</dt><dd>${esc(watch)}</dd></dl></article>`).join('')}</div>`;
V.pay =
  () => `<h2>What does it pay?</h2><p class="lede">Look up pay before you set your floor or answer “What are your salary expectations?”. Pay sites disagree because they count different people and different kinds of pay. Here are places to check around the world, and what each one really counts.</p>
<section class="panel" style="margin-bottom:16px;border:2px solid var(--acc)"><h3 style="margin-top:0">Three rules before you trust a number</h3>${payList(PAY_RULES, 'ol')}</section>
<h3>New: the Levels.fyi 2026 pay report</h3><section class="panel" style="margin-bottom:16px"><p style="margin-top:0">A yearly look at tech pay around the world, with medians for the US, Canada, Europe and India, and for cities, companies and levels. It draws on about 192,000 pay reports that people sent in from more than 150 countries, from January 1 to December 7, 2026.</p><p><b>Good for:</b> <span>comparing tech offers, above all when stock is a big part of the pay.</span></p><p><b>Watch out:</b> <span>Levels.fyi says its reports lean toward large tech companies and include stock and bonus, so its medians run higher than government surveys.</span></p><p><b>See the gap:</b> <span>the report puts US software engineers at about $202,000 a year in total pay. The US government survey puts software developers at about $136,000 in wages (May 2025). They count different people and different pay.</span></p><p>If your job isn’t in tech, or the employer is a small firm, a school, a hospital or a nonprofit, start with the official sources below.</p><div class="row"><a class="btn pri mini" href="https://www.levels.fyi/2026" target="_blank" rel="noopener">Open the Levels.fyi report</a></div></section>
<h3>Official pay by job</h3><p class="small" style="margin-top:0">Free government sources that let you look up a job or a job group.</p>${payCards(PAY_JOBS)}
<h3>Your country isn’t listed, or you want to compare countries</h3>${payCards(PAY_WORLD)}
<h3>Comparing pay between countries</h3><section class="panel" style="margin-bottom:16px">${payList(PAY_ABROAD)}</section>
<h3>Your right to see a pay range</h3><section class="panel" style="margin-bottom:16px">${payList(PAY_RIGHTS)}</section>
<h3>Turn it into your number</h3><section class="panel" style="margin-bottom:16px">${payList(PAY_STEPS, 'ol')}<div class="row"><a class="btn mini" href="#tools">Save your minimum in Tools, under Sign-up answers</a></div></section>
<section class="panel"><h3 style="margin-top:0">More sources</h3><ul style="margin:0;padding-left:20px">${PAY_SOURCES.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul><p class="small">${esc(`Checked ${PAY_CHECKED}. Each source updates on its own schedule, so look for its newest figures.`)}</p><p class="small">Next Gig isn’t connected to any of these sources and earns nothing from these links. General guidance, not legal or financial advice.</p></section>`;
