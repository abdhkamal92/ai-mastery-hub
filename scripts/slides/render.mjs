// Turns one deck source (src/content/slides/<id>.deck) into the HTML of its slides, in English and Arabic.
// The source format is described in scripts/slides/README.md.

const esc = (s) => s.replace(/&(?!\w+;)/g, '&amp;').replace(/<(?!\/?(sub|sup|i|b|u)>)/g, '&lt;');

/** Keep Latin words, numbers and units in one left-to-right piece inside Arabic text. */
const W = 'A-Za-z0-9µΩαβθλσΔΣ√∞';
const TOKEN = `[$~≈≤≥±−<>.]?[${W}][${W}_@#&/+*=%$°^-]*(?:[.,:'’·][${W}][${W}_@#&/+*=%$°^-]*)*`;
const RUN = new RegExp(`${TOKEN}(?:(?: [+×÷=→&/−–≈<>-] |, | )${TOKEN})*`, 'g');
const ltr = (m) => `<bdi dir="ltr"${m.length < 24 && !m.includes(' ') ? ' class="nb"' : ''}>${m}</bdi>`;
const balanced = (m) => { let n = 0; for (const c of m) { if (c === '(') n++; if (c === ')' && --n < 0) return false; } return n === 0; };
/** A calculation between Arabic words moves as one piece, brackets included. */
const ltrRuns = (s) =>
  s.replace(/[^\u0600-\u06FF]+/g, (run) => {
    const [, a, core, z] = run.match(/^([\s.,:;!?"]*)([\s\S]*?)([\s.,:;!?"]*)$/);
    return /[=×÷√]/.test(core) && /[A-Za-z0-9]/.test(core) && balanced(core) ? a + ltr(core) + z : run.replace(RUN, ltr);
  });

const ARABIC = /[\u0600-\u06FF]/;
// A quotation in English inside an Arabic sentence stays one left-to-right piece, punctuation included.
const QUOTE = /("[^"\u0600-\u06FF]*[A-Za-z][^"\u0600-\u06FF]*")/;

export function inline(text, ar) {
  if (ar && /[A-Za-z0-9]/.test(text) && !ARABIC.test(text)) return `<bdi dir="ltr">${inline(text, false)}</bdi>`;
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/);
  return parts
    .map((p) => {
      if (/^`.+`$/.test(p)) return `<code dir="ltr">${esc(p.slice(1, -1))}</code>`;
      if (/^\*\*.+\*\*$/.test(p)) return `<b>${rich(p.slice(2, -2), ar)}</b>`;
      return rich(p, ar);
    })
    .join('');
}
const rich = (s, ar) =>
  esc(s)
    .split(/([\w.]+<su[bp]>[^<]*<\/su[bp]>|<[^>]+>|&\w+;)/)
    .map((t) => (ar && /^[\w.]+<su[bp]>/.test(t) ? ltr(t) : ar && !/^[<&]/.test(t) ? t.split(QUOTE).map((q, k) => (k % 2 ? `<bdi dir="ltr">${q}</bdi>` : ltrRuns(q))).join('') : t))
    .join('');

const math = (s) => esc(s).replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '<span class="frac"><span>$1</span><span>$2</span></span>');

/** "en | en2 || ar | ar2" becomes [[en, en2], [ar, ar2]]; without "||" both languages share the text. */
const pair = (s) => {
  const [e, a, more] = s.split(' || ');
  if (more !== undefined) throw new Error(`more than one || in: ${s}`);
  const f = (x) => x.split(' | ').map((y) => y.trim());
  return [f(e), f(a ?? e)];
};

export function parse(src) {
  const slides = [];
  const sources = [];
  let part = null;
  let cur = null;
  let code = null;
  for (const raw of src.split('\n')) {
    if (code) {
      if (raw.trim() === '>>>') { cur.code = code.join('\n'); code = null; } else code.push(raw);
      continue;
    }
    const l = raw.trim();
    if (!l || l.startsWith('//')) continue;
    if (l.startsWith('@src ')) { const m = l.match(/^@src (.*) (https:\S+)$/); sources.push({ label: m[1], url: m[2] }); continue; }
    if (l.startsWith('# ')) { part = pair(l.slice(2)).map((x) => x[0]); continue; }
    if (l.startsWith('== ')) {
      const [type, ...rest] = l.slice(3).split(' : ');
      cur = { type: type.trim(), title: pair(rest.join(' : ')).map((x) => x[0]), part, lead: [], items: [], notes: [], opt: {} };
      slides.push(cur);
      continue;
    }
    if (!cur) throw new Error(`text before the first slide: ${l}`);
    if (l === '<<<') { code = []; continue; }
    let m;
    if (l.startsWith('> ')) cur.lead.push(pair(l.slice(2)).map((x) => x.join(' | ')));
    else if ((m = l.match(/^!(tip|warn|fact|like) (.*)$/))) cur.notes.push({ kind: m[1], text: pair(m[2]).map((x) => x.join(' | ')) });
    else if ((m = l.match(/^([-*?]|\*\+|\*-) (.*)$/))) {
      const v = pair(m[2]);
      if (v[0].length !== v[1].length && cur.type !== 'line') throw new Error(`the two languages have different fields: ${l}`);
      cur.items.push({ mark: m[1], v });
    }
    else if ((m = l.match(/^(\w+): (.*)$/))) (cur.opt[m[1]] ??= []).push(m[1] === 'f' || m[1] === 'c' ? [m[2], m[2]] : pair(m[2]));
    else throw new Error(`cannot read line: ${l}`);
  }
  return { slides, sources };
}

const L = {
  tip: ['Tip', 'نصيحة'], warn: ['Careful', 'خلّي بالك'], fact: ['Good to know', 'معلومة تهمك'], like: ['Think of it as', 'تخيّلها كده'],
  yes: ['Yes', 'أيوه'], no: ['No', 'لأ'], show: ['Show the answer', 'ورّيني الإجابة'], ans: ['Answer', 'الإجابة'],
  myth: ['People say', 'الناس بتقول'], real: ['In fact', 'الحقيقة'], else: ['Otherwise', 'غير كده'],
};
const I = {
  tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  warn: '<path d="M12 4 2.8 20h18.4L12 4zM12 10v4.5M12 17.4v.2"/>',
  fact: '<path d="M4 12.5 9.5 18 20 6.5"/>',
  like: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  no: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const icon = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

const num = (s) => Number(String(s).replace(/,/g, ''));

const R = {
  text: () => '',
  cards(s, t) {
    const n = s.items.length;
    const cols = n <= 4 && n !== 4 ? n : n === 4 ? 2 : 3;
    return `<div class="cards c${cols}">${s.items.map((i, k) => `<div class="card t${k % 6}"><h3>${t(i.v, 0)}</h3>${i.v[0][1] ? `<p>${t(i.v, 1)}</p>` : ''}${i.v[0][2] ? `<p class="eg">${t(i.v, 2)}</p>` : ''}</div>`).join('')}</div>`;
  },
  flow(s, t) {
    return `<ol class="flow n${s.items.length}">${s.items.map((i, k) => `<li class="t${k % 6}"><span class="n">${k + 1}</span><h3>${t(i.v, 0)}</h3>${i.v[0][1] ? `<p>${t(i.v, 1)}</p>` : ''}${i.v[0][2] ? `<p class="eg">${t(i.v, 2)}</p>` : ''}</li>`).join(`<li class="arr" aria-hidden="true">${icon('arrow')}</li>`)}</ol>`;
  },
  cycle(s, t, li) {
    const n = s.items.length;
    const pos = s.items.map((_, k) => { const a = -Math.PI / 2 + (2 * Math.PI * k) / n; return [50 + 36 * Math.cos(a), 50 + 37 * Math.sin(a)]; });
    const heads = pos.map((_, k) => { const a = -Math.PI / 2 + (2 * Math.PI * (k + 0.5)) / n; const x = 580 + 418 * Math.cos(a), y = 210 + 155 * Math.sin(a); const d = (Math.atan2(155 * Math.cos(a), -418 * Math.sin(a)) * 180) / Math.PI; return `<path d="M-9 -8 L7 0 L-9 8 Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${d.toFixed(1)})"/>`; }).join('');
    const mid = s.opt.mid ? `<div class="mid">${t(s.opt.mid[0], 0)}</div>` : '';
    return `<div class="cycle" dir="ltr"><svg class="wideonly" viewBox="0 0 1160 420" aria-hidden="true"><ellipse cx="580" cy="210" rx="418" ry="155" fill="none"/>${heads}</svg>${mid}${s.items.map((i, k) => `<div class="card t${k % 6}" dir="${li ? 'rtl' : 'ltr'}" style="left:${pos[k][0].toFixed(1)}%;top:${pos[k][1].toFixed(1)}%"><h3><span class="n">${k + 1}</span>${t(i.v, 0)}</h3>${i.v[0][1] ? `<p>${t(i.v, 1)}</p>` : ''}</div>`).join('')}</div>`;
  },
  layers(s, t) {
    return `<ol class="layers">${s.items.map((i, k) => `<li class="t${k % 6}"><h3>${t(i.v, 0)}</h3><p>${t(i.v, 1)}</p>${i.v[0][2] ? `<p class="eg">${t(i.v, 2)}</p>` : ''}</li>`).join('')}</ol>`;
  },
  cols(s, t) {
    const cols = [];
    for (const i of s.items) (i.mark[0] === '*' ? cols.push({ h: i, items: [] }) : cols[cols.length - 1].items.push(i));
    return `<div class="cols c${cols.length}">${cols.map((c, k) => `<section class="${c.h.mark === '*+' ? 'good' : c.h.mark === '*-' ? 'bad' : `t${k % 6}`}"><h3>${c.h.mark === '*+' ? icon('fact') : c.h.mark === '*-' ? icon('no') : ''}${t(c.h.v, 0)}</h3>${c.h.v[0][1] ? `<p>${t(c.h.v, 1)}</p>` : ''}<ul>${c.items.map((i) => `<li>${t(i.v, 0)}</li>`).join('')}</ul></section>`).join('')}</div>`;
  },
  table(s, t) {
    const [h, ...rows] = s.items;
    const n = h.v[0].length;
    const cell = (i, k) => t([[i.v[0][k] ?? ''], [i.v[1][k] ?? '']], 0);
    return `<table class="${n > 3 ? 'wide' : ''}"><thead><tr>${h.v[0].map((_, k) => `<th scope="col">${cell(h, k)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${h.v[0].map((_, k) => (k ? `<td><span class="lab">${cell(h, k)}</span><span>${cell(r, k)}</span></td>` : `<th scope="row">${cell(r, k)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
  },
  bars(s, t) {
    const max = s.opt.max ? num(s.opt.max[0][0][0]) : Math.max(...s.items.map((i) => num(i.v[0][1])));
    return `<div class="bars">${s.items.map((i) => `<div class="bar ${i.mark === '*' ? 'hot' : ''}"><span class="bl">${t(i.v, 0)}</span><span class="bt"><span class="bf" style="width:${Math.max(0.6, (100 * num(i.v[0][1])) / max).toFixed(2)}%"></span></span><span class="bv">${i.v[0][2] ? t(i.v, 2) : t(i.v, 1)}</span></div>`).join('')}</div>`;
  },
  segs(s, t) {
    const sum = s.items.reduce((a, i) => a + num(i.v[0][1]), 0);
    return `<div class="segs"><div class="sb">${s.items.map((i, k) => `<span class="t${k % 6}" style="flex:${num(i.v[0][1])}"></span>`).join('')}</div><ul>${s.items.map((i, k) => `<li class="t${k % 6}"><b>${t(i.v, 0)}</b> <span class="v" dir="ltr">${i.v[0][3] ?? `${Math.round((100 * num(i.v[0][1])) / sum)}%`}</span>${i.v[0][2] ? `<p>${t(i.v, 2)}</p>` : ''}</li>`).join('')}</ul></div>`;
  },
  line(s, t) {
    const series = s.items.map((i) => ({ i, pts: (i.v[0][1] ?? i.v[1][1]).split(/\s+/).map((p) => p.split(',').map(Number)) }));
    const all = series.flatMap((x) => x.pts);
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = s.opt.min ? num(s.opt.min[0][0][0]) : 0, y1 = s.opt.max ? num(s.opt.max[0][0][0]) : Math.max(...ys) * 1.06;
    const X = (x) => ((x - x0) / (x1 - x0)) * 100, Y = (y) => 100 - ((y - y0) / (y1 - y0)) * 100;
    const tx = (s.opt.xt?.[0][0] ?? []).map((v) => v.split('=')).map(([v, l]) => `<span class="xt" style="left:${X(Number(v)).toFixed(1)}%">${l ?? v}</span>`).join('');
    const ty = (s.opt.yt?.[0][0] ?? []).map((v) => v.split('=')).map(([v, l]) => `<span class="yt" style="top:${Y(Number(v)).toFixed(1)}%">${l ?? v}</span>`).join('');
    const grid = (s.opt.yt?.[0][0] ?? []).map((v) => Y(Number(v.split('=')[0])).toFixed(1)).map((y) => `<path class="g" d="M0 ${y}H100"/>`).join('');
    const curve = (p) => p.map(([x, y], k) => `${k ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(y).toFixed(2)}`).join('');
    return `<figure class="line" dir="ltr"><figcaption class="yl">${t(s.opt.y[0], 0)}</figcaption><div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${grid}${series.map((q, k) => `<path class="s s${k}" d="${curve(q.pts)}"/>`).join('')}</svg>${tx}${ty}</div><div class="xl">${t(s.opt.x[0], 0)}</div>${series.length > 1 ? `<ul class="lg">${series.map((q, k) => `<li class="s${k}">${t(q.i.v, 0)}</li>`).join('')}</ul>` : ''}</figure>`;
  },
  steps(s, t) {
    return `<ol class="steps">${s.items.map((i, k) => `<li class="${k === s.items.length - 1 ? 'last' : ''}"><span class="n">${k + 1}</span><span class="st">${t(i.v, 0)}</span>${i.v[0][1] ? `<span class="sv">${t(i.v, 1)}</span>` : ''}</li>`).join('')}</ol>`;
  },
  formula(s, t) {
    return `<div class="formula"><div class="fx">${s.opt.f.map((f) => `<div dir="ltr">${math(f[0])}</div>`).join('')}</div>${s.items.length ? `<dl>${s.items.map((i) => `<div><dt dir="ltr">${math(i.v[0][0])}</dt><dd>${t(i.v, 1)}</dd></div>`).join('')}</dl>` : ''}</div>`;
  },
  code(s, t) {
    return `<div class="code ${s.items.length ? 'two' : ''}"><pre dir="ltr" style="--fit:${Math.floor((10 * (s.items.length ? 622 : 1105)) / (0.605 * Math.max(...s.code.split('\n').map((l) => l.length)))) / 10}px">${s.code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/[-=]>/g, '<span class="nb">$&</span>')}</pre>${s.items.length ? `<ul>${s.items.map((i) => `<li>${t(i.v, 0)}</li>`).join('')}</ul>` : ''}</div>`;
  },
  quad(s, t) {
    return `<div class="quad"><div class="ql y"><span>${t(s.opt.y[0], 1)}</span><b>${t(s.opt.y[0], 0)}</b><span>${t(s.opt.y[0], 2)}</span></div><div class="qg">${s.items.map((i, k) => `<div class="t${k % 6}"><h3>${t(i.v, 0)}</h3><p>${t(i.v, 1)}</p></div>`).join('')}</div><div class="ql x"><span>${t(s.opt.x[0], 1)}</span><b>${t(s.opt.x[0], 0)}</b><span>${t(s.opt.x[0], 2)}</span></div></div>`;
  },
  decide(s, t, li) {
    return `<ol class="decide">${s.items.map((i, k) => (i.mark === '*' ? `<li class="end"><span class="q">${L.else[li]}</span><span class="to">${icon('arrow')}</span><span class="a">${t(i.v, 0)}</span></li>` : `<li><span class="q"><span class="n">${k + 1}</span><span>${t(i.v, 0)}</span></span><span class="to">${L.yes[li]} ${icon('arrow')}</span><span class="a">${t(i.v, 1)}</span></li>`)).join('')}</ol>`;
  },
  time(s, t) {
    return `<ol class="time n${s.items.length}">${s.items.map((i) => `<li class="${i.mark === '*' ? 'hot' : ''}"><b>${t(i.v, 0)}</b><p>${t(i.v, 1)}</p></li>`).join('')}</ol>`;
  },
  chips(s, t) {
    const row = (x) => `<div class="chips" dir="${/[\u0600-\u06FF]/.test(x[0]) ? 'rtl' : 'ltr'}">${x[0].split('|').map((c, k) => `<span class="t${k % 6}">${esc(c).replace(/^ /, '·')}</span>`).join('')}</div>`;
    const lab = s.items;
    return `<div class="chiprows">${s.opt.c.map((x, k) => `<div>${lab[k] ? `<h3>${t(lab[k].v, 0)}</h3>` : ''}${row(x)}${lab[k]?.v[0][1] ? `<p>${t(lab[k].v, 1)}</p>` : ''}</div>`).join('')}</div>`;
  },
  heat(s, t) {
    const cols = s.opt.cols[0];
    return `<div class="heatw"><table class="heat" dir="ltr"><thead><tr><td></td>${cols[0].map((_, k) => `<th>${t(cols, k)}</th>`).join('')}</tr></thead><tbody>${s.items.map((i) => `<tr><th>${t(i.v, 0)}</th>${i.v[0][1].split(/\s+/).map((v) => (v === '-' ? '<td class="na"></td>' : `<td style="--h:${v}" class="${Number(v) > 0.45 ? 'dk' : ''}">${v}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  },
  scatter(s, t) {
    return `<div class="scatter" dir="ltr">${s.items.map((i) => `<span class="g${i.v[0][3] ?? 0} ${i.mark === '*' ? 'star' : ''}" style="left:${i.v[0][1]}%;bottom:${i.v[0][2]}%"><i></i><bdi>${t(i.v, 0)}</bdi></span>`).join('')}${s.opt.x ? `<em class="x">${t(s.opt.x[0], 0)}</em>` : ''}${s.opt.y ? `<em class="y">${t(s.opt.y[0], 0)}</em>` : ''}</div>`;
  },
  graph(s, t, li) {
    // n: id x y tone | label | sub     e: from to | label
    const N = {};
    for (const n of s.opt.n) { const [id, x, y, tone = '0'] = n[0][0].split(/\s+/); N[id] = { x: +x, y: +y, tone, v: [n[0].slice(1), n[1][0] === n[0][0] ? n[1].slice(1) : n[1]] }; if (N[id].v[0].length !== N[id].v[1].length) throw new Error(`node ${id}: the two languages have different fields`); }
    // On a phone the drawing is turned: x runs down the page. Rows with more than two boxes are staggered to fit.
    const rows = [];
    for (const q of Object.values(N).sort((a, b) => a.x - b.x || a.y - b.y)) { const g = rows.find((z) => Math.abs(z[0].x - q.x) < 6); if (g) g.push(q); else rows.push([q]); }
    const dense = rows.some((g) => g.length > 2);
    for (const g of rows) { g.sort((a, b) => a.y - b.y); g.forEach((q, k) => { q.nx = Math.min(95, Math.max(5, q.x + (g.length > 3 ? (k % 2 ? 9 : -7) : 0))); q.ny = Math.min(dense ? 83 : 79, Math.max(dense ? 17 : 21, q.y)); }); }
    const H = Number(s.opt.h?.[0][0][0] ?? 400);
    const NH = Number(s.opt.nh?.[0][0][0] ?? 520);
    const draw = (W, h, sw, cls) => {
      let lines = '', labs = '';
      for (const e of s.opt.e ?? []) {
        const [a, b, both] = e[0][0].split(/\s+/);
        if (!N[a] || !N[b]) throw new Error(`edge ${a} ${b}: no such node`);
        const p = (n) => (sw ? [n.ny * W / 100, n.nx * h / 100] : [n.x * W / 100, n.y * h / 100]);
        const [x1, y1] = p(N[a]), [x2, y2] = p(N[b]);
        const d = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
        const f = 0.54, mx = x1 + (x2 - x1) * f, my = y1 + (y2 - y1) * f;
        lines += `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)}L${x2.toFixed(0)} ${y2.toFixed(0)}"/><path class="hd" d="M-8 -7 L7 0 L-8 7 Z" transform="translate(${mx.toFixed(0)} ${my.toFixed(0)}) rotate(${d.toFixed(0)})"/>`;
        if (both) lines += `<path class="hd" d="M-8 -7 L7 0 L-8 7 Z" transform="translate(${(x1 + (x2 - x1) * 0.44).toFixed(0)} ${(y1 + (y2 - y1) * 0.44).toFixed(0)}) rotate(${(d + 180).toFixed(0)})"/>`;
        if (e[0][1]) { const steep = Math.abs(Math.sin((d * Math.PI) / 180)) > 0.5; labs += `<span class="el ${cls}" style="left:${((100 * mx) / W).toFixed(1)}%;top:${((100 * my) / h).toFixed(1)}%;transform:translate(${steep ? '10px,-50%' : '-50%,-130%'})">${t([e[0], e[1][0] === e[0][0] ? e[1] : [0, ...e[1]]], 1)}</span>`; }
      }
      return [`<svg class="${cls}" viewBox="0 0 ${W} ${h}" aria-hidden="true">${lines}</svg>`, labs];
    };
    const w = draw(1160, H, false, 'wideonly'), n = draw(360, NH, true, 'narrowonly');
    return `<div class="graph${dense ? ' dense' : ''}" dir="ltr" style="--gh:${H}px;--nr:${360 / NH}">${w[0]}${n[0]}${Object.values(N).map((q) => `<div class="node k${q.tone}" dir="${li ? 'rtl' : 'ltr'}" style="--x:${q.x}%;--y:${q.y}%;--nx:${q.nx}%;--ny:${q.ny}%"><b>${t(q.v, 0)}</b>${q.v[0][1] ? `<small>${t(q.v, 1)}</small>` : ''}</div>`).join('')}${w[1]}${n[1]}</div>`;
  },
  myth(s, t, li) {
    return `<div class="myth"><div class="mh"><span>${L.myth[li]}</span><span>${L.real[li]}</span></div>${s.items.map((i) => `<div class="mr"><p class="w">${icon('no')}<span>${t(i.v, 0)}</span></p><p class="r">${icon('fact')}<span>${t(i.v, 1)}</span></p></div>`).join('')}</div>`;
  },
  check(s, t, li) {
    return `<ol class="check">${s.items.map((i, k) => `<li><p class="cq"><span class="n">${k + 1}</span><span>${t(i.v, 0)}</span></p><details><summary>${L.show[li]}</summary></details><p class="ca">${t(i.v, 1)}</p></li>`).join('')}</ol>`;
  },
  recap(s, t) {
    return `<ol class="recap n${s.items.length}">${s.items.map((i, k) => `<li><span class="n">${k + 1}</span><p>${t(i.v, 0)}</p></li>`).join('')}</ol>`;
  },
};
export const TYPES = Object.keys(R);

export function renderSlide(s, li, ctx) {
  const ar = li === 1;
  const t = (v, k) => inline(v[li][k] ?? v[0][k] ?? '', ar);
  const main = R[s.type];
  if (!main) throw new Error(`unknown slide type "${s.type}" in ${ctx.id}: ${s.title[0]}`);
  const like = s.notes.find((n) => n.kind === 'like');
  const foot = s.notes.filter((n) => n.kind !== 'like');
  const note = (n) => `<aside class="note ${n.kind}">${icon(n.kind)}<p><b>${L[n.kind][li]}${n.kind === 'like' ? '' : '.'}</b> ${inline(n.text[li], ar)}</p></aside>`;
  const lead = s.lead.length ? `<div class="lead">${s.lead.map((p) => `<p>${inline(p[li], ar)}</p>`).join('')}</div>` : '';
  const body = main(s, t, li);
  return `<div class="top"><span>${s.part ? inline(s.part[li], ar) : ''}</span><span class="pg" dir="ltr">${ctx.n} / ${ctx.total}</span></div>
<h2>${inline(s.title[li], ar)}</h2>
<div class="body" style="--k:${ctx.k}">${like || (s.type === 'text' && lead) ? `<div class="intro">${lead}${like ? note(like) : ''}</div>` : lead}${body ? `<div class="main">${body}</div>` : ''}${foot.map(note).join('')}</div>`;
}
