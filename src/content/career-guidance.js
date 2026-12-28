const PLAN = [
  {
    id: 'd0',
    t: 'Days 0 to 7: stabilize',
    items: [
      [
        'd0a',
        'File for unemployment now (US: your state unemployment office; Canada: EI, up to $729 a week in 2026).',
      ],
      [
        'd0b',
        'Read the separation agreement before you sign. Note every deadline: severance, release, equity, non-compete, internal-transfer window.',
      ],
      [
        'd0c',
        'Check when health coverage ends. In the US, COBRA has a 60-day election window; compare a spouse plan or the ACA marketplace.',
      ],
      ['d0d', 'Set your runway: how many months of expenses you can cover.'],
      [
        'd0r',
        'Take the Where am I check-in: how you feel, your values, what you enjoy, what is next. Repeat the two-minute feelings check weekly.',
      ],
      [
        'd0e',
        'Join a pod of 4 to 6 seekers with a weekly 45-minute stand-up and a shared tracker (Pod tab).',
      ],
      ['d0f', 'Write a one-line target: role family, level, location, salary floor.'],
      ['d0g', 'Tell your network your target, and ask each person for 3 intros.'],
    ],
  },
  {
    id: 'd1',
    t: 'Days 8 to 30: rebuild your signal',
    items: [
      [
        'd1a',
        'Rewrite your LinkedIn headline and About around target-role outcomes (Profile tab); add verified AI skills.',
      ],
      [
        'd1b',
        'Build one proof-of-work artifact for the target role: an eval harness, a governance policy pack, or an agent demo.',
      ],
      ['d1c', 'Start one credential your target employers name. Finish it within 30 days or drop it.'],
      [
        'd1d',
        'Set up agents: Jack & Jill, the LinkedIn job tracker, and one of Jobright, Simplify or Teal. Review every application before it goes.',
      ],
      ['d1e', 'Pod ritual: bring 2 warm leads and 1 ask every week.'],
    ],
  },
  {
    id: 'd2',
    t: 'Days 31 to 60: run the pipeline',
    items: [
      ['d2a', 'List 20 to 30 named target companies. Find one insider at each and ask for 20 minutes.'],
      ['d2b', 'Hold 5 or more conversations a week. Send few, high-fit, referred applications.'],
      [
        'd2c',
        'Do mock interviews with your pod and an AI coach. Debrief each real interview within 24 hours.',
      ],
      ['d2d', "Share the leads that don't fit you."],
      [
        'd2e',
        'Screen every recruiter for scams: no payments, no ID or bank details before a verified offer (see Spot a job scam).',
      ],
    ],
  },
  {
    id: 'd3',
    t: 'Days 61 to 90: convert and keep going',
    items: [
      [
        'd3a',
        'Negotiate with pod support, against your floor and market medians (Levels.fyi, posted pay ranges).',
      ],
      [
        'd3b',
        'Take bridge work if you need it: fractional governance, contract FDE, AI-training marketplaces.',
      ],
      ['d3c', 'After you land, stay in the pod for 30 days as a referrer.'],
    ],
  },
  {
    id: 'd4',
    t: 'Still employed? Skill up before you need to',
    items: [
      ['d4a', "Volunteer for your company's AI rollout, governance committee or evaluation work."],
      ['d4b', 'Join a pod before you need one.'],
    ],
  },
];

const ROLES = [
  {
    n: 'Forward deployed engineer',
    pay: '$195K median advertised (US)',
    hot: 'US postings grew from under 200 in 2023 to 7,300+ in Jan to Sep 2026.',
    what: 'Sits with customers and makes AI systems work in their real data, tools and workflows.',
    from: 'Senior engineers, solutions architects, sales engineers, technical consultants',
    hirers: 'Deloitte, Accenture, Google, KPMG',
    skills: [
      'Python or TypeScript',
      'LLM APIs, RAG and agents',
      'Evaluation and debugging',
      'Systems integration',
      'Customer communication',
    ],
    certs: [
      'AWS Generative AI Developer Professional',
      'Microsoft AI-103',
      'Google Professional ML Engineer',
      'Anthropic Claude Certified Architect',
    ],
  },
  {
    n: 'AI governance, risk and compliance',
    pay: 'About $130K junior, $159K manager, $273K director and up',
    what: 'Builds the policies, AI inventory, risk reviews, audits and controls that let a company use AI safely and legally.',
    from: 'Privacy, security, GRC, audit, legal, program management',
    skills: [
      'NIST AI RMF',
      'ISO/IEC 42001',
      'EU AI Act and state AI laws',
      'AI inventory and risk tiering',
      'Policy writing',
    ],
    certs: ['IAPP AIGP', 'ISO/IEC 42001 Lead Auditor', 'ISACA AAIA, AAIR or AAISM', 'CIPP/E or CIPM'],
  },
  {
    n: 'AI engineer or applied AI',
    pay: 'AI skills carry about a 62% wage premium',
    what: 'Builds AI features, agents and pipelines into products.',
    from: 'Software engineers, data engineers',
    skills: [
      'LLM APIs and agent frameworks',
      'RAG and retrieval',
      'Evals in CI',
      'Cost and latency tuning',
      'Guardrails',
    ],
    certs: ['AWS Generative AI Developer Professional', 'Microsoft AI-103'],
  },
  {
    n: 'Data science, evaluation and AI measurement',
    pay: 'AI-skill premium over base data roles',
    what: 'Measures whether AI works: evaluation sets, experiments, quality and drift.',
    from: 'Analysts, data scientists, QA and test engineers',
    skills: [
      'Python and SQL',
      'Statistics and experiments',
      'LLM evaluation',
      'Data quality',
      'Dashboards for model quality',
    ],
    certs: ['Google Professional ML Engineer'],
  },
  {
    n: 'AI product manager',
    what: 'Decides what AI should do for users, and how to know it works.',
    from: 'Product and program managers, UX, business analysts',
    skills: [
      'AI user experience',
      'Evals as acceptance criteria',
      'Cost and latency trade-offs',
      'Responsible AI review',
      'Experiment design',
    ],
    certs: ['Vendor AI product courses (optional)'],
  },
  {
    n: 'AI security and red team',
    what: 'Attacks AI systems before others do, and hardens them.',
    from: 'Security engineers, pen testers, threat analysts',
    skills: [
      'OWASP Top 10 for LLM apps',
      'MITRE ATLAS',
      'Prompt injection',
      'Threat modelling',
      'Secure agent design',
    ],
    certs: ['ISACA AAISM', 'Your current security certifications plus an AI red-teaming course'],
  },
  {
    n: 'Expert AI trainer (bridge income)',
    pay: 'Hourly, and unstable',
    what: 'Paid work teaching and grading AI models in your field while you search.',
    from: 'Any domain expert',
    skills: ['Your domain expertise', 'Clear written judgement', 'Rubric following'],
    certs: [],
  },
];
const STATS = [
  [
    'About 20%',
    'of announced US job cuts in Jan to Oct 2026 cited AI: 121,401 of 617,189.',
    'Challenger, Gray & Christmas',
    'https://www.challengergray.com/wp-content/uploads/2026/11/Challenger-Report-October-2026.pdf',
  ],
  [
    '40% vs 3%',
    'Referred candidates reach interview 40% of the time; cold applicants 3%.',
    'Ashby',
    'https://www.ashbyhq.com/talent-trends-report/reports/referrals',
  ],
  [
    '7,300+',
    'US forward deployed engineer postings in Jan to Sep 2026, up from under 200 in 2023.',
    'Lightcast, via Singularity',
    'https://singularity.kiwi/fde-hiring-surge-lightcast-october-2026/',
  ],
  [
    '+69%',
    'growth in jobs requiring AI skills, vs 9% overall, with a 62% wage premium.',
    'PwC 2026, via InfoWorld',
    'https://infoworld.com/article/4242723/are-ai-certifications-still-worth-it-what-changed-in-2026.html',
  ],
  [
    'About 19%',
    'below trend: employment of 22 to 25 year olds in the most AI-exposed jobs.',
    'Stanford Digital Economy Lab',
    'https://digitaleconomy.stanford.edu/news/canariesaug26/',
  ],
];
const RISK = [
  ['Customer support and service', 'AI service agents take tier 1; people handle escalations'],
  ['Middle management and corporate layers', 'Flatter orgs; copilots for reporting and status'],
  ['Back office: HR, finance ops, recruiting', 'Self-serve analytics, HR and finance agents'],
  ['Junior software engineering', 'Coding agents; engineers review and orchestrate'],
  ['Manufacturing and logistics', 'Robotics and facility automation'],
];
const PATHS = [
  [
    'Ken',
    'Senior engineer → forward deployed engineer',
    'Takes the engineering depth he has, adds customer-facing AI delivery: a public agent demo, an AWS or Claude architect credential, and referrals from former colleagues now at AI-native firms.',
  ],
  [
    'Bob',
    'Operations and program leader → AI governance lead',
    'Turns years of running programs and controls into AI governance: IAPP AIGP, a sample AI policy pack built on NIST AI RMF and ISO/IEC 42001, and a seat on a governance committee.',
  ],
];

const TOOLS = [
  {
    c: 'AI job agents',
    n: 'Jack & Jill',
    u: 'https://jackandjill.ai',
    p: 'Free',
    st: ['Saved', 'Screen'],
    d: 'AI recruiter agent that learns what you want and introduces you to hiring managers.',
  },
  {
    c: 'AI job agents',
    n: 'Wajo (Fo)',
    u: WAJO,
    p: WAJO_OFFER ? WAJO_NOTE : 'Paid plans',
    st: ['Applied', 'Screen', 'Interview'],
    d: 'A personal agent that does the busywork: follow-up emails, scheduling interviews, calls.',
  },
  {
    c: 'AI job agents',
    n: 'Jobright',
    u: 'https://jobright.ai',
    p: 'Free tier; Turbo $39.99/mo',
    st: ['Saved', 'Applied'],
    d: 'Matches you to postings and can apply for you, with your review.',
  },
  {
    c: 'Search, apply and track',
    n: 'LinkedIn',
    u: 'https://www.linkedin.com/jobs',
    p: 'Free; Premium Career $39.99/mo',
    st: ['Saved', 'Applied'],
    d: 'AI job search, a built-in job tracker and verified skills on your profile.',
  },
  {
    c: 'Search, apply and track',
    n: 'Simplify',
    u: 'https://simplify.jobs',
    p: 'Free core; Simplify+ $39.99/mo',
    st: ['Applied'],
    d: 'Autofills applications, tracks them, and offers auto-apply.',
  },
  {
    c: 'Search, apply and track',
    n: 'Teal',
    u: 'https://www.tealhq.com',
    p: 'Free; Teal+ $29/mo',
    st: ['Applied'],
    d: 'Job tracker and resume builder with keyword matching.',
  },
  {
    c: 'Search, apply and track',
    n: 'Huntr',
    u: 'https://huntr.co',
    p: 'Free up to 100 jobs; Pro $40/mo',
    st: ['Applied'],
    d: 'Visual job tracker with resume tools.',
  },
  {
    c: 'Search, apply and track',
    n: 'EarnIn careers',
    u: 'https://www.earnin.com/careers',
    p: 'Free to apply',
    st: ['Saved', 'Applied'],
    // No account to create: kept out of sign-up requests, shown with an Open site link instead.
    na: true,
    d: 'Open roles at EarnIn, an earned wage access fintech based in Mountain View, California. Check each posting for its location.',
  },
  {
    c: 'Interview practice',
    n: 'Yoodli',
    u: 'https://yoodli.ai',
    p: '5 free roleplays; Pro $8/mo yearly',
    st: ['Screen', 'Interview'],
    d: 'AI roleplay and feedback for interviews and pitches.',
  },
  {
    c: 'Interview practice',
    n: 'Final Round AI',
    u: 'https://www.finalroundai.com',
    p: 'Free plan; Pro $25/mo',
    st: ['Interview'],
    d: 'Mock interviews and coaching with AI.',
  },
  {
    c: 'Bridge income',
    n: 'Mercor',
    u: 'https://mercor.com',
    p: 'Free; you get paid',
    st: [],
    d: 'Paid expert work training AI models while you search.',
  },
  {
    c: 'Skills and pay',
    n: 'IAPP AIGP',
    u: 'https://iapp.org/certify/aigp/',
    p: 'Exam fee applies',
    st: [],
    d: 'Artificial Intelligence Governance Professional certification.',
  },
  {
    c: 'Skills and pay',
    n: 'DeepLearning.AI',
    u: 'https://www.deeplearning.ai',
    p: 'Many short courses free',
    st: [],
    d: 'Short courses on LLMs, agents and evaluation.',
  },
  {
    c: 'Buddies, community and free offers',
    n: 'AIGovOps events',
    u: 'https://luma.com/aigovops',
    p: 'Free',
    st: [],
    d: 'The AIGovOps Foundation calendar: online and in-person sessions. Bring a buddy.',
  },
  {
    c: 'Buddies, community and free offers',
    n: 'LinkedIn + Microsoft free AI skills',
    u: 'https://opportunity.linkedin.com/skills-for-in-demand-jobs',
    p: 'Free through 2027',
    st: [],
    d: 'Free AI and cybersecurity courses and Professional Certificate paths.',
  },
  {
    c: 'Buddies, community and free offers',
    n: 'Educative for tech layoffs',
    u: 'https://www.educative.io/tech-layoffs',
    p: 'Free courses',
    st: ['Interview'],
    d: 'Free courses, interview prep and an 8-week interview roadmap for laid-off tech workers.',
  },
  {
    c: 'Buddies, community and free offers',
    n: 'Fishbowl: Laid off in tech',
    u: 'https://www.fishbowlapp.com/bowl/laid-off-in-tech-support-group',
    p: 'Free',
    st: [],
    d: 'A peer support group for people laid off in tech: leads, advice and company.',
  },
  {
    c: 'Buddies, community and free offers',
    n: 'CareerOneStop (US)',
    u: 'https://www.careeronestop.org',
    p: 'Free',
    st: [],
    d: 'US Department of Labor: find your local American Job Center, training funds and unemployment help.',
  },
  {
    c: 'Buddies, community and free offers',
    n: 'Job Bank (Canada)',
    u: 'https://www.jobbank.gc.ca',
    p: 'Free',
    st: ['Saved'],
    d: 'Government of Canada job board, job alerts and labour-market information.',
  },
  {
    c: 'Skills and pay',
    n: 'Levels.fyi',
    u: 'https://www.levels.fyi',
    p: 'Free',
    st: ['Offer'],
    d: 'Crowd-sourced pay by company, level and location. It leans toward big tech, so check an official source too: More, What does it pay?',
  },
];
const SU = ['Not yet', 'Signed up', 'Using'];
const JOURNEY = [
  {
    ph: 'Prep',
    steps: [
      {
        id: 'j0',
        t: 'Check where you are, before any tactics',
        d: 'This is the gate. Before your story, your target role or any tool, take ten honest minutes: how you feel, what matters to you, what you enjoy and what is next. Make it concrete: can you name three things you want in a next role, or are you just escaping the last one? Write the three down; they steer every step after this. Repeat the two-minute feelings check weekly. Private to you.',
        go: 'reflect',
        ex: {
          Ken: 'Run this step: name the three values his next role must honour before he looks at a single posting.',
          Bob: 'Run this step: list three best days at work and what he was doing on each.',
        },
      },
      {
        id: 'j1',
        t: 'Load your story',
        d: 'Drop in your LinkedIn PDF or resume, or find it in Gmail or Drive, or just talk it through. The app fills in your profile; you check it. Your three wants from Where am I tell you which parts of your story to lead with.',
        go: 'load',
        ex: {
          Ken: 'Founder of the AIGovOps Foundation and VP of AI at Envorso. Before that: GM and Principal Data Science Manager at Microsoft, VP of Cloud Platforms and Telematics at Ford, CEO of Autonomic.ai. Co-author of How We Test Software at Microsoft. 30+ years.',
          Bob: 'AI and data leader since virtual-reality work in the 1980s. VP at IBM Watson, industry-vertical data work at Microsoft, shipped the first cancer-detection ML models at GE Healthcare, Senior Data Scientist in GM’s AI Center of Excellence. AIGovOps co-lead.',
        },
      },
      {
        id: 'j2',
        t: 'Pick one or two target roles',
        d: 'Role fit comes before tools. Choose one or two roles in AI roles: forward deployed engineer, AI governance, AI engineer, data science, AI product manager, AI security, or expert AI trainer. Check each against the three things you want, set your target, and add its certifications to your skills plan.',
        go: 'roles',
        ex: {
          Ken: 'Run this step: set a target in AI roles, then note why it fits a GM-level data science and platform background.',
          Bob: 'Run this step: set a target in AI roles, then note why it fits IBM Watson, GE Healthcare and GM AI CoE work.',
        },
      },
      {
        id: 'j3',
        t: 'Set up your tools, after your role is chosen',
        d: 'Tools come third, never first. Work down the sign-up checklist in Tools: one agent (Jack & Jill), one tracker (LinkedIn or Teal), one interview coach (Yoodli or Final Round AI). Use Simplify or Teal to autofill applications for your target role, and review every application before it goes.',
        go: 'tools',
      },
      {
        id: 'j4',
        t: 'Start or join a pod, and start talking to people',
        d: 'Humans helping humans: people get you hired, not portals. Start or join a pod of 4 to 6 people with a weekly stand-up, where each person brings 2 warm leads and 1 ask. Pods organize themselves: you invite people you know, pick a time and run it. Nobody assigns or manages pods. Then line up coffee chats, and each week ask one person for ten minutes of wisdom. Add your members and your first commitment.',
        go: 'pod',
        ex: {
          Ken: 'Run this step: invite four or five people from his own network, agree a weekly time, and add them here.',
          Bob: 'Run this step: bring one thing shipped that week to his pod’s stand-up.',
        },
      },
      {
        id: 'j5',
        t: 'Load your interview library',
        d: 'Add your resume, LinkedIn export, talk bios and writing to Interview prep, and tick what the agent may use.',
        go: 'interview',
        ex: {
          Ken: 'Library to load: resume, speaker bio, How We Test Software at Microsoft, The Lean AI Handbook drafts.',
          Bob: 'Library to load: resume, speaker bio, IBM Watson and GE Healthcare project write-ups, AIGovOps talk abstracts.',
        },
      },
    ],
  },
  {
    ph: 'Process',
    steps: [
      {
        id: 'j7',
        t: 'Network first',
        d: 'Humans helping humans. Five conversations a week, asking for referrals, not jobs. Use the outreach templates, and ask each person for intros to people doing your target role.',
        go: 'network',
      },
      {
        id: 'j15',
        t: 'Ask for ten minutes of wisdom',
        d: 'Each week, ask one local person for ten minutes and one piece of advice. Coffee or tea is on you, plus a big thank you.',
        go: 'coffee',
        ex: {
          Ken: 'Pay it forward: offer ten minutes back to anyone who asks him.',
          Bob: 'Pay it forward: offer ten minutes back, and a coffee, to anyone who asks him.',
        },
      },
      {
        id: 'j6',
        t: 'Build a target list',
        d: 'Name 20 to 30 companies that hire your target role. Find one insider at each and ask for 20 minutes. Let Jack & Jill and Jobright source roles; save the good ones to Pipeline.',
        go: 'pipeline',
      },
      {
        id: 'j8',
        t: 'Apply with tailored materials',
        d: 'Send few, high-fit applications, referred where you can. Use your Profile headline and About; autofill with Simplify or Teal; review every application before it goes.',
        go: 'profile',
      },
      {
        id: 'j9',
        t: 'Keep follow-ups moving',
        d: 'Today lists what is due. Give every role and contact a next date, and thank everyone who made an introduction.',
        go: 'today',
      },
    ],
  },
  {
    ph: 'Interview',
    steps: [
      {
        id: 'j10',
        t: 'Sit down with the interview agent',
        d: 'One session for all your active roles. Questions and draft answers come only from documents you approved.',
        go: 'interview',
      },
      {
        id: 'j11',
        t: 'Rehearse out loud',
        d: 'Practice in Yoodli or Final Round AI, then do a mock with a pod partner.',
        go: 'tools',
      },
      {
        id: 'j12',
        t: 'Debrief within 24 hours',
        d: 'Add notes to the role in Pipeline and update your answer bank.',
        go: 'pipeline',
      },
    ],
  },
  {
    ph: 'Hire',
    steps: [
      {
        id: 'j13',
        t: 'Negotiate with your pod',
        d: 'Check Levels.fyi and posted ranges, set your floor, and counter at least once.',
        go: 'plan',
      },
      {
        id: 'j14',
        t: 'Accept, announce, give back',
        d: 'Post the win, thank your referrers, and stay in the pod 30 days as a referrer.',
        go: 'pod',
      },
    ],
  },
];
