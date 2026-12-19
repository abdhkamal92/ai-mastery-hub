import type { Chapter } from './types';

const SNAP = 'Platform snapshot as of December 2026. Feature names, plan limits and availability change often: confirm in the official docs linked below and watch the News page.';

export const trackB: Chapter[] = [
  {
    id: 'b1', track: 'B', week: 7, minutes: 90, asOf: '2026-12',
    title: 'Claude like an expert',
    summary: 'Projects, artifacts, connectors, skills and Claude Code: turning Claude into a working system.',
    objectives: [
      'Set up Projects with instructions and knowledge that pay off every day',
      'Use artifacts, connectors and research features deliberately',
      'Package a repeatable procedure as a skill',
      'Know when to move from chat to Claude Code',
    ],
    blocks: [
      { type: 'callout', kind: 'fact', text: SNAP },
      { type: 'p', text: 'Expert Claude use is less about clever prompts and more about **persistent context**: putting your standing instructions, reference files and tools where every conversation can use them, so you stop re-explaining yourself.' },
      { type: 'h', text: 'Core building blocks' },
      { type: 'list', items: [
        '**Projects**: a workspace with custom instructions and uploaded knowledge shared by all chats inside it. One per role: "SerDes team lead", "PhD: PUF security", "Mansoura analog layout course", "Startup".',
        '**Artifacts**: standalone outputs (documents, code, diagrams, small apps) shown beside the chat that you can iterate on and share.',
        '**Connectors**: integrations (many built on MCP) with Google Workspace, GitHub and other tools, so Claude can search and act in them with your permission.',
        '**Research / web search**: multi-step searching with citations for questions that need current sources.',
        '**Skills**: packaged instructions (and optional scripts) for a repeatable procedure that Claude loads when relevant.',
        '**Claude Code**: an agentic coding tool for the terminal, IDE, desktop and web that reads, edits and runs code in a repository.',
      ] },
      { type: 'h', text: 'Habits that compound' },
      { type: 'list', items: [
        'Write project instructions like a briefing for a smart new colleague: who you are, what good looks like, what to avoid.',
        'Keep knowledge files current and few. Stale or contradictory files hurt more than they help.',
        'Ask for the critique, not the compliment: "list the three weakest points in this argument".',
        'Branch long chats: start a fresh chat with a summary instead of dragging a 100-turn thread.',
      ] },
      { type: 'interactive', id: 'prompt-sandbox' },
    ],
    quiz: [
      { q: 'You re-explain your role and standards in every chat. Best fix?', options: ['Longer prompts', 'A Project with custom instructions and knowledge', 'A different model', 'Higher temperature'], answer: 1, why: 'Projects carry standing context into every chat inside them.' },
      { q: 'A procedure you repeat weekly with the same steps and checks fits best as…', options: ['A long chat', 'A skill', 'An artifact', 'A connector'], answer: 1, why: 'Skills package repeatable procedures so they load when relevant.' },
      { q: 'When should you move from chat to Claude Code?', options: ['For any question', 'When work involves editing and running code in a repository', 'Only for Python', 'Never for non-programmers'], answer: 1, why: 'Claude Code works directly in a codebase: reading, editing, running tests.' },
    ],
    lab: {
      title: 'Turn one recurring task into a Project or skill',
      goal: 'Eliminate repeated setup for something you do every week.',
      steps: [
        'Pick a weekly task (team status digest, lecture prep, paper reading notes).',
        'Write project instructions (role, audience, quality bar, format) and attach 1-3 reference files.',
        'Run the task three times this week inside the project; note time saved.',
        'If the steps are fixed, ask Claude to draft a skill for it.',
      ],
      prompt: 'Help me design a Claude Project for this recurring task: [describe]. Write (1) project instructions of under 300 words covering my role, audience, quality bar, output format and things to avoid, (2) a list of reference files I should upload, and (3) three starter prompts I will reuse.',
      deliverable: 'Project instructions plus a note of minutes saved per run.',
    },
    sources: [
      { label: 'Claude Help Center', url: 'https://support.claude.com/' },
      { label: 'Claude Code documentation', url: 'https://code.claude.com/docs' },
      { label: 'Anthropic: Agent Skills', url: 'https://www.anthropic.com/news/skills' },
    ],
  },
  {
    id: 'b2', track: 'B', week: 7, minutes: 80, asOf: '2026-12',
    title: 'ChatGPT like an expert',
    summary: 'Projects, custom GPTs, memory, deep research, agent mode and Codex, compared head-to-head.',
    objectives: [
      'Configure ChatGPT projects, instructions and memory deliberately',
      'Use deep research and agent features for the right tasks',
      'Run a fair side-by-side comparison with Claude',
    ],
    blocks: [
      { type: 'callout', kind: 'fact', text: SNAP },
      { type: 'p', text: 'ChatGPT offers parallel building blocks with different strengths. The expert move is not loyalty to one tool but knowing which one wins for which job, which you establish with your own side-by-side tests.' },
      { type: 'list', items: [
        '**Projects**: group chats and files with project instructions.',
        '**Custom instructions and memory**: standing preferences and facts ChatGPT remembers; review and prune memory regularly.',
        '**Custom GPTs**: shareable configured assistants with instructions, knowledge and actions.',
        '**Deep research**: multi-step web research that produces a cited report.',
        '**Agent mode**: ChatGPT operating a browser and tools to complete multi-step tasks, asking before consequential actions.',
        '**Codex**: OpenAI\'s coding agent that works on repository tasks.',
        '**Image, voice and data analysis** built into chat.',
      ] },
      { type: 'h', text: 'Running a fair comparison' },
      { type: 'list', items: [
        'Same prompt, same files, fresh chats, same day.',
        'Score blind if you can: paste both answers into a third tool and judge against a rubric (watch position bias, Chapter A8).',
        'Test at least 5 tasks before concluding; one task proves nothing.',
      ] },
    ],
    quiz: [
      { q: 'How many tasks before concluding one platform is better for you?', options: ['1', 'At least 5 representative tasks', 'Only benchmark scores matter', '50'], answer: 1, why: 'One task is anecdote; a handful of representative tasks gives a usable signal.' },
      { q: 'Why review ChatGPT memory regularly?', options: ['It expires', 'Stale or wrong memories silently shape answers', 'It costs tokens you pay for', 'It is required'], answer: 1, why: 'Remembered facts are injected into context; outdated ones mislead.' },
    ],
    lab: {
      title: 'Same task in ChatGPT and Claude',
      goal: 'Build evidence for your platform router.',
      steps: [
        'Reuse the task from lab B1.',
        'Run it in ChatGPT with an equivalent project setup.',
        'Score both outputs on a 4-criterion rubric, swapping order when judging.',
        'Record the winner per criterion.',
      ],
      prompt: 'Compare these two answers to the same task against this rubric: accuracy, completeness, clarity, usefulness for a senior engineer. Score each 1-5 with one line of justification. Do not prefer the longer answer.\n\nTask: [task]\nAnswer 1: [paste]\nAnswer 2: [paste]',
      deliverable: 'A rubric table with winners per criterion.',
    },
    sources: [
      { label: 'OpenAI Help Center', url: 'https://help.openai.com/' },
      { label: 'ChatGPT release notes', url: 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes' },
    ],
  },
  {
    id: 'b3', track: 'B', week: 8, minutes: 85, asOf: '2026-12',
    title: 'Gemini and Gemini Notebook',
    summary: 'Long context, Google Workspace, Gems, Deep Research and source-grounded notebooks (formerly NotebookLM).',
    objectives: [
      'Use Gemini where it is strong: long context, multimodal, Workspace',
      'Use Gemini Notebook for source-grounded study and teaching material',
      'Know the boundary: no public consumer API for notebooks',
    ],
    blocks: [
      { type: 'callout', kind: 'fact', text: SNAP + ' NotebookLM was renamed Gemini Notebook in July 2026 and remains a standalone product, now also reachable from the Gemini app.' },
      { type: 'list', items: [
        '**Gemini app**: chat with long context and strong multimodal input (images, audio, video, PDFs).',
        '**Gems**: reusable configured assistants with instructions.',
        '**Deep Research**: multi-step web research reports.',
        '**Workspace integration**: Gemini in Gmail, Docs, Sheets, Drive (plan-dependent).',
        '**Gemini Notebook**: upload sources (PDFs, Docs, slides, web links, YouTube) and get answers grounded only in them with citations, plus study aids such as audio overviews, mind maps, flashcards and quizzes.',
      ] },
      { type: 'h', text: 'Where Gemini Notebook shines for you' },
      { type: 'list', items: [
        '**Teaching**: load your analog layout lecture notes and textbook chapters; generate quizzes and study guides for students, then check them.',
        '**PhD**: a notebook per literature cluster (PUF types, attacks, blockchain-IoT); ask cross-paper questions with citations.',
        '**Onboarding**: a notebook of team design guides for new engineers.',
      ] },
      { type: 'callout', kind: 'warn', text: 'Grounded does not mean correct: it can still misread a source. Click citations for anything you will publish, teach or decide on.' },
    ],
    quiz: [
      { q: 'Main difference between a Gemini Notebook answer and a normal chat answer?', options: ['It is longer', 'It is grounded in your uploaded sources with citations', 'It uses no model', 'It is always correct'], answer: 1, why: 'Notebooks answer from your sources and cite them; you still verify.' },
      { q: 'Can this hub call Gemini Notebook programmatically on a consumer plan?', options: ['Yes, via public API', 'No public consumer API; the hub deep-links to it', 'Only on Android', 'Only via MCP'], answer: 1, why: 'Without an official API, the hub opens it for you rather than integrating.' },
    ],
    lab: {
      title: 'Notebook over one course module',
      goal: 'Produce verified teaching material in a fraction of the usual time.',
      steps: [
        'Create a notebook with one module of your analog layout course (your own notes and slides).',
        'Generate a study guide and a 10-question quiz.',
        'Check every question for correctness and level; fix or discard bad ones.',
        'Record the percentage that needed fixing: that is your quality baseline.',
      ],
      prompt: 'From the course material in this notebook, create 10 multiple-choice questions for third-year electronics students on analog layout (matching, common-centroid, guard rings, LDE). Mix difficulty, give the correct answer, explain why each wrong option is wrong, and cite the source passage.',
      deliverable: 'A checked quiz and your fix rate.',
    },
    sources: [
      { label: 'Google blog: NotebookLM is now Gemini Notebook (July 2026)', url: 'https://blog.google/innovation-and-ai/products/gemini-notebook/notebooklm-gemini-notebook/' },
      { label: 'Gemini Apps Help', url: 'https://support.google.com/gemini/' },
    ],
  },
  {
    id: 'b4', track: 'B', week: 8, minutes: 75, asOf: '2026-12',
    title: 'Microsoft 365 Copilot',
    summary: 'AI inside Outlook, Teams, Word, Excel and PowerPoint, grounded in your work data.',
    objectives: [
      'Use Copilot where your work data already lives',
      'Run a meeting-to-actions flow for your team',
      'Understand data boundaries in an enterprise tenant',
    ],
    blocks: [
      { type: 'callout', kind: 'fact', text: SNAP + ' Copilot features depend heavily on your organisation\'s licence and admin settings.' },
      { type: 'p', text: 'Microsoft 365 Copilot\'s advantage is not the model but the **grounding**: with the right licence it can work over your mail, calendar, Teams chats, meetings and files within your organisation\'s permissions. For a team lead, that makes it the natural tool for meeting summaries, follow-ups and status synthesis.' },
      { type: 'list', items: [
        '**Copilot Chat**: chat grounded in web and, with a licence, your work data.',
        '**Teams**: meeting recaps, action items, "what did I miss".',
        '**Outlook**: thread summaries and drafts.',
        '**Word / PowerPoint / Excel**: drafting from files, deck generation, formula and analysis help.',
        '**Agents**: prebuilt and custom agents (built in Copilot Studio or agent builders) for repeated tasks.',
      ] },
      { type: 'callout', kind: 'tip', text: 'For confidential employer work, an approved enterprise Copilot inside your tenant is usually the compliant choice, unlike a personal consumer subscription.' },
    ],
    quiz: [
      { q: 'Copilot\'s distinctive strength for a team lead is…', options: ['The largest model', 'Grounding in your organisation\'s mail, meetings and files', 'Free usage', 'Best coding'], answer: 1, why: 'Access to work data (within permissions) is what other assistants lack.' },
      { q: 'For confidential design discussions, which is usually compliant?', options: ['Any personal subscription', 'The employer-approved enterprise tool in your tenant', 'A free web chatbot', 'Pasting into a public forum'], answer: 1, why: 'Company data policy decides; enterprise tenants have contractual data protections.' },
    ],
    lab: {
      title: 'Meeting-to-actions flow',
      goal: 'Cut post-meeting admin for your team.',
      steps: [
        'After your next team meeting, ask Copilot for decisions, action items with owners and dates, and open risks.',
        'Compare with your own notes: what did it miss or invent?',
        'Draft the follow-up email from the summary and edit it.',
        'Time the whole flow against your usual process.',
      ],
      prompt: 'From this meeting, list: (1) decisions made, (2) action items as a table with owner, task and due date, (3) open risks or blockers, (4) questions nobody answered. Mark anything you are unsure about with [?].',
      deliverable: 'Before/after time and an accuracy note.',
    },
    sources: [
      { label: 'Microsoft 365 Copilot documentation', url: 'https://learn.microsoft.com/en-us/copilot/microsoft-365/' },
      { label: 'Microsoft 365 Copilot blog', url: 'https://www.microsoft.com/en-us/microsoft-365/blog/' },
    ],
  },
  {
    id: 'b5', track: 'B', week: 9, minutes: 110, asOf: '2026-12',
    title: 'Coding agents',
    summary: 'Claude Code, Codex, Cursor and Copilot: shipping real tools with agents, safely.',
    objectives: [
      'Run a coding agent through plan, implement, test and review',
      'Write repository instructions (CLAUDE.md / AGENTS.md) that improve results',
      'Review agent output like a senior engineer',
    ],
    blocks: [
      { type: 'callout', kind: 'fact', text: SNAP },
      { type: 'p', text: 'Coding agents read a codebase, make multi-file edits, run commands and tests, and iterate. For an engineer who builds systems at "70% knowledge", they are the fastest route from idea to working tool, provided you keep the engineering discipline: specs, tests, review.' },
      { type: 'interactive', id: 'agent-story' },
      { type: 'h', text: 'A reliable loop' },
      { type: 'list', items: [
        '**Plan first**: ask for a plan and approve it before any edits.',
        '**Small steps**: one feature or fix per task; commit after each.',
        '**Tests as the spec**: ask for tests first, or give failing tests to make pass.',
        '**Repository instructions**: a `CLAUDE.md` or `AGENTS.md` with build commands, conventions and no-go areas.',
        '**Review the diff**: you own what merges. Look for deleted tests, broad exception handling, invented APIs and secrets.',
      ] },
      { type: 'callout', kind: 'warn', text: 'Never let an agent "fix" failing tests by deleting or skipping them. Check test counts before and after.' },
    ],
    quiz: [
      { q: 'Best first step with a coding agent on a non-trivial change?', options: ['Let it edit freely', 'Ask for a plan and approve it', 'Delete old code first', 'Disable tests'], answer: 1, why: 'Planning catches misunderstandings before they become large diffs.' },
      { q: 'What belongs in CLAUDE.md / AGENTS.md?', options: ['API keys', 'Build and test commands, conventions, no-go areas', 'The whole codebase', 'Marketing copy'], answer: 1, why: 'Repository instructions give the agent durable project context; never secrets.' },
      { q: 'The agent makes CI green by marking failing tests as skipped. You should…', options: ['Merge', 'Reject and require a real fix', 'Ignore', 'Delete CI'], answer: 1, why: 'Skipping tests hides defects; it is not a fix.' },
    ],
    lab: {
      title: 'Ship one internal script with an agent',
      goal: 'Deliver a real tool with tests and a reviewed diff.',
      steps: [
        'Pick a small team tool (a log parser, a spec-to-table converter, a report generator).',
        'Write a 10-line spec with inputs, outputs and 3 acceptance tests.',
        'Use a coding agent: plan, approve, implement, run tests.',
        'Review the diff line by line; record every issue you caught.',
      ],
      prompt: 'Here is a spec for a small internal tool. First, propose a plan (files, functions, tests) and wait for my approval. Then write the tests first, then the implementation. Do not skip or weaken tests.\n\nSpec:\n[paste]',
      deliverable: 'Working tool, test results, and a review log.',
    },
    sources: [
      { label: 'Claude Code best practices', url: 'https://www.anthropic.com/engineering/claude-code-best-practices' },
      { label: 'OpenAI Codex', url: 'https://openai.com/codex/' },
      { label: 'AGENTS.md convention', url: 'https://agents.md/' },
    ],
  },
  {
    id: 'b6', track: 'B', week: 10, minutes: 70, asOf: '2026-12',
    title: 'Your platform router',
    summary: 'Which tool for which job, what each subscription is worth, and the data rules that override both.',
    objectives: [
      'Build a personal routing card from your own test evidence',
      'Check whether each subscription earns its cost',
      'Apply data-sensitivity rules before tool preference',
    ],
    blocks: [
      { type: 'callout', kind: 'fact', text: SNAP },
      { type: 'p', text: 'After four weeks of side-by-side labs you have evidence. Turn it into a one-page **routing card**: for each recurring job, the default tool, the backup, and the rule for sensitive data. Revisit it each quarter or when the News page flags a major release.' },
      { type: 'interactive', id: 'platform-matrix' },
      { type: 'interactive', id: 'subscription-value' },
      { type: 'h', text: 'Data rules come first' },
      { type: 'list', items: [
        '**Employer-confidential** (designs, layouts, customer data): only employer-approved tools and plans.',
        '**Personal research** (unpublished PhD work): tools whose data terms you have read; consider opting out of training where offered.',
        '**Public material**: any tool.',
      ] },
    ],
    quiz: [
      { q: 'What should decide the tool for confidential employer data?', options: ['Which tool is best', 'Employer policy and approved plans', 'Price', 'Speed'], answer: 1, why: 'Data rules override capability preferences.' },
      { q: 'Two subscriptions overlap for your work. Sound test?', options: ['Keep both forever', 'Cancel one for a month and see if you miss it', 'Keep the newer', 'Ask a forum'], answer: 1, why: 'A reversible experiment reveals real dependence cheaply.' },
    ],
    lab: {
      title: 'Your one-page routing card',
      goal: 'A durable decision aid you will actually use.',
      steps: [
        'List your 10 most frequent AI jobs.',
        'For each, pick default and backup tools from your B1-B5 evidence.',
        'Add the data-sensitivity rule.',
        'Pin it in your notes; set a quarterly review reminder.',
      ],
      prompt: 'Turn my notes into a one-page AI routing card. Columns: job, default tool, backup tool, data rule, why. Keep it scannable. My evidence from side-by-side tests: [paste notes].',
      deliverable: 'A routing card.',
    },
    sources: [
      { label: 'Anthropic privacy center', url: 'https://privacy.claude.com/' },
      { label: 'OpenAI data controls FAQ', url: 'https://help.openai.com/en/articles/7730893-data-controls-faq' },
      { label: 'Gemini Apps Privacy Hub', url: 'https://support.google.com/gemini/answer/13594961' },
    ],
  },
];
