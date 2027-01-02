import { useWidgetState } from './widgetState';
import { Frame } from './ui';
import { argmax, flipPoints, weightedTotals } from '../lib/matrix';

interface MatrixData {
  title: string;
  note: string;
  options: string[];
  criteria: string[];
  weights: number[];
  scores: number[][]; // options × criteria, 1-5 (5 = best for you)
}

function DecisionMatrix({ data }: { data: MatrixData }) {
  const [weights, setWeights] = useWidgetState('weights', data.weights);
  const [scores, setScores] = useWidgetState('scores', data.scores);
  const totals = weightedTotals(scores, weights);
  const win = argmax(totals);
  const flips = flipPoints(scores, weights);
  return (
    <Frame title={data.title} kind="Comparison and decision matrix" note={data.note}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-xs">
          <thead>
            <tr>
              <th className="p-1 text-left">Option</th>
              {data.criteria.map((c, j) => (
                <th key={c} className="p-1 text-center font-semibold">
                  <div>{c}</div>
                  <input aria-label={`Weight of ${c}`} type="range" min={0} max={5} value={weights[j]} onChange={(e) => setWeights(weights.map((w, k) => (k === j ? Number(e.target.value) : w)))} className="w-16" />
                  <div className="font-mono text-[10px] text-slate-500">w={weights[j]}{flips[j] !== null ? ` · flips at ${flips[j]! > 0 ? '+' : ''}${flips[j]}` : ''}</div>
                </th>
              ))}
              <th className="p-1 text-right">Score</th>
            </tr>
          </thead>
          <tbody>
            {data.options.map((o, i) => (
              <tr key={o} className={`border-t border-slate-100 dark:border-slate-800 ${i === win ? 'bg-brand-50 dark:bg-brand-600/15' : ''}`}>
                <td className="p-1 font-medium">{i === win && '★ '}{o}</td>
                {data.criteria.map((c, j) => (
                  <td key={c} className="p-1 text-center">
                    <select aria-label={`${o} on ${c}`} className="rounded border border-slate-300 bg-transparent px-1 py-0.5 dark:border-slate-700" value={scores[i][j]} onChange={(e) => setScores(scores.map((r, a) => (a === i ? r.map((s, b) => (b === j ? Number(e.target.value) : s)) : r)))}>
                      {[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </td>
                ))}
                <td className="p-1 text-right font-mono font-semibold">{totals[i].toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">Scores are 1-5 (5 = best for you). Weights 0-5. “Flips at” shows how far a weight must move before the winner changes: a small number means your decision is fragile on that criterion.</p>
    </Frame>
  );
}

export function PatternMatrix() {
  return (
    <DecisionMatrix data={{
      title: 'Choosing an agent architecture',
      note: 'Starting scores are reasoned judgments, not measurements. Re-score for your task.',
      options: ['Single LLM call', 'Prompt chain (workflow)', 'Router + specialists', 'Single agent + tools', 'Orchestrator + subagents'],
      criteria: ['Quality on complex tasks', 'Predictability', 'Low cost', 'Low latency', 'Easy to debug'],
      weights: [4, 4, 3, 2, 3],
      scores: [[2, 5, 5, 5, 5], [3, 5, 4, 4, 4], [3, 4, 4, 4, 4], [4, 3, 3, 3, 3], [5, 2, 1, 2, 2]],
    }} />
  );
}

export function ModelMatrix() {
  return (
    <DecisionMatrix data={{
      title: 'Prompting vs RAG vs fine-tuning',
      note: 'Typical order of escalation: prompt well, then add retrieval, then consider fine-tuning only for style, format or narrow skills. Scores are judgments; adjust them.',
      options: ['Better prompting + examples', 'RAG over your documents', 'Fine-tuning', 'Larger / reasoning model'],
      criteria: ['Uses fresh / private facts', 'Cost to build', 'Running cost', 'Consistency of format', 'Time to ship'],
      weights: [4, 3, 3, 2, 4],
      scores: [[1, 5, 4, 3, 5], [5, 3, 3, 3, 3], [2, 1, 4, 5, 1], [1, 5, 2, 3, 5]],
    }} />
  );
}

export function PlatformMatrix() {
  return (
    <DecisionMatrix data={{
      title: 'Which platform for which job (your router)',
      note: 'Starting scores are my judgments as of December 2026 for typical work, not benchmarks. Platforms change monthly: re-score after the Module 3 and 4 labs using your own side-by-side tests.',
      options: ['Claude', 'ChatGPT', 'Gemini', 'Gemini Notebook', 'M365 Copilot'],
      criteria: ['Long technical writing', 'Coding / agents', 'Source-grounded study', 'Office files and email', 'Multimodal (image, audio, video)'],
      weights: [4, 4, 3, 3, 2],
      scores: [[5, 5, 3, 2, 3], [4, 4, 3, 2, 5], [4, 4, 4, 3, 5], [3, 1, 5, 1, 4], [3, 2, 3, 5, 3]],
    }} />
  );
}
