import type { Chapter } from './types';

export const trackC: Chapter[] = [
  {
    id: 'c1', track: 'C', week: 11, minutes: 80,
    title: 'AI for a team',
    summary: 'Playbooks, KPIs, onboarding and knowledge bases: scaling your skill to a 21-engineer team.',
    objectives: [
      'Write an AI playbook with approved tools, data rules and use cases',
      'Choose adoption KPIs that measure value, not activity',
      'Plan AI-assisted onboarding and knowledge capture',
    ],
    blocks: [
      { type: 'p', text: 'A team does not become AI-capable because a lead is. Adoption fails for predictable reasons: unclear data rules make people afraid, no shared examples make people slow, and activity metrics ("prompts per week") reward the wrong thing. A short playbook and a few measured pilots fix most of it.' },
      { type: 'h', text: 'Playbook contents' },
      { type: 'list', items: [
        '**Approved tools and plans**, and what data may go into each.',
        '**Five starter use cases** with tested prompts (design review prep, spec Q&A, meeting actions, test plan drafting, documentation).',
        '**Quality rules**: AI output is a draft; the engineer who submits it owns it.',
        '**Where to share** good prompts and failures.',
      ] },
      { type: 'h', text: 'KPIs that measure value' },
      { type: 'list', items: [
        'Time to first useful contribution for new hires (onboarding).',
        'Review cycle time on documents and specs.',
        'Defects caught before tape-out reviews (if AI-assisted checks are used).',
        'Avoid vanity metrics such as number of prompts or licences activated.',
      ] },
      { type: 'interactive', id: 'eval-playground' },
      { type: 'callout', kind: 'tip', text: 'Run pilots like experiments: pick a baseline period, change one thing, measure the same metric, and share the result honestly, including when the gain is small.' },
    ],
    quiz: [
      { q: 'Best KPI for an AI onboarding pilot?', options: ["Prompts sent per week across the team", "Time to first useful contribution", "Number of licences activated", "Total chats started per month"], answer: 1, why: 'Measure the outcome you want, not activity.' },
      { q: 'The most common blocker to safe team adoption is…', options: ["Model quality on team tasks", "Unclear data rules", "Licence prices per seat", "Slow office internet"], answer: 1, why: 'People avoid tools, or misuse them, when they do not know what data is allowed.' },
      { q: "Why is \"prompts per week\" a poor KPI for team AI adoption?", options: ["It measures activity, not value", "It is too hard to count reliably", "It intrudes too much on privacy", "It always drops after the first month"], answer: 0, why: "Measure outcomes such as review cycle time or onboarding time, not activity." },
      { q: "An engineer submits an AI-drafted spec section with a wrong number. Under a good playbook, who owns the error?", options: ["The engineer: AI output is a draft", "The AI vendor whose model wrote it", "The team lead alone, who approved it", "Nobody, since AI errors are expected"], answer: 0, why: "Quality rules make ownership explicit, which keeps review discipline intact." },
    ],
    lab: {
      title: 'AI playbook draft for the SerDes team',
      goal: 'A two-page playbook ready for team feedback.',
      steps: [
        'Confirm approved tools and data rules with IT or management.',
        'Pick five use cases; test a prompt for each yourself.',
        'Draft the playbook and choose one KPI per use case.',
        'Share with two engineers for feedback before rollout.',
      ],
      prompt: 'Draft a two-page AI usage playbook for a 21-engineer SerDes design team. Sections: approved tools and data rules (placeholders for me to fill), five use cases with a tested prompt each, quality and ownership rules, how to share prompts and failures, and one value KPI per use case. Plain language, no hype.',
      deliverable: 'Playbook v0.1 plus feedback notes.',
    },
    sources: [
      { label: 'Anthropic Economic Index', url: 'https://www.anthropic.com/economic-index' },
      { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' },
    ],
  },
  {
    id: 'c2', track: 'C', week: 11, minutes: 75,
    title: 'Teaching AI and teaching with AI',
    summary: 'Designing lectures and assessments that build skill in a world where students have AI.',
    objectives: [
      'Design assignments where AI use is visible and assessed',
      'Use AI to prepare material faster without losing accuracy',
      'Create a policy students understand',
    ],
    blocks: [
      { type: 'p', text: 'Students already use AI. Assessments that a chatbot can complete unseen now measure access, not skill. The response is design, not detection: AI-text detectors are unreliable and can falsely accuse students.' },
      { type: 'list', items: [
        '**Process over product**: grade design logs, iterations and oral defence, not only the final answer.',
        '**AI-visible tasks**: "use AI to propose a layout floorplan, then find and fix its three worst decisions".',
        '**Live components**: short in-class checks, lab demos, viva questions.',
        '**Clear policy** per assignment: AI not allowed / allowed with disclosure / required.',
      ] },
      { type: 'interactive', id: 'pattern-matrix' },
      { type: 'callout', kind: 'warn', text: 'Verify every AI-generated question, figure and worked example before it reaches students. Analog layout details (matching, LDE, EM rules) are exactly where models confidently go wrong.' },
    ],
    quiz: [
      { q: 'Why not rely on AI-text detectors for grading?', options: ["They cost too much per student to run", "They are unreliable and can falsely accuse", "They are illegal to use in universities", "They are too slow for a large class"], answer: 1, why: 'False positives are well documented; design assessments instead.' },
      { q: 'An assessment that resists unseen AI completion…', options: ["Bans phones and laptops in every exam", "Grades process, iterations and an oral defence", "Uses much longer essays as the main task", "Sets stricter and shorter deadlines for work"], answer: 1, why: 'Process and live explanation show understanding that AI output alone cannot.' },
      { q: "An assignment policy that is clear to students says, for each task, that AI is…", options: ["Not allowed, allowed if disclosed, or required", "Allowed only on weekends and public holidays", "Always detected automatically by software", "Never mentioned, to avoid giving ideas"], answer: 0, why: "A per-assignment policy removes ambiguity and lets you design the task around it." },
      { q: "You generate exam questions on analog layout matching with AI. Before use you should…", options: ["Verify every question and answer yourself", "Use them as they are, since models know layout", "Ask the model whether it is sure of each one", "Spot-check only the first question in the set"], answer: 0, why: "Matching, LDE and EM rules are exactly where models confidently go wrong." },
    ],
    lab: {
      title: 'One lecture plus one AI-aware assignment',
      goal: 'Produce course material you would actually use at Mansoura University.',
      steps: [
        'Pick one analog layout topic.',
        'Draft lecture notes with AI help; verify every technical claim.',
        'Design an assignment where students use AI and critique its output.',
        'Write the AI policy line for that assignment.',
      ],
      prompt: 'Design an assignment for third-year students on [analog layout topic] where they must use an AI assistant to propose a solution and then critique it. Include: task statement, what to submit (including AI transcript), grading rubric that rewards critique and correction, and a one-paragraph AI policy.',
      deliverable: 'Lecture notes, assignment, rubric and policy.',
    },
    sources: [
      { label: 'UNESCO: Guidance for generative AI in education and research', url: 'https://www.unesco.org/en/articles/guidance-generative-ai-education-and-research' },
      { label: 'OpenAI: Teaching with AI', url: 'https://openai.com/index/teaching-with-ai/' },
    ],
  },
  {
    id: 'c3', track: 'C', week: 12, minutes: 85,
    title: 'AI in a startup',
    summary: 'Build versus buy, moats, unit economics and risk for an AI-powered venture.',
    objectives: [
      'Assess whether an AI feature can be a moat or is a commodity',
      'Compute gross margin for an AI feature',
      'Identify compliance and dependency risks early',
    ],
    blocks: [
      { type: 'p', text: 'Model capabilities are rented, and your competitors rent the same ones. Durable advantage comes from what models cannot copy: proprietary data, distribution, deep workflow integration, domain trust, and evaluated quality in a niche. A thin wrapper around a chat API is a feature, not a company.' },
      { type: 'interactive', id: 'unit-economics' },
      { type: 'h', text: 'Risks to price in' },
      { type: 'list', items: [
        '**Provider dependency**: price changes, deprecations, rate limits. Keep a provider abstraction and evals so you can switch.',
        '**Margin compression**: heavy users can cost more than they pay. Use quotas, tiers and routing.',
        '**Compliance**: data residency, privacy law, sector rules, and AI-specific regulation (e.g. the EU AI Act) if you sell abroad.',
        '**Quality liability**: what happens when the AI is wrong for a customer?',
      ] },
      { type: 'interactive', id: 'injection-sim' },
    ],
    quiz: [
      { q: 'Which is most likely a durable moat?', options: ["Always using the newest frontier model", "Proprietary data and workflow integration", "A clever prompt that competitors can't see", "A memorable logo and a strong brand name"], answer: 1, why: 'Competitors can rent the same model and copy prompts; data and integration are harder to copy.' },
      { q: 'Why model unit economics at your heaviest users?', options: ["They pay more, so they matter more", "They can make the feature unprofitable", "Regulators require it for AI products", "It is simpler than modelling everyone"], answer: 1, why: 'Usage-driven AI costs skew to power users; flat pricing can lose money on them.' },
      { q: "Your product depends on one model provider. Which mitigation fits?", options: ["A provider abstraction plus your own evals", "Sign a long contract and hope it holds", "Skip tests so that you can move faster", "Use the cheapest model for every task"], answer: 0, why: "Abstraction makes switching possible; evals tell you whether the new model is good enough." },
      { q: "\"A thin wrapper around a chat API\" is risky because…", options: ["Rivals rent the same models, so it is no moat", "Wrapping an API breaks most providers' licences", "It is too expensive to build and maintain", "Users dislike chat as an interface for work"], answer: 0, why: "Durable advantage comes from data, distribution, workflow integration and trust." },
    ],
    lab: {
      title: 'Unit-economics sheet for one AI feature',
      goal: 'Know whether the feature can make money before you build it.',
      steps: [
        'Pick the core AI feature of your venture idea.',
        'Measure tokens per request from a prototype run.',
        'Fill the calculator with current prices at median and 90th-percentile usage.',
        'Decide pricing or usage limits that keep gross margin above your target.',
      ],
      prompt: 'Stress-test the unit economics of this AI feature. Feature: [describe]. Price: [x]/user/month. Measured: [N] input and [M] output tokens per request; median user [a] requests/month, heavy user [b]. Model prices: [paste]. Compute gross margin for both users, list the top 3 risks, and propose pricing or limits to stay above 70% margin.',
      deliverable: 'A margin table and pricing decision.',
    },
    sources: [
      { label: 'EU AI Act (official text, EUR-Lex)', url: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj' },
      { label: 'a16z: Navigating the high cost of AI compute', url: 'https://a16z.com/navigating-the-high-cost-of-ai-compute/' },
    ],
  },
  {
    id: 'c4', track: 'C', week: 12, minutes: 60,
    title: 'Your AI operating system',
    summary: 'Review the whole course, lock in habits, and plan the next 90 days.',
    objectives: [
      'Review your progress data and lab outputs honestly',
      'Choose three habits to keep',
      'Plan the next 90 days of deliberate practice',
    ],
    blocks: [
      { type: 'p', text: 'Mastery is a practice, not a finish line. The field moves monthly; your advantage is a system that keeps you current with little effort: the News page, a quarterly re-test of your routing card, an eval set for every important prompt, and one real build per month.' },
      { type: 'list', items: [
        '**Weekly**: skim News (10 minutes), one flashcard session, one real task done with AI and logged.',
        '**Monthly**: one small build or automation; re-run one eval on a new model.',
        '**Quarterly**: refresh the routing card and subscription check; prune what you do not use.',
      ] },
      { type: 'interactive', id: 'subscription-value' },
    ],
    quiz: [
      { q: 'Most sustainable way to stay current?', options: ["Read everything that comes out daily", "A weekly scan plus quarterly re-tests", "Wait until courses cover new tools", "Follow one trusted influencer closely"], answer: 1, why: 'A small, regular system beats bursts of reading.' },
      { q: "What should you do monthly in a sustainable AI practice?", options: ["One small build, and re-run one eval", "Read every paper released that month", "Switch all tools to the newest ones", "Nothing; quarterly reviews are enough"], answer: 0, why: "Small regular builds and re-tests keep skills and evidence current." },
      { q: "Why keep an eval set for every important prompt?", options: ["To re-test fast when a new model appears", "Because model providers require one", "To make each prompt longer and clearer", "To avoid using AI where it is not needed"], answer: 0, why: "An eval set turns \"is the new model better for me?\" into a 10-minute check." },
      { q: "What is the point of logging one real task done with AI each week?", options: ["It builds evidence of what saves you time", "It is required to earn the certificate", "It trains the model on your own tasks", "It replaces the quizzes in each module"], answer: 0, why: "Your own log beats impressions when you decide what to keep or drop." },
    ],
    lab: {
      title: '90-day practice plan',
      goal: 'Turn the program into ongoing habits.',
      steps: [
        'Review your Progress page and lab deliverables.',
        'List what you now do faster or better, with evidence.',
        'Pick three habits and one monthly build theme.',
        'Schedule the quarterly review.',
      ],
      prompt: 'Help me write a 90-day AI practice plan. Context: I completed a 16-module program on AI system architecture and platform use. Wins: [list]. Gaps: [list]. Available time: 4 hours/week. Give weekly habits, three monthly builds tied to my work (SerDes team lead, PhD on PUF security, lecturer, startup founder), and measurable checkpoints.',
      deliverable: 'A 90-day plan with checkpoints.',
    },
    sources: [
      { label: 'Simon Willison\'s weblog', url: 'https://simonwillison.net/' },
    ],
  },
];
