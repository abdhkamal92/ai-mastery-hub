/** "Rule-based, ML, generative AI or agent?" — the decision logic behind the AI-vs-automation matrix. */
export interface TaskTraits {
  rulesKnown: boolean; // can someone write the rules down?
  exactness: boolean; // must be exact and auditable (an auditor will ask "why?")
  unstructured: boolean; // inputs are free text, images, messy reports
  labelledHistory: boolean; // enough labelled past examples to train and measure
  multiStep: boolean; // needs several actions with feedback (open, edit, re-run, check)
  firstDraftOk: boolean; // an expert-corrected first draft is valuable
}

export type Approach = 'rules' | 'ml' | 'genai' | 'agent';

export const APPROACH_LABEL: Record<Approach, string> = {
  rules: 'Rule-based automation',
  ml: 'Predictive ML',
  genai: 'Generative AI',
  agent: 'Agentic system',
};

export interface Recommendation {
  primary: Approach;
  scores: Record<Approach, number>;
  hybrid: string;
  reasons: string[];
}

export function recommendApproach(t: TaskTraits): Recommendation {
  const s: Record<Approach, number> = { rules: 0, ml: 0, genai: 0, agent: 0 };
  const reasons: string[] = [];
  if (t.rulesKnown) { s.rules += 3; reasons.push('The rules can be written down, so deterministic code is exact, cheap and explainable.'); }
  if (t.exactness) { s.rules += 2; s.genai -= 1; s.agent -= 1; reasons.push('Exactness and audit trails favour deterministic steps; AI output needs a checker.'); }
  if (t.unstructured) { s.genai += 3; s.agent += 1; s.rules -= 1; reasons.push('Unstructured input (reports, specs, e-mail) is where language models earn their place.'); }
  if (t.labelledHistory) { s.ml += 3; reasons.push('Labelled history makes a trained predictor possible, and measurable against a baseline.'); }
  else { s.ml -= 2; }
  if (t.multiStep) { s.agent += 4; s.genai -= 1; reasons.push('Multi-step work with feedback (act, observe, retry) needs a loop with tools: an agent inside a harness.'); }
  if (t.firstDraftOk) { s.genai += 2; s.agent += 1; reasons.push('A first draft that an expert corrects is valuable, which tolerates imperfect generation.'); }
  if (!t.rulesKnown && !t.unstructured && !t.labelledHistory && !t.multiStep) { s.rules += 1; reasons.push('Nothing here calls for learning or generation yet: start by writing down what you know.'); }
  const order: Approach[] = ['rules', 'ml', 'genai', 'agent'];
  const primary = order.reduce((best, a) => (s[a] > s[best] ? a : best), 'rules' as Approach);
  const hybrid =
    t.rulesKnown && (t.unstructured || t.multiStep)
      ? 'Hybrid: keep the deterministic stage for what the rules already cover, and aim AI only at the residue. AI proposes, deterministic tools verify.'
      : primary === 'agent'
        ? 'Put the agent inside a harness: narrow tools, permissions, budgets, and a deterministic acceptance check.'
        : primary === 'genai'
          ? 'Ground it: retrieve the source documents, ask for citations, and verify anything that matters.'
          : primary === 'ml'
            ? 'Set a baseline first (a script or a prompted model) and only ship the trained model if it beats it on held-out data.'
            : 'Write the rule. Revisit AI only for cases the rules miss.';
  return { primary, scores: s, hybrid, reasons };
}
