import { useState } from 'react';
import { Link } from 'react-router-dom';
import { stageById } from '../content/academy';
import { parseCertificateId, verifyCertificate } from '../lib/academy';

/** Check that a certificate ID matches the name and score printed on it. */
export default function Verify() {
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [score, setScore] = useState('');
  const parsed = parseCertificateId(id);
  const ready = parsed && name.trim().length > 1 && score !== '';
  const ok = ready && verifyCertificate({ id: id.trim().toUpperCase(), stage: parsed.stage, name: name.trim().replace(/\s+/g, ' '), score: Number(score), date: parsed.date });
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <nav className="text-xs text-slate-500"><Link to="/learn" className="hover:underline">AI Academy</Link> / Verify</nav>
      <h1 className="text-2xl font-bold">Verify a certificate</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">Type the ID, name and score exactly as printed. The check runs on this device: it confirms the details were not changed after the certificate was issued. It is not a signature and does not prove who issued it.</p>
      <section className="card space-y-3">
        <div><label className="label" htmlFor="v-id">Certificate ID</label><input id="v-id" className="input font-mono uppercase" value={id} onChange={(e) => setId(e.target.value)} placeholder="AMH-F-20261223-XXXXXX" autoComplete="off" /></div>
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
          <div><label className="label" htmlFor="v-name">Name</label><input id="v-name" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label" htmlFor="v-score">Score %</label><input id="v-score" className="input" inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value.replace(/\D/g, '').slice(0, 3))} /></div>
        </div>
        {id && !parsed && <p className="text-sm text-amber-700 dark:text-amber-300">That does not look like a certificate ID (AMH-stage-date-code).</p>}
        {parsed && <p className="text-xs text-slate-500">Stage {stageById(parsed.stage)?.n}: {stageById(parsed.stage)?.name} · issued {parsed.date}</p>}
        {ready && (
          <div role="status" className={`rounded-xl p-3 text-sm font-semibold ${ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200' : 'bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200'}`}>
            {ok ? '✓ The details match this ID.' : '✗ The details do not match this ID.'}
          </div>
        )}
      </section>
    </div>
  );
}
