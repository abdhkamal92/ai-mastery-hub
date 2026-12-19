import { Fragment, useMemo } from 'react';
import type { Block } from '../content/types';
import { Inline, parseInline } from '../lib/inline';
import { adoptLegacy, plainText, rangesFor, segments, type Anchor, type Range } from '../lib/highlight';
import Equation from './Equation';
import { Interactive } from '../interactives/registry';
import { slugify } from '../lib/search';

/** Render a block's text with the user's highlights marked by position (block + offset), so a phrase is never marked elsewhere. */
function Marked({ text, ranges }: { text: string; ranges: Range[] }) {
  if (!ranges.length) return <Inline text={text} />;
  const parts = parseInline(text);
  let off = 0;
  return (
    <>
      {parts.map((p, i) => {
        const from = off;
        off += p.value.length;
        const inner = segments(from, off, ranges).map((sg, j) => {
          const t = p.value.slice(sg.text[0] - from, sg.text[1] - from);
          return sg.marked ? <mark key={j} className="hl">{t}</mark> : <Fragment key={j}>{t}</Fragment>;
        });
        switch (p.kind) {
          case 'b': return <strong key={i}>{inner}</strong>;
          case 'i': return <em key={i}>{inner}</em>;
          case 'code': return <code key={i}>{inner}</code>;
          case 'link': return <a key={i} href={p.href} target={p.href!.startsWith('#') ? undefined : '_blank'} rel="noopener noreferrer">{inner}</a>;
          default: return <Fragment key={i}>{inner}</Fragment>;
        }
      })}
    </>
  );
}

export default function ChapterBlocks({ blocks, marks }: { blocks: Block[]; marks: Anchor[] }) {
  // Index the visible text of every highlightable block once, then resolve highlights to ranges per block.
  const plains = useMemo(() => blocks.flatMap((b, i) => (b.type === 'p' ? [{ key: `b${i}`, plain: plainText(b.text) }] : b.type === 'list' ? b.items.map((it, j) => ({ key: `b${i}-${j}`, plain: plainText(it) })) : [])), [blocks]);
  const anchors = useMemo(() => adoptLegacy(plains, marks), [plains, marks]);
  const plainOf = useMemo(() => new Map(plains.map((p) => [p.key, p.plain])), [plains]);
  const R = (key: string) => (anchors.length ? rangesFor(key, plainOf.get(key) ?? '', anchors) : []);
  return (
    <div className="prose-hub">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'p':
            return <p key={i} data-hl={`b${i}`}><Marked text={b.text} ranges={R(`b${i}`)} /></p>;
          case 'h':
            return <h2 key={i} id={`s-${slugify(b.text)}`} className="scroll-mt-24">{b.text}</h2>;
          case 'list':
            return <ul key={i}>{b.items.map((it, j) => <li key={j} data-hl={`b${i}-${j}`}><Marked text={it} ranges={R(`b${i}-${j}`)} /></li>)}</ul>;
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
