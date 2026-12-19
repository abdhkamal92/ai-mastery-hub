import { Fragment } from 'react';
import type { Block } from '../content/types';
import { Inline, parseInline } from '../lib/inline';
import Equation from './Equation';
import { Interactive } from '../interactives/registry';
import { slugify } from '../lib/search';

/** Render paragraph text with the user's highlights marked. */
function Marked({ text, marks }: { text: string; marks: string[] }) {
  if (!marks.length) return <Inline text={text} />;
  const parts = parseInline(text);
  return (
    <>
      {parts.map((p, i) => {
        if (p.kind !== 'text') return <Inline key={i} text={p.kind === 'b' ? `**${p.value}**` : p.kind === 'code' ? `\`${p.value}\`` : p.kind === 'i' ? `*${p.value}*` : `[${p.value}](${p.href})`} />;
        let segs: (string | { m: string })[] = [p.value];
        for (const m of marks) {
          segs = segs.flatMap((s) => {
            if (typeof s !== 'string') return [s];
            const idx = s.indexOf(m);
            if (idx < 0) return [s];
            return [s.slice(0, idx), { m }, s.slice(idx + m.length)];
          });
        }
        return <Fragment key={i}>{segs.map((s, j) => (typeof s === 'string' ? s : <mark key={j} className="hl">{s.m}</mark>))}</Fragment>;
      })}
    </>
  );
}

export default function ChapterBlocks({ blocks, marks }: { blocks: Block[]; marks: string[] }) {
  return (
    <div className="prose-hub">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'p':
            return <p key={i}><Marked text={b.text} marks={marks} /></p>;
          case 'h':
            return <h2 key={i} id={`s-${slugify(b.text)}`} className="scroll-mt-24">{b.text}</h2>;
          case 'list':
            return <ul key={i}>{b.items.map((it, j) => <li key={j}><Marked text={it} marks={marks} /></li>)}</ul>;
          case 'eq':
            return <Equation key={i} tex={b.tex} caption={b.caption} />;
          case 'callout': {
            const style = b.kind === 'warn' ? 'border-amber-400 bg-amber-50 dark:bg-amber-500/10' : b.kind === 'fact' ? 'border-sky-400 bg-sky-50 dark:bg-sky-500/10' : 'border-emerald-400 bg-emerald-50 dark:bg-emerald-500/10';
            const label = b.kind === 'warn' ? 'Caution' : b.kind === 'fact' ? 'Fact check' : 'Tip';
            return (
              <div key={i} className={`my-4 rounded-r-xl border-l-4 p-3 text-sm ${style}`} role="note">
                <strong className="mr-1">{label}.</strong><Inline text={b.text} />
              </div>
            );
          }
          case 'example':
            return (
              <div key={i} className="my-5 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="mb-2 text-sm font-semibold">{b.title}</div>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">{b.steps.map((s, j) => <li key={j}><Inline text={s} /></li>)}</ol>
              </div>
            );
          case 'code':
            return <pre key={i} className="my-4 overflow-auto rounded-xl bg-slate-950 p-3 text-xs text-slate-100">{b.code}</pre>;
          case 'interactive':
            return <div key={i} id={`s-i-${b.id}`} className="scroll-mt-24"><Interactive id={b.id} /></div>;
        }
      })}
    </div>
  );
}
