import { Fragment, type ReactNode } from 'react';

/**
 * Minimal, safe inline markdown: **bold**, *italic*, `code`, [text](https://url).
 * No HTML is ever injected.
 */
const TOKEN = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|#\/)[^)\s]+\))/g;

export function parseInline(text: string): Array<{ kind: 'text' | 'b' | 'i' | 'code' | 'link'; value: string; href?: string }> {
  const out: Array<{ kind: 'text' | 'b' | 'i' | 'code' | 'link'; value: string; href?: string }> = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ kind: 'text', value: text.slice(last, idx) });
    const t = m[0];
    if (t.startsWith('**')) out.push({ kind: 'b', value: t.slice(2, -2) });
    else if (t.startsWith('`')) out.push({ kind: 'code', value: t.slice(1, -1) });
    else if (t.startsWith('[')) {
      const close = t.indexOf('](');
      out.push({ kind: 'link', value: t.slice(1, close), href: t.slice(close + 2, -1) });
    } else out.push({ kind: 'i', value: t.slice(1, -1) });
    last = idx + t.length;
  }
  if (last < text.length) out.push({ kind: 'text', value: text.slice(last) });
  return out;
}

export function Inline({ text }: { text: string }): ReactNode {
  return (
    <>
      {parseInline(text).map((p, i) => {
        switch (p.kind) {
          case 'b':
            return <strong key={i}>{p.value}</strong>;
          case 'i':
            return <em key={i}>{p.value}</em>;
          case 'code':
            return <code key={i}>{p.value}</code>;
          case 'link':
            return p.href!.startsWith('#') ? (
              <a key={i} href={p.href}>{p.value}</a>
            ) : (
              <a key={i} href={p.href} target="_blank" rel="noopener noreferrer">{p.value}</a>
            );
          default:
            return <Fragment key={i}>{p.value}</Fragment>;
        }
      })}
    </>
  );
}
