import { useEffect, useRef } from 'react';

/**
 * Lightweight animated neural network (2D canvas, no three.js) for the hero.
 * Pauses when off-screen or the tab is hidden, caps DPR and node count, and
 * draws a single still frame when the user prefers reduced motion.
 */
export default function NeuralField({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0, h = 0, raf = 0, visible = true, last = 0;
    type N = { x: number; y: number; vx: number; vy: number; r: number; p: number };
    let nodes: N[] = [];
    const pointer = { x: -1e4, y: -1e4 };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(18, Math.min(64, Math.round((w * h) / 9000)));
      nodes = Array.from({ length: count }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: 1.2 + Math.random() * 1.8, p: Math.random() * Math.PI * 2 }));
    };

    const draw = (t: number) => {
      // The drift is slow: 30 frames a second look the same and cost half the work.
      if (!reduce && t - last < 30) {
        if (visible && !document.hidden) raf = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(48, t - last || 16) / 16;
      last = t;
      ctx.clearRect(0, 0, w, h);
      const link = Math.min(140, Math.max(90, w / 7));
      for (const n of nodes) {
        if (!reduce) {
          n.x += n.vx * dt; n.y += n.vy * dt; n.p += 0.03 * dt;
          const dx = pointer.x - n.x, dy = pointer.y - n.y, d2 = dx * dx + dy * dy;
          if (d2 < 22000) { n.x += dx * 0.004; n.y += dy * 0.004; }
          if (n.x < -10) n.x = w + 10; else if (n.x > w + 10) n.x = -10;
          if (n.y < -10) n.y = h + 10; else if (n.y > h + 10) n.y = -10;
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
          if (d < link) {
            const o = (1 - d / link) * 0.55;
            ctx.strokeStyle = `rgba(147, 197, 253, ${o})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const n of nodes) {
        const glow = 0.6 + 0.4 * Math.sin(n.p);
        ctx.fillStyle = `rgba(224, 242, 254, ${0.55 + 0.45 * glow})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + glow * 0.8, 0, Math.PI * 2); ctx.fill();
      }
      // travelling "signal" pulses along a few links
      if (!reduce) {
        const k = Math.floor(t / 900) % Math.max(1, nodes.length - 1);
        const a = nodes[k], b = nodes[(k * 7 + 3) % nodes.length];
        const f = (t % 900) / 900;
        if (Math.hypot(a.x - b.x, a.y - b.y) < link * 1.6) {
          ctx.fillStyle = 'rgba(125, 211, 252, 0.95)';
          ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const start = () => { cancelAnimationFrame(raf); if (!reduce) raf = requestAnimationFrame(draw); else draw(0); };
    resize(); start();
    const ro = new ResizeObserver(() => { resize(); if (reduce) draw(0); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(canvas);
    const onVis = () => { if (!document.hidden && visible) start(); };
    document.addEventListener('visibilitychange', onVis);
    const onMove = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };
    const onLeave = () => { pointer.x = -1e4; pointer.y = -1e4; };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);
  return <canvas ref={ref} className={className} aria-hidden />;
}
