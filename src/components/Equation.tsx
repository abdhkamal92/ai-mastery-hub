import katex from 'katex';
import { useMemo } from 'react';

export default function Equation({ tex, caption }: { tex: string; caption?: string }) {
  const html = useMemo(() => katex.renderToString(tex, { displayMode: true, throwOnError: false, output: 'htmlAndMathml' }), [tex]);
  return (
    <figure className="my-5 overflow-x-auto rounded-xl bg-slate-100/70 px-4 py-3 dark:bg-slate-800/60">
      {/* KaTeX output is generated locally from author-controlled TeX, never from user input */}
      <div dir="ltr" dangerouslySetInnerHTML={{ __html: html }} />
      {caption && <figcaption className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">{caption}</figcaption>}
    </figure>
  );
}
