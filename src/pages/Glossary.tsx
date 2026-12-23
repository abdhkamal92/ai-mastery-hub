import { useState } from 'react';
import { moduleNo } from '../content/academy';
import { Link, useSearchParams } from 'react-router-dom';
import { GLOSSARY } from '../content';

export default function Glossary() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const list = GLOSSARY.filter((g) => (g.term + ' ' + g.def).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.term.localeCompare(b.term));
  return (
    <div>
      <h1 className="text-2xl font-bold">Glossary</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{GLOSSARY.length} terms, each linked to the module that teaches it.</p>
      <input aria-label="Search glossary" className="input mt-4" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} />
      <dl className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
        {list.map((g) => (
          <div key={g.term} className="py-3">
            <dt className="flex items-center justify-between font-semibold">{g.term}<Link className="chip" to={`/learn/${g.chapter}`}>M{moduleNo(g.chapter)}</Link></dt>
            <dd className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{g.def}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
