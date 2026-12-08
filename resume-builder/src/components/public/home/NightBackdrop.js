import React, { useEffect, useRef } from 'react';
import useReducedMotion from './useReducedMotion';

// The background of a night section: a fine engineering grid (CSS, .night-grid)
// with a water wave of light rolling horizontally across its intersections.
// The crest is a gently curved line with smaller ripples trailing behind it;
// dots at the crest are the largest and brightest, and they shrink and fade
// the further they are from it.
//
// Drawn on a canvas (about 700 dots on a desktop hero, cheap to draw), only
// while the section is on screen and the tab is visible. Not drawn at all for
// people who prefer reduced motion: the plain grid stays.

const CELL = 44;          // must match .night-grid background-size
const PERIOD_MS = 9000;   // one crest crossing the section
const BASE = [138, 164, 240];
const PEAK = [236, 240, 247];

// How lit a dot is, from its signed distance to the crest (d > 0: the crest has passed it).
function intensity(d) {
  if (d < 0) return Math.exp(d / 34); // sharp leading edge
  return Math.exp(-d / 240) * (0.55 + 0.45 * Math.cos(d / 36)); // trailing ripples
}

export default function NightBackdrop() {
  const reduced = useReducedMotion();
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (reduced) return undefined;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d');
    if (!wrap || !ctx) return undefined;

    let w = 0;
    let h = 0;
    let raf = 0;
    let onScreen = true;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now) => {
      raf = 0;
      const t = now - start;
      const travel = w + 700; // start off the left edge, leave off the right
      const head = -350 + travel * ((t % PERIOD_MS) / PERIOD_MS);
      ctx.clearRect(0, 0, w, h);
      for (let y = 0; y <= h + 1; y += CELL) {
        // The crest bends like a water wave and sways slowly.
        const crest = head + 46 * Math.sin(y / 130 + t / 1400) + 18 * Math.sin(y / 47 - t / 900);
        for (let x = 0; x <= w + 1; x += CELL) {
          const i = intensity(crest - x);
          const r = 0.7 + 2.4 * i;
          const a = 0.1 + 0.85 * i;
          const c = BASE.map((b, k) => Math.round(b + (PEAK[k] - b) * i));
          if (i > 0.35) {
            ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(0.16 * i).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, r * 2.6, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, r, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (onScreen && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const play = () => { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(draw); };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { resize(); play(); }) : null;
    ro?.observe(wrap);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; play(); })
      : null;
    io?.observe(wrap);
    document.addEventListener('visibilitychange', play);
    resize();
    play();

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', play);
    };
  }, [reduced]);

  return (
    <div ref={wrapRef} aria-hidden="true" className="night-grid pointer-events-none absolute inset-0">
      {!reduced && <canvas ref={canvasRef} className="absolute left-0 top-0" />}
    </div>
  );
}
