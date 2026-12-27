import { useState } from 'react';
import { eraseEverywhere, signOutAndWipe, syncNow, useCloud } from '../lib/cloud';

const LABEL = { syncing: 'Syncing…', synced: 'Synced', offline: 'Offline. Changes will sync when you reconnect.', error: 'Could not sync' } as const;

/** Account and sync controls, shown only on the hosted website. */
export default function CloudSection() {
  const c = useCloud();
  const [msg, setMsg] = useState('');
  const run = (f: () => Promise<void>, done = '') => { setMsg(''); f().then(() => setMsg(done), (e: Error) => setMsg(e.message)); };
  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">Account and sync</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">Signed in as <span dir="ltr">{c.email || '…'}</span>. Progress, notes, results and flashcards follow you to every device you sign in on. The Gemini key, theme, text size and library files stay on each device.</p>
      <p className="text-sm" role="status">{LABEL[c.status]}{c.status === 'synced' && c.at ? ` at ${new Date(c.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}{c.error && `: ${c.error}`}</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={() => run(syncNow)}>Sync now</button>
        <button className="btn-ghost" onClick={() => { if (window.confirm('Sign out and remove your data from this device, including library files and the Gemini key? Your synced progress and notes stay in the cloud.')) run(signOutAndWipe); }}>Sign out of this device</button>
        <button className="btn-ghost !text-rose-600" onClick={() => { if (window.confirm('Erase all progress, notes, results and flashcards from the cloud and from every device you use? This also clears library files and settings here. This cannot be undone. Export a backup first if you may want it back.')) run(eraseEverywhere, 'Everything was erased.'); }}>Erase everything everywhere</button>
      </div>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </section>
  );
}
