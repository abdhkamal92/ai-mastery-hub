(() => {
  const q = new URLSearchParams(location.search);
  const body = document.body;
  const decks = { en: document.getElementById('en'), ar: document.getElementById('ar') };
  const inApp = window.parent !== window;
  const tell = (m) => inApp && window.parent.postMessage({ source: 'hub-slides', id: body.dataset.id, ...m }, '*');
  let lang = q.get('lang') === 'ar' ? 'ar' : 'en';
  let at = Math.max(0, (Number(location.hash.slice(1)) || Number(q.get('n')) || 1) - 1);
  const slides = () => [...decks[lang].children];
  const cnt = document.querySelector('.cnt'), bar = document.querySelector('.prog'), over = document.querySelector('.over');
  const pdf = document.getElementById('pdf');

  function fit() {
    const w = innerWidth, h = innerHeight - 52;
    const narrow = w < 700 || (w < 900 && h > w);
    body.classList.toggle('narrow', narrow);
    const k = Math.min(w / 1280, h / 720);
    for (const s of slides()) s.style.transform = narrow ? '' : `translate(${-640 * k}px, ${(h - 720 * k) / 2}px) scale(${k})`;
  }
  function show(n, keep) {
    const s = slides();
    at = Math.min(Math.max(0, n), s.length - 1);
    s.forEach((x, i) => x.classList.toggle('on', i === at));
    if (!keep) s[at].scrollTop = 0;
    cnt.textContent = `${at + 1} / ${s.length}`;
    bar.style.width = `${(100 * (at + 1)) / s.length}%`;
    over.classList.remove('on');
    history.replaceState(null, '', `#${at + 1}`);
    tell({ type: 'at', n: at + 1, total: s.length, lang });
  }
  function setLang(l) {
    lang = l;
    body.dataset.lang = l;
    document.documentElement.lang = l;
    decks.en.hidden = l !== 'en';
    decks.ar.hidden = l !== 'ar';
    document.getElementById('lang').textContent = l === 'ar' ? 'English' : 'عربي';
    pdf.href = `./${body.dataset.id}-${l}.pdf`;
    over.dir = l === 'ar' ? 'rtl' : 'ltr';
    over.querySelector('ol').replaceChildren(...slides().map((s, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('span');
      n.textContent = i + 1;
      b.append(n, (s.querySelector('h1,h2') || s).textContent);
      b.onclick = () => show(i);
      li.append(b);
      return li;
    }));
    fit();
    show(at);
  }
  const step = (d) => show(at + d);
  document.getElementById('prev').onclick = () => step(-1);
  document.getElementById('next').onclick = () => step(1);
  document.getElementById('lang').onclick = () => setLang(lang === 'ar' ? 'en' : 'ar');
  document.getElementById('list').onclick = () => {
    over.classList.toggle('on');
    over.querySelectorAll('button').forEach((b, i) => b.classList.toggle('cur', i === at));
  };
  const close = document.getElementById('close');
  close.hidden = !inApp;
  close.onclick = () => tell({ type: 'close' });
  const full = document.getElementById('full');
  full.hidden = !document.documentElement.requestFullscreen;
  full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));
  pdf.onclick = (e) => { if (inApp) { e.preventDefault(); tell({ type: 'pdf', lang }); } };
  document.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); show(Number(g.dataset.go) - 1); } });
  addEventListener('keydown', (e) => {
    const f = lang === 'ar' ? -1 : 1;
    if (e.target.closest('summary') && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === 'ArrowRight') step(f);
    else if (e.key === 'ArrowLeft') step(-f);
    else if (e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); step(1); }
    else if (e.key === 'PageUp') step(-1);
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(1e9);
    else if (e.key === 'Escape') over.classList.contains('on') ? over.classList.remove('on') : tell({ type: 'close' });
  });
  let sx = 0, sy = 0;
  addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', (e) => {
    if (e.target.closest('.heatw,.fx,.over,.nav')) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 1.8 * Math.abs(dy)) step((dx < 0) === (lang === 'en') ? 1 : -1);
  }, { passive: true });
  addEventListener('resize', fit);
  setLang(lang);
})();
