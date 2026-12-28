import { useState } from 'react';
import { useSettings } from '../lib/settings';
import { eraseAll, exportAll, importAll } from '../lib/store';
import LearningModeSwitch from '../components/LearningMode';
import { saveTextFile } from '../lib/saveFile';
import { speechAvailable } from '../lib/speech';
import { NEWS_SOURCES } from '../content/newsSources';
import { Link } from 'react-router-dom';
import { listModels } from '../lib/gemini';
import { cloudEnabled } from '../lib/cloudConfig';
import CloudSection from '../components/CloudSection';

export default function SettingsPage() {
  const [s, setS] = useSettings();
  const [models, setModels] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="card space-y-3">
        <h2 className="font-semibold">Learning</h2>
        <div>
          <label className="label" htmlFor="lname">Your name (printed on certificates)</label>
          <input id="lname" className="input" value={s.learnerName} onChange={(e) => setS({ learnerName: e.target.value })} placeholder="Full name" autoComplete="name" />
        </div>
        <div>
          <div className="label">How lessons are shown</div>
          <LearningModeSwitch />
          <p className="mt-1 text-xs text-slate-500">Text: reading first, video on demand. Video: the animated lesson first, reading folded away. Both: video on top, full text below.</p>
        </div>
        {speechAvailable() && (
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.narration} onChange={(e) => setS({ narration: e.target.checked })} /> Narrate video lessons with the device voice</label>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Study schedule (optional)</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.studyPlan} onChange={(e) => setS({ studyPlan: e.target.checked })} /> Show a weekly schedule with dates</label>
        <p className="text-xs text-slate-500">The Academy is self-paced. The schedule only adds planned dates on the Progress page and a plan-based finish estimate.</p>
        {s.studyPlan && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="sd">Start date</label><input id="sd" type="date" className="input" value={s.startDate} onChange={(e) => setS({ startDate: e.target.value })} /></div>
            <div><label className="label" htmlFor="hw">Hours per week</label><input id="hw" type="number" min={1} max={40} className="input" value={s.hoursPerWeek} onChange={(e) => setS({ hoursPerWeek: Math.min(40, Math.max(1, Number(e.target.value) || 1)) })} /></div>
          </div>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">AI News</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.newsEnabled} onChange={(e) => setS({ newsEnabled: e.target.checked })} /> Download and show AI news</label>
        <p className="text-xs text-slate-500">From {NEWS_SOURCES.length} RSS and Atom sources: {NEWS_SOURCES.map((n) => n.name).join(', ')}. The Android app reads them directly; the website shows a daily snapshot. The last update is kept for offline reading. When off, nothing is downloaded and the News tab is hidden.</p>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Appearance</h2>
        <div className="flex gap-2" role="radiogroup" aria-label="Theme">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button key={t} role="radio" aria-checked={s.theme === t} className={s.theme === t ? 'btn-primary' : 'btn-ghost'} onClick={() => setS({ theme: t })}>{t[0].toUpperCase() + t.slice(1)}</button>
          ))}
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Gemini API (free tier)</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Powers document chat, indexing and the prompt sandbox. Create a key in <a className="text-brand-600 underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a>. The key stays in this device's storage and is sent only to Google. Your chat subscriptions do not include API access, which is why a separate key is needed.</p>
        <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">On Google's unpaid tier, content you send may be used to improve Google products. Do not send employer-confidential documents.</div>
        <div>
          <label className="label" htmlFor="key">API key</label>
          <div className="flex gap-2">
            <input id="key" className="input font-mono" type={show ? 'text' : 'password'} autoComplete="off" value={s.geminiKey} onChange={(e) => setS({ geminiKey: e.target.value.trim() })} placeholder="AIza…" />
            <button className="btn-ghost" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="cm">Chat model</label><input id="cm" className="input font-mono" value={s.chatModel} onChange={(e) => setS({ chatModel: e.target.value.trim() })} /></div>
          <div><label className="label" htmlFor="em">Embedding model</label><input id="em" className="input font-mono" value={s.embedModel} onChange={(e) => setS({ embedModel: e.target.value.trim() })} /></div>
        </div>
        <button className="btn-ghost" onClick={async () => { try { setModels(await listModels(s.geminiKey)); } catch (e) { setMsg((e as Error).message); } }}>List models available to my key</button>
        {models.length > 0 && <pre className="max-h-48 overflow-auto rounded-lg bg-slate-100 p-2 text-[11px] dark:bg-slate-800">{models.join('\n')}</pre>}
      </section>

      {cloudEnabled && <CloudSection />}

      <section className="card space-y-3">
        <h2 className="font-semibold">Your data</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">{cloudEnabled ? 'A backup file moves progress between the Android app and this website. Importing one adds to what you already have here.' : 'Progress, notes, exam results, certificates and flashcards live only on this device. Export a backup to move them between web and phone.'} The API key is never exported. Library files are not included.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => { void saveTextFile(`ai-mastery-backup-${new Date().toISOString().slice(0, 10)}.json`, exportAll(), 'application/json').catch((e: Error) => setMsg(`Could not save the backup: ${e.message}`)); }}>Export backup</button>
          <label className="btn-ghost cursor-pointer">Import backup<input type="file" accept="application/json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setMsg(`Imported ${importAll(await f.text(), cloudEnabled)} items. Reloading…`); setTimeout(() => location.reload(), 800); } catch (err) { setMsg((err as Error).message); } }} /></label>
          {!cloudEnabled && <button className="btn-ghost !text-rose-600" onClick={async () => { if (!window.confirm('Erase all progress, notes, exam results, certificates, flashcards, library files and settings on this device? This cannot be undone. Export a backup first if you may want it back.')) return; await eraseAll(); setMsg('Everything was erased. Reloading…'); setTimeout(() => location.reload(), 600); }}>Erase all data on this device</button>}
        </div>
        <p className="text-xs text-slate-500">See the <Link className="underline" to="/privacy">privacy policy</Link> for what the app sends and where.</p>
      </section>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </div>
  );
}
