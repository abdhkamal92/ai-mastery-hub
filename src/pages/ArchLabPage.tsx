import { Interactive } from '../interactives/registry';

export default function ArchLabPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Architecture lab</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Build an agentic AI system from blocks, run it, and see where the tokens, money, time and risk go. Remove a block to see what it was worth, and save two designs to compare them.</p>
      <Interactive id="architecture-lab" />
    </div>
  );
}
