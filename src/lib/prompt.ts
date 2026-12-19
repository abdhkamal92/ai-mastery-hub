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
    { id: 'context', ok: p.length > 280 || has(/<(document|context|data)>|```/), label: 'Supplies context or data', tip: 'Paste the material, delimited with tags like <document>…</document>.' },
    { id: 'format', ok: has(/\b(format|json|table|bullet|markdown|sections?|headings?|words|sentences)\b/), label: 'Specifies output format or length', tip: 'Say the shape: "a table with columns…", "under 150 words", "JSON matching…".' },
    { id: 'examples', ok: has(/\bexample|e\.g\.|for instance|<example>/), label: 'Gives an example', tip: 'One good example beats three paragraphs of description.' },
    { id: 'criteria', ok: has(/\b(must|should|avoid|do not|don't|only|criteria|constraints?)\b/), label: 'States constraints or success criteria', tip: 'What would make the answer wrong? Say it.' },
    { id: 'uncertainty', ok: has(/not sure|uncertain|don't know|do not know|if unsure|say so|flag/), label: 'Permits "I don\'t know"', tip: 'Tell it to flag uncertainty instead of guessing; this cuts hallucination.' },
  ];
}
