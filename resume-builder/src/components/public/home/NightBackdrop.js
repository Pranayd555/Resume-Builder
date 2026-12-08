import React, { useEffect, useRef } from 'react';
import useReducedMotion from './useReducedMotion';

// The background of a night section: a fine engineering grid (CSS, .night-grid)
// whose intersections act like the bars of a music equalizer. Each column of
// dots is a bar mirrored around a centre line; bar heights rise and fall like
// music, with a wave flowing across the columns. Dots shrink and fade the
// further they are from the centre line, so each bar tapers to its tip.
//
// Drawn on a canvas (about 700 dots on a desktop hero, cheap to draw), only
// while the section is on screen and the tab is visible. Not drawn at all for
// people who prefer reduced motion: the plain grid stays.

const CELL = 44;          // must match .night-grid background-size
const MAX_ROWS = 6;       // tallest bar, in dots above (and below) the centre line
const BASE = [138, 164, 240];
const PEAK = [236, 240, 247];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Bar height (0..1) of column u (0..1 across the section) at time t (ms):
// a wave flowing left to right, a faster shimmer, a slow swell like a change
// of tune, and a little per-column bounce so neighbouring bars differ.
function level(u, col, t) {
  const flow = 0.5 + 0.5 * Math.sin(u * 7 - t / 650);
  const shimmer = 0.5 + 0.5 * Math.sin(u * 19 + t / 410);
  const swell = 0.65 + 0.35 * Math.sin(t / 1700 + u * 2.4);
  const bounce = 0.5 + 0.5 * Math.sin(t / 230 + ((col * 2654435761) % 1000) / 159);
  return clamp01((0.55 * flow + 0.25 * shimmer + 0.2 * bounce) * swell);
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

    const dot = (x, y, r, alpha, mix, halo) => {
      const c = BASE.map((v, k) => Math.round(v + (PEAK[k] - v) * mix));
      if (halo > 0.05) {
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(0.14 * halo).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };

    const draw = (now) => {
      raf = 0;
      const t = now - start;
      const rows = Math.floor(h / CELL);
      const mid = Math.round(rows / 2);
      const maxRows = Math.max(1, Math.min(MAX_ROWS, mid - 1));
      ctx.clearRect(0, 0, w, h);
      for (let x = 0, col = 0; x <= w + 1; x += CELL, col += 1) {
        const bar = level(x / Math.max(w, 1), col, t) * (maxRows + 1);
        for (let row = 0; row <= rows; row += 1) {
          const k = Math.abs(row - mid); // distance from the centre line, in dots
          const lit = k > maxRows ? 0 : clamp01(bar - k);
          const near = 1 - (k / (maxRows + 1)) * 0.75; // further dots are smaller
          const r = 0.6 + 2.5 * lit * near;
          const alpha = 0.08 + 0.88 * lit * (0.35 + 0.65 * near);
          dot(x + 0.5, row * CELL + 0.5, r, alpha, lit * near, lit * near);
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
