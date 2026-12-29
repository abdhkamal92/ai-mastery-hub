/**
 * The Academy's 16 modules. Each module is one or more source chapters, read in order.
 * The first chapter's id is the module id, so progress saved under it stays put; the other
 * chapters ("parts") are folded in after a short bridge that ties them to what came before.
 * Chapter ids never change: videos, decks, labs and saved records still name their source chapter.
 */
export interface ModuleSpec {
  /** source chapter ids, in reading order; the first is the module id */
  parts: string[];
  title?: string;
  titleAr?: string;
  summary?: string;
  summaryAr?: string;
  /** one sentence per folded-in part, linking it to what the learner has just read */
  bridges?: Record<string, { en: string; ar: string }>;
}

export const MODULES: ModuleSpec[] = [
  {
    parts: ['a1', 'd1'],
    title: 'How an LLM works: from automation to attention',
    titleAr: 'إزاي الـ LLM بيشتغل: من الـ automation للـ attention',
    summary: 'Automation versus AI, tokens, sampling and stop reasons, then what happens inside the model: transformers, attention and mixture of experts.',
    summaryAr: 'الفرق بين الـ automation والـ AI، والـ tokens والـ sampling والـ stop reasons، وبعدين اللي بيحصل جوه الـ model: الـ transformers والـ attention والـ MoE.',
    bridges: {
      d1: {
        en: 'You can now read a model call from the outside. Next we look inside: the same tokens flow through layers of attention, and that explains the context limits and costs you have just met.',
        ar: 'دلوقتي بقيت تفهم الـ model call من برّه. وبعد كده هنبص جوه: نفس الـ tokens بتعدّي على طبقات الـ attention، وده اللي بيفسّر حدود الـ context والتكلفة اللي لسه شايفها.',
      },
    },
  },
  {
    parts: ['a2', 'd2'],
    title: 'Prompting, context and reasoning models',
    titleAr: 'الـ Prompting والـ context والـ reasoning models',
    summary: 'The instruction hierarchy, context as a token budget, caching and memory, then when a reasoning model is worth its extra time and cost.',
    summaryAr: 'ترتيب التعليمات، والـ context كميزانية tokens، والـ caching والـ memory، وبعدين إمتى الـ reasoning model يستاهل الوقت والتكلفة الزيادة.',
    bridges: {
      d2: {
        en: 'Reasoning models spend extra tokens thinking before they answer. With the token budget from this module in mind, you can judge when that thinking pays off.',
        ar: 'الـ reasoning models بتصرف tokens زيادة في التفكير قبل ما ترد. ومع ميزانية الـ tokens اللي في الـ module ده، تقدر تحكم إمتى التفكير ده يستاهل.',
      },
    },
  },
  {
    parts: ['b1', 'b2'],
    title: 'Claude and ChatGPT as working systems',
    titleAr: 'Claude و ChatGPT كأنظمة شغل',
    summary: 'Projects, artifacts, connectors, skills and Claude Code, then ChatGPT\'s building blocks and how to compare two tools fairly.',
    summaryAr: 'الـ projects والـ artifacts والـ connectors والـ skills و Claude Code، وبعدين مكونات ChatGPT وإزاي تقارن بين أداتين بإنصاف.',
    bridges: {
      b2: {
        en: 'ChatGPT has the same building blocks under other names. Map each one to what you have just set up in Claude, then compare the two on your own tasks.',
        ar: 'ChatGPT فيه نفس المكونات بأسامي تانية. طابق كل واحدة باللي لسه عملته في Claude، وبعدين قارن الاتنين على شغلك إنت.',
      },
    },
  },
  {
    parts: ['b3', 'b4', 'd3', 'b6'],
    title: 'Gemini, Copilot, multimodal AI and your platform router',
    titleAr: 'Gemini و Copilot والـ multimodal والـ platform router بتاعك',
    summary: 'Gemini and Notebook for research grounded in your sources, Microsoft 365 Copilot inside your work data, images, video and voice, then one routing card for which tool does which job.',
    summaryAr: 'Gemini و Notebook للبحث من مصادرك، و Microsoft 365 Copilot جوه بيانات شغلك، والصور والفيديو والصوت، وبعدين كارت واحد يقولك أنهي أداة لأنهي شغلانة.',
    bridges: {
      b4: {
        en: 'Gemini works best on the sources you hand it. Copilot works on the data your organisation already holds: mail, files and meetings.',
        ar: 'Gemini بيشتغل أحسن على المصادر اللي بتديهاله. أما Copilot فبيشتغل على بيانات شركتك الموجودة أصلاً: الإيميل والملفات والاجتماعات.',
      },
      d3: {
        en: 'Every one of these assistants now takes more than text. This part covers images, video, voice and voice agents, and where each platform is strong.',
        ar: 'كل الـ assistants دول بقوا بياخدوا أكتر من نص. الجزء ده عن الصور والفيديو والصوت والـ voice agents، وكل منصة قوية في إيه.',
      },
      b6: {
        en: 'You have now worked with every platform. Put it into one routing card: which tool for which job, and when to test again.',
        ar: 'كده اشتغلت على كل المنصات. لمّ ده في كارت routing واحد: أنهي أداة لأنهي شغلانة، وإمتى تختبر تاني.',
      },
    },
  },
  { parts: ['a3'] },
  {
    parts: ['a4', 'd5'],
    title: 'Retrieval: from basic RAG to agentic RAG',
    titleAr: 'الـ Retrieval: من الـ RAG الأساسي للـ agentic RAG',
    summary: 'Embeddings, chunking, hybrid search and reranking, then vector databases, GraphRAG and agentic retrieval.',
    summaryAr: 'الـ embeddings والـ chunking والـ hybrid search والـ reranking، وبعدين الـ vector databases و GraphRAG والـ agentic retrieval.',
    bridges: {
      d5: {
        en: 'Basic RAG retrieves once and answers. When a question spans many documents or needs several hops, the patterns in this part take over.',
        ar: 'الـ RAG الأساسي بيدوّر مرة واحدة ويرد. لما السؤال يحتاج مستندات كتير أو كذا خطوة، الأنماط اللي في الجزء ده هي اللي تشيل.',
      },
    },
  },
  { parts: ['a5'] },
  { parts: ['a6'] },
  {
    parts: ['a7', 'd6'],
    title: 'Workflows, multi-agent systems and frameworks',
    titleAr: 'الـ Workflows والـ multi-agent والـ frameworks',
    summary: 'Connect systems with workflows and integrations, choose a multi-agent pattern and spot its failures, then LangChain, LangGraph and A2A.',
    summaryAr: 'اربط الأنظمة بالـ workflows والـ integrations، واختار نمط الـ multi-agent واعرف بيفشل فين، وبعدين LangChain و LangGraph و A2A.',
    bridges: {
      d6: {
        en: 'Everything so far can be built by hand. Frameworks package these patterns, and A2A lets agents from different vendors talk. This part shows when that helps and when it only adds weight.',
        ar: 'كل اللي فات ممكن يتبني بإيدك. الـ frameworks بتجمّع الأنماط دي جاهزة، و A2A بيخلّي agents من شركات مختلفة تكلّم بعض. الجزء ده بيوريك إمتى ده يفيد وإمتى يبقى تقل على الفاضي.',
      },
    },
  },
  {
    parts: ['b5', 'd9'],
    title: 'Coding agents and controlling an AI tool',
    titleAr: 'الـ Coding agents والتحكم في أداة AI',
    summary: 'The coding-agent loop on a real repo, then teaching and controlling a tool such as Claude: memory files, permissions and environments.',
    summaryAr: 'الـ loop بتاع الـ coding agent على repo حقيقي، وبعدين إزاي تعلّم أداة زي Claude وتتحكم فيها: ملفات الـ memory والـ permissions والبيئات.',
    bridges: {
      d9: {
        en: 'A coding agent is only as safe as the rules around it. This part shows how to teach it your conventions and fence off what it may touch.',
        ar: 'الـ coding agent أمانه على قد القواعد اللي حواليه. الجزء ده بيوريك إزاي تعلّمه طريقتك وتحدد يقدر يلمس إيه.',
      },
    },
  },
  {
    parts: ['a8', 'd7'],
    title: 'Evals and LLMOps',
    titleAr: 'الـ Evals والـ LLMOps',
    summary: 'Test sets, graders and the statistics you need, then tracing, monitoring and deployment to keep a system healthy after launch.',
    summaryAr: 'الـ test sets والـ graders والإحصاء اللي محتاجه، وبعدين الـ tracing والـ monitoring والـ deployment عشان النظام يفضل سليم بعد الإطلاق.',
    bridges: {
      d7: {
        en: 'Evals tell you a system works on the day you ship it. LLMOps keeps checking once real users arrive.',
        ar: 'الـ evals بتقولك النظام شغال يوم ما تطلقه. الـ LLMOps بيكمّل يتأكد بعد ما المستخدمين الحقيقيين يوصلوا.',
      },
    },
  },
  {
    parts: ['a9', 'd8'],
    title: 'Failure modes, security and responsible AI',
    titleAr: 'أنواع الفشل والـ security والـ Responsible AI',
    summary: 'Hallucination, prompt injection and their controls, then governance, risk and red teaming.',
    summaryAr: 'الـ hallucination والـ prompt injection وطرق التحكم فيهم، وبعدين الـ governance والمخاطر والـ red teaming.',
    bridges: {
      d8: {
        en: 'Controls stop the attacks you know about. Governance decides which risks you accept, who signs off, and how you test for the attacks you have not seen yet.',
        ar: 'الـ controls بتوقف الهجمات المعروفة. الـ governance بتحدد أنهي مخاطر تقبلها، ومين يوافق، وإزاي تختبر هجمات لسه ماشفتهاش.',
      },
    },
  },
  {
    parts: ['a10', 'd4'],
    title: 'Cost, latency and local models',
    titleAr: 'التكلفة والـ latency والـ models المحلية',
    summary: 'Caching, batching, routing and latency budgets, then running models on your own machine with quantization, Ollama and vLLM.',
    summaryAr: 'الـ caching والـ batching والـ routing وميزانية الـ latency، وبعدين تشغيل الـ models على جهازك بالـ quantization و Ollama و vLLM.',
    bridges: {
      d4: {
        en: 'Running a model yourself is one more lever on cost, latency and privacy. This part shows what it takes and when it beats an API.',
        ar: 'إنك تشغّل الـ model بنفسك ده مفتاح زيادة للتكلفة والـ latency والخصوصية. الجزء ده بيوريك محتاج إيه وإمتى يكسب الـ API.',
      },
    },
  },
  {
    parts: ['a11', 'a12'],
    title: 'Choosing the lever and reviewing an architecture',
    titleAr: 'اختيار المفتاح ومراجعة الـ architecture',
    summary: 'How a modern LLM is made, choosing between prompt, RAG, tools and training, then a full architecture review as your capstone.',
    summaryAr: 'إزاي الـ LLM الحديث بيتعمل، والاختيار بين الـ prompt والـ RAG والـ tools والـ training، وبعدين مراجعة architecture كاملة كـ capstone.',
    bridges: {
      a12: {
        en: 'Each lever is now a choice you can defend. The capstone puts them together: review a full architecture, step by step.',
        ar: 'كل مفتاح بقى اختيار تقدر تدافع عنه. الـ capstone بيجمعهم: راجع architecture كاملة خطوة بخطوة.',
      },
    },
  },
  {
    parts: ['c1', 'c2'],
    title: 'Leading AI in a team and in teaching',
    titleAr: 'قيادة الـ AI في فريق وفي التدريس',
    summary: 'Roll AI out to a team and measure its value with the right KPIs, then teach AI and teach with it.',
    summaryAr: 'طلّع الـ AI لفريق وقيس قيمته بالـ KPIs الصح، وبعدين درّس الـ AI ودرّس بيه.',
    bridges: {
      c2: {
        en: 'Rolling AI out to a team is a teaching job. The same habits carry into a classroom, with students in place of engineers.',
        ar: 'نشر الـ AI في فريق هو في الأصل شغلانة تدريس. نفس العادات بتنفع في الفصل، بس مع طلبة بدل مهندسين.',
      },
    },
  },
  {
    parts: ['c3', 'c4'],
    title: 'AI in a startup and your AI operating system',
    titleAr: 'الـ AI في startup والـ AI operating system بتاعك',
    summary: 'Use AI to build a startup lean, then turn everything in the course into your own weekly AI operating system.',
    summaryAr: 'استخدم الـ AI عشان تبني startup بأقل موارد، وبعدين حوّل كل اللي في الكورس لـ AI operating system أسبوعي بتاعك.',
    bridges: {
      c4: {
        en: 'The startup playbook is one use of these skills. Your operating system makes them a weekly habit across all your work.',
        ar: 'خطة الـ startup هي استخدام واحد للمهارات دي. الـ operating system بتاعك بيخليها عادة أسبوعية في كل شغلك.',
      },
    },
  },
];

const OWNER = new Map<string, string>(MODULES.flatMap((m) => m.parts.map((p) => [p, m.parts[0]] as [string, string])));

/** The module a source chapter now lives in (itself when it leads a module). */
export const moduleOf = (chapterId: string): string => OWNER.get(chapterId) ?? chapterId;
/** The source chapters of a module, in reading order. */
export const partsOf = (moduleId: string): string[] => MODULES.find((m) => m.parts[0] === moduleId)?.parts ?? [moduleId];
export const specOf = (moduleId: string): ModuleSpec | undefined => MODULES.find((m) => m.parts[0] === moduleId);
