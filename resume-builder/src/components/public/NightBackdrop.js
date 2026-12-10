import React, { useEffect, useRef } from 'react';
import useReducedMotion from './home/useReducedMotion';

// The background of a night section: a fine engineering grid (CSS, .night-grid)
// with glowing trails. Small lights travel along the grid lines and turn at
// intersections, like signals on a circuit board; each crossing they pass
// glows briefly and fades. Mostly white, with a few in highlighter yellow.
//
// Drawn on a canvas, only while the section is on screen and the tab is
// visible. Not drawn at all for people who prefer reduced motion: the plain
// grid stays.

const CELL = 44; // must match .night-grid background-size
const BLUE = [138, 164, 240];
const WHITE = [236, 240, 247];
const YELLOW = [255, 212, 59];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const TAIL = 30; // frames of trail behind each light
const HEAT_FADE_MS = 900; // how long a passed crossing keeps glowing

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
    let cols = 0;
    let rows = 0;
    let raf = 0;
    let onScreen = true;
    let last = performance.now();
    let heat = new Float32Array(0); // glow left on each crossing a light passes
    let lights = [];

    // A new light starts near the middle of the grid, where it is not faded out.
    const spawn = () => {
      const d = DIRS[Math.floor(Math.random() * 4)];
      return {
        c: Math.floor(cols * (0.2 + 0.7 * Math.random())),
        r: Math.floor(rows * (0.1 + 0.6 * Math.random())),
        dx: d[0],
        dy: d[1],
        p: 0, // progress to the next crossing, 0..1
        speed: 70 + 50 * Math.random(), // px per second
        tail: [],
        gold: Math.random() < 0.25
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      cols = Math.floor(w / CELL) + 1;
      rows = Math.floor(h / CELL) + 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      heat = new Float32Array(cols * rows);
      lights = Array.from({ length: Math.max(4, Math.round((cols * rows) / 50)) }, spawn);
    };

    // A dot on a crossing: about 1px at rest, up to about 3px with a soft halo when lit.
    const dot = (x, y, i, color) => {
      const c = BLUE.map((v, k) => Math.round(v + (color[k] - v) * Math.min(1, i)));
      if (i > 0.25) {
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(0.18 * i).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, 1.2 + 3.2 * i, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(0.09 + 0.85 * i).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, 0.5 + 0.9 * i, 0, Math.PI * 2); ctx.fill();
    };

    const move = (dt) => {
      for (let i = 0; i < lights.length; i += 1) {
        const k = lights[i];
        k.p += (k.speed * dt) / 1000 / CELL;
        let gone = false;
        while (k.p >= 1) {
          k.p -= 1;
          k.c += k.dx;
          k.r += k.dy;
          if (k.c < 0 || k.r < 0 || k.c >= cols || k.r >= rows) { lights[i] = spawn(); gone = true; break; }
          heat[k.r * cols + k.c] = 1;
          // Mostly straight on; sometimes turn left or right, never back.
          const roll = Math.random();
          if (roll < 0.25) { const s = k.dx; k.dx = -k.dy; k.dy = s; } else if (roll < 0.5) { const s = k.dx; k.dx = k.dy; k.dy = -s; }
        }
        if (!gone) {
          k.tail.unshift([(k.c + k.dx * k.p) * CELL + 0.5, (k.r + k.dy * k.p) * CELL + 0.5]);
          if (k.tail.length > TAIL) k.tail.pop();
        }
      }
      const fade = Math.exp(-dt / HEAT_FADE_MS);
      for (let i = 0; i < heat.length; i += 1) heat[i] *= fade;
    };

    const draw = (now) => {
      raf = 0;
      const dt = Math.min(64, now - last);
      last = now;
      move(dt);
      ctx.clearRect(0, 0, w, h);

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) dot(c * CELL + 0.5, r * CELL + 0.5, heat[r * cols + c], WHITE);
      }

      ctx.lineWidth = 1.5;
      lights.forEach((k) => {
        const col = k.gold ? YELLOW : WHITE;
        for (let j = 1; j < k.tail.length; j += 1) {
          const a = (1 - j / k.tail.length) * 0.95;
          ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(k.tail[j - 1][0], k.tail[j - 1][1]); ctx.lineTo(k.tail[j][0], k.tail[j][1]); ctx.stroke();
        }
        if (k.tail[0]) dot(k.tail[0][0], k.tail[0][1], 0.9, col);
      });

      if (onScreen && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const play = () => {
      if (raf || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(draw);
    };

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
