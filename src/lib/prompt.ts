/** Prompt template rendering and a structural lint, used by the prompt sandbox. */
export function templateVars(tpl: string): string[] {
  return [...new Set([...tpl.matchAll(/\{\{\s*([\w-]+)\s*\}\}/g)].map((m) => m[1]))];
}

export function render(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, k: string) => vars[k] ?? `{{${k}}}`);
}

export interface LintResult {
  id: string;
  ok: boolean;
  label: string;
  tip: string;
}

export function lintPrompt(p: string): LintResult[] {
  const t = p.toLowerCase();
  const has = (re: RegExp) => re.test(t);
  return [
    { id: 'role', ok: has(/\byou are\b|\bact as\b|\brole\b/), label: 'Sets a role or audience', tip: 'Say who the model is and who the answer is for (e.g. "for a senior analog engineer").' },
    { id: 'task', ok: has(/\b(write|summari[sz]e|extract|review|compare|explain|draft|classify|list|analy[sz]e|design)\b/), label: 'States the task with a clear verb', tip: 'Lead with one concrete verb: review, extract, compare.' },
    { id: 'context', ok: p.length > 280 || has(/<[a-z][\w-]*>|```/), label: 'Supplies context or data', tip: 'Paste the material, delimited with tags like <document>…</document>.' },
    { id: 'format', ok: has(/\b(format|json|table|bullet|markdown|sections?|headings?|words|sentences)\b/), label: 'Specifies output format or length', tip: 'Say the shape: "a table with columns…", "under 150 words", "JSON matching…".' },
    { id: 'examples', ok: has(/\bexample|e\.g\.|for instance|<example>/), label: 'Gives an example', tip: 'One good example beats three paragraphs of description.' },
    { id: 'criteria', ok: has(/\b(must|should|avoid|do not|don't|only|criteria|constraints?)\b/), label: 'States constraints or success criteria', tip: 'What would make the answer wrong? Say it.' },
    { id: 'uncertainty', ok: has(/not sure|uncertain|don't know|do not know|if unsure|say so|flag/), label: 'Permits "I don\'t know"', tip: 'Tell it to flag uncertainty instead of guessing; this cuts hallucination.' },
  ];
}

/* ---------------- Arabic-aware scoring ---------------- */

/** Fold Arabic spelling variants so patterns match: drop diacritics and tatweel, unify alef, yaa and taa marbuta. */
export function normalizeArabic(s: string): string {
  return s
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

const AR = /[\u0600-\u06FF]/g;
export function detectLang(s: string): 'en' | 'ar' | 'mixed' {
  const letters = (s.match(/[A-Za-z\u0600-\u06FF]/g) ?? []).length;
  if (!letters) return 'en';
  const n = (s.match(AR) ?? []).length;
  return n / letters > 0.8 ? 'ar' : n >= 2 ? 'mixed' : 'en';
}

/** Arabic word at a word start, allowing the attached conjunctions و / ف. */
const arWords = (words: string[]) => new RegExp(`(?:^|[^\\u0600-\\u06FF])(?:و|ف)?(?:${words.join('|')})`);
const AR_RULES: Record<string, RegExp> = {
  role: arWords(['انت', 'بصفتك', 'دورك', 'تصرف ك', 'تقمص', 'اعتبر نفسك']),
  task: arWords(['اكتب', 'لخص', 'استخرج', 'راجع', 'قارن', 'اشرح', 'صنف', 'حلل', 'صمم', 'اذكر', 'اعد', 'ترجم', 'صغ', 'اقترح', 'قيم']),
  format: arWords(['تنسيق', 'جدول', 'نقاط', 'قائمه', 'كلمه', 'كلمات', 'جمل', 'جمله', 'فقره', 'فقرات', 'عناوين', 'بصيغه', 'شكل']),
  examples: arWords(['مثال', 'امثله', 'مثلا', 'علي سبيل المثال']),
  criteria: arWords(['يجب', 'لا ت', 'تجنب', 'فقط', 'شروط', 'معايير', 'ممنوع', 'بدون', 'لا يزيد']),
  uncertainty: arWords(['لا اعرف', 'غير متاكد', 'لست متاكد', 'اذا لم تكن متاكدا?', 'قل ذلك', 'وضح ذلك', 'اذكر ذلك', 'لا تخمن']),
};

/** lintPrompt plus Arabic patterns: a prompt written in Arabic (or mixed) is scored on the same seven checks. */
export function lintPromptAny(p: string): LintResult[] {
  const base = lintPrompt(p);
  if (detectLang(p) === 'en') return base;
  const n = normalizeArabic(p);
  return base.map((r) => (r.ok || !AR_RULES[r.id] ? r : { ...r, ok: AR_RULES[r.id].test(n) }));
}

/* ---------------- Versions and diffs ---------------- */

export interface PromptVersion { id: string; at: number; label: string; tpl: string; score: number }

/** Add a version unless it is identical to the newest one. Newest first, capped. */
export function addVersion(list: PromptVersion[], v: PromptVersion, cap = 40): PromptVersion[] {
  if (list[0]?.tpl === v.tpl) return list;
  return [v, ...list].slice(0, cap);
}

export interface DiffLine { type: 'same' | 'add' | 'del'; text: string }
/** Line diff by longest common subsequence (prompts are short). */
export function diffLines(a: string, b: string): DiffLine[] {
  const x = a.split('\n');
  const y = b.split('\n');
  const m = x.length;
  const n = y.length;
  const L: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (x[i] === y[j]) { out.push({ type: 'same', text: x[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ type: 'del', text: x[i++] });
    else out.push({ type: 'add', text: y[j++] });
  }
  while (i < m) out.push({ type: 'del', text: x[i++] });
  while (j < n) out.push({ type: 'add', text: y[j++] });
  return out;
}

/* ---------------- Test cases ---------------- */

export interface TestCase { id: string; vars: Record<string, string>; mustInclude: string; mustNot: string; maxWords: number }
export interface CheckResult { pass: boolean; reasons: string[] }

/** Deterministic checks on one output: required phrases (one per line), forbidden phrases, and a word limit. Case-insensitive, Arabic-normalised. */
export function checkOutput(out: string, c: Pick<TestCase, 'mustInclude' | 'mustNot' | 'maxWords'>): CheckResult {
  const norm = (s: string) => normalizeArabic(s.toLowerCase());
  const o = norm(out);
  const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const reasons: string[] = [];
  for (const w of lines(c.mustInclude)) if (!o.includes(norm(w))) reasons.push(`missing “${w}”`);
  for (const w of lines(c.mustNot)) if (o.includes(norm(w))) reasons.push(`contains “${w}”`);
  const words = out.trim() ? out.trim().split(/\s+/).length : 0;
  if (c.maxWords > 0 && words > c.maxWords) reasons.push(`${words} words > ${c.maxWords}`);
  return { pass: reasons.length === 0, reasons };
}

/** CSV the Eval playground reads: case,a_pass,b_pass. */
export function toEvalCsv(rows: { id: string; a: boolean; b: boolean }[]): string {
  return ['case,a_pass,b_pass', ...rows.map((r, i) => `${i + 1},${r.a ? 1 : 0},${r.b ? 1 : 0}`)].join('\n');
}
