import { motion } from 'framer-motion';
import { moduleNo } from '../content/academy';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { chapterById } from '../content';
import { mdLines, relevantContext, suggestions, systemPrompt, trimTurns } from '../lib/assistant';
import { generateStream, type ChatTurn } from '../lib/gemini';
import { Inline } from '../lib/inline';
import { EXAMPLE_DOMAINS, useSettings, type ExampleDomain } from '../lib/settings';
import type { TutorAsk } from '../lib/tutorBus';
import OpenIn from './OpenIn';

export interface AssistantState {
  turns: ChatTurn[];
  setTurns: (t: ChatTurn[]) => void;
}

/** Side panel tutor. Uses the learner's own Gemini key and the chapter on screen as context. */
export default function AssistantPanel({ chapterId, onClose, turns, setTurns, pending, onPendingConsumed }: { chapterId?: string; onClose: () => void; pending?: TutorAsk | null; onPendingConsumed?: () => void } & AssistantState) {
  const [s, setS] = useSettings();
  const [prefs, setPrefs] = useState(false);
  const ch = chapterId ? chapterById(chapterId) : undefined;
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [turns.length, busy]);
  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      abortRef.current?.abort();
    };
  }, [onClose]);

  const send = async (text: string, label?: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const next: ChatTurn[] = [...turns, { role: 'user', text: question, ...(label ? { label } : {}) }];
    setTurns(next);
    setQ('');
    setErr('');
    if (!s.geminiKey) return;
    setBusy(true);
    abortRef.current = new AbortController();
    try {
      // Stream the answer in, so the first words appear in about a second instead of after the whole reply.
      await generateStream(s.geminiKey, s.chatModel, trimTurns(next), (soFar) => setTurns([...next, { role: 'model', text: soFar }]), { system: systemPrompt(ch ? relevantContext(ch, question) : undefined, { socratic: s.tutorMode === 'socratic', domain: s.exampleDomain }), temperature: 0.5, signal: abortRef.current.signal });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // A question sent from elsewhere in the app (Explain my mistake, Select & Ask AI).
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    if (!pending) return;
    onPendingConsumed?.();
    void sendRef.current(pending.text, pending.label);
  }, [pending, onPendingConsumed]);

  const lastQ = [...turns].reverse().find((t) => t.role === 'user')?.text ?? '';
  const handoffPrompt = `${ch ? `I'm studying "${ch.title}" (${ch.summary}).\n\n` : ''}${lastQ}`;

  return (
    <motion.aside
      role="dialog"
      aria-label="AI assistant"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 380, damping: 38 }}
      className="fixed inset-0 z-40 flex flex-col border-l border-white/10 bg-white shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[420px] dark:bg-[#071027]"
    >
      <header className="relative overflow-hidden bg-gradient-to-r from-[#040b1f] via-brand-700 to-sky-500 px-4 pb-3 pt-[calc(var(--sat)+0.75rem)] text-white sm:pt-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-300" /></span>
            <div>
              <div className="text-sm font-bold">AI tutor</div>
              <div className="text-[11px] text-white/75">{s.geminiKey ? s.chatModel : 'No Gemini key yet'}{ch ? ` · reading ${`M${moduleNo(ch.id)}`}` : ''}</div>
            </div>
          </div>
          <div className="flex gap-1">
            <button className={`rounded-lg px-2 py-1 text-xs hover:bg-white/15 ${prefs ? 'bg-white/15' : ''}`} aria-expanded={prefs} onClick={() => setPrefs(!prefs)}>{s.tutorMode === 'socratic' ? 'Socratic' : 'Direct'} ▾</button>
            {turns.length > 0 && <button className="rounded-lg px-2 py-1 text-xs hover:bg-white/15" onClick={() => { setTurns([]); setErr(''); }}>New chat</button>}
            <button className="rounded-lg px-2 py-1 text-lg leading-none hover:bg-white/15" aria-label="Close assistant" onClick={onClose}>×</button>
          </div>
        </div>
        {prefs && (
          <div className="mt-3 grid gap-2 rounded-xl bg-white/10 p-3 text-xs">
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Tutor style">
              <span className="w-20 shrink-0 text-white/80">Style</span>
              {(['direct', 'socratic'] as const).map((m) => (
                <button key={m} role="radio" aria-checked={s.tutorMode === m} onClick={() => setS({ tutorMode: m })} className={`rounded-lg px-2.5 py-1 font-semibold ${s.tutorMode === m ? 'bg-white text-brand-700' : 'bg-white/10'}`}>{m === 'direct' ? 'Direct answers' : 'Socratic (guide me)'}</button>
              ))}
            </div>
            <label className="flex items-center gap-2">
              <span className="w-20 shrink-0 text-white/80">Examples</span>
              <select className="flex-1 rounded-lg bg-white/15 px-2 py-1 text-white [&>option]:text-slate-900" value={s.exampleDomain} onChange={(e) => setS({ exampleDomain: e.target.value as ExampleDomain })}>
                {Object.entries(EXAMPLE_DOMAINS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
          </div>
        )}
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
        {!s.geminiKey && (
          <div className="rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100">
            Add your free Gemini API key in <Link className="font-semibold underline" to="/settings" onClick={onClose}>Settings</Link> to get answers here. Until then, questions open in your Claude, ChatGPT or Gemini subscription. Google's free tier may use what you send to improve its products, so keep confidential work out.
          </div>
        )}
        {turns.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">{ch ? `Ask anything about "${ch.title}" or any AI topic.` : 'Ask anything about AI systems or the platforms.'}</p>
            {suggestions(ch).map((t) => (
              <button key={t} className="block w-full rounded-xl border border-brand-200 bg-brand-50/60 px-3 py-2 text-left text-sm text-brand-900 transition hover:border-brand-400 hover:bg-brand-50 dark:border-white/10 dark:bg-white/5 dark:text-sky-100 dark:hover:bg-white/10" onClick={() => send(t)}>{t}</button>
            ))}
          </div>
        )}
        {turns.map((t, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={t.role === 'user' ? 'ml-8 rounded-2xl rounded-br-sm bg-gradient-to-br from-brand-600 to-sky-500 px-3 py-2 text-sm text-white' : 'mr-4 rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-sm leading-6 text-slate-800 dark:bg-white/5 dark:text-slate-100'}>
            {t.role === 'user' ? <div className="whitespace-pre-wrap" dir="auto">{t.label ?? t.text}</div> : <Answer text={t.text} />}
          </motion.div>
        ))}
        {busy && turns[turns.length - 1]?.role === 'user' && (
          <div className="mr-4 flex w-16 gap-1 rounded-2xl bg-slate-100 px-3 py-3 dark:bg-white/5" aria-label="Thinking">
            {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${d * 0.15}s` }} />)}
          </div>
        )}
        {err && <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-500/10 dark:text-rose-200">⚠ {err}</p>}
        {!s.geminiKey && lastQ && <OpenIn prompt={handoffPrompt} targets={['claude', 'chatgpt', 'gemini']} />}
        <div ref={endRef} />
      </div>

      <form className="border-t border-slate-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/10" onSubmit={(e) => { e.preventDefault(); send(q); }}>
        <div className="flex items-end gap-2">
          <label htmlFor="assistant-q" className="sr-only">Message</label>
          <textarea
            id="assistant-q"
            ref={inputRef}
            rows={1}
            dir="auto"
            className="input max-h-32 min-h-10 flex-1 resize-none"
            value={q}
            placeholder="Ask the tutor…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(q);
              }
            }}
          />
          <button type="submit" className="btn-primary !px-3" disabled={busy || !q.trim()} aria-label="Send">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}><path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </form>
    </motion.aside>
  );
}

function Answer({ text }: { text: string }) {
  return (
    <div className="space-y-1.5" dir="auto">
      {mdLines(text).map((l, i) =>
        l.kind === 'h' ? <p key={i} className="pt-1 font-semibold"><Inline text={l.text} /></p>
        : l.kind === 'li' ? <p key={i} className="flex gap-2"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" /><span><Inline text={l.text} /></span></p>
        : l.kind === 'ol' ? <p key={i} className="ps-1"><Inline text={l.text} /></p>
        : l.kind === 'code' ? <pre key={i} className="overflow-x-auto rounded-lg bg-slate-900 p-2 text-xs text-slate-100"><code>{l.text}</code></pre>
        : <p key={i}><Inline text={l.text} /></p>,
      )}
    </div>
  );
}
