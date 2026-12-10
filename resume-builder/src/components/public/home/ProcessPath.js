import React, { useEffect, useRef, useState } from 'react';
import { CheckIcon, PlusIcon, ArrowDownTrayIcon, DocumentTextIcon } from '@heroicons/react/20/solid';
import useReducedMotion from './useReducedMotion';

// "How it works": four steps on a ladder, with a climber that goes down it as you scroll.
// Each step shows a small, real-looking piece of the product.

function Frame({ children }) {
  return (
    <div aria-hidden="true" className="paper-grid relative flex h-44 items-center justify-center overflow-hidden border-b border-line bg-raised/60 px-5">
      {children}
    </div>
  );
}

function ImportUI() {
  const rows = [['Name', 'Asha Verma'], ['Education', '2 entries'], ['Experience', '1 role'], ['Skills', '6 found']];
  return (
    <Frame>
      <div className="flex w-full max-w-[300px] items-center gap-3">
        <div className="flex w-[92px] shrink-0 flex-col items-center rounded-control border border-line bg-surface px-2 py-3 shadow-card">
          <DocumentTextIcon className="h-6 w-6 text-ink-3" />
          <span className="mt-1.5 truncate font-mono text-[10px] text-ink-2">old-resume.pdf</span>
        </div>
        <span className="h-px flex-1 bg-line-strong" />
        <ul className="w-[150px] shrink-0 space-y-1 rounded-control border border-line bg-surface p-2.5 shadow-card">
          {rows.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between gap-2 text-[10px]">
              <span className="flex items-center gap-1 text-ink-3"><CheckIcon className="h-3 w-3 text-success" />{k}</span>
              <span className="truncate font-medium text-ink">{v}</span>
            </li>
          ))}
        </ul>
      </div>
      <span className="absolute right-3 top-3 rounded-full border border-line bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-2">1 token</span>
    </Frame>
  );
}

function Page({ variant, selected }) {
  return (
    <div className={`relative h-28 w-[76px] rounded-[4px] bg-white p-2 shadow-card ring-1 ${selected ? 'ring-2 ring-night dark:ring-highlight' : 'ring-black/10'}`}>
      {variant === 'side' ? (
        <div className="flex h-full gap-1.5">
          <div className="w-1/3 rounded-[2px] bg-neutral-200" />
          <div className="flex-1 space-y-1"><i className="block h-1.5 w-full rounded bg-neutral-700" /><i className="block h-1 w-4/5 rounded bg-neutral-200" /><i className="block h-1 w-full rounded bg-neutral-200" /><i className="block h-1 w-3/5 rounded bg-neutral-200" /></div>
        </div>
      ) : (
        <div className="space-y-1">
          <i className={`block h-1.5 rounded bg-neutral-800 ${variant === 'center' ? 'mx-auto w-1/2' : 'w-3/5'}`} />
          <i className={`block h-1 rounded bg-neutral-300 ${variant === 'center' ? 'mx-auto w-2/3' : 'w-4/5'}`} />
          <i className="!mt-2 block h-px w-full bg-neutral-300" />
          <i className="block h-1 w-full rounded bg-neutral-200" /><i className="block h-1 w-5/6 rounded bg-neutral-200" />
          <i className="block h-1 w-full rounded bg-neutral-200" /><i className="!mt-2 block h-px w-full bg-neutral-300" />
          <i className="block h-1 w-4/6 rounded bg-neutral-200" /><i className="block h-1 w-full rounded bg-neutral-200" />
        </div>
      )}
      {selected && (
        <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-night text-night-ink dark:bg-highlight dark:text-night">
          <CheckIcon className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  );
}

function TemplatesUI() {
  return (
    <Frame>
      <div className="flex items-end gap-3">
        <Page variant="left" />
        <Page variant="center" selected />
        <Page variant="side" />
      </div>
    </Frame>
  );
}

function AtsUI() {
  const chips = [['Python', true], ['SQL', false], ['Tableau', true], ['Excel', true]];
  return (
    <Frame>
      <div className="w-full max-w-[270px] rounded-control border border-line bg-surface p-3 shadow-card">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">ATS match</span>
          <span className="text-lg font-semibold tabular-nums text-ink">86<span className="text-xs font-normal text-ink-3"> / 100</span></span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full w-[86%] rounded-full bg-night dark:bg-highlight" /></div>
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {chips.map(([k, ok]) => (
            <li key={k} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${ok ? 'border-transparent bg-highlight text-night' : 'border-mark/50 text-mark'}`}>
              {ok ? <CheckIcon className="h-3 w-3" /> : <PlusIcon className="h-3 w-3" />}{k}
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

function DownloadUI() {
  return (
    <Frame>
      <div className="flex w-full max-w-[280px] items-center gap-3 rounded-control border border-line bg-surface p-3 shadow-card">
        <span className="flex h-10 w-8 shrink-0 items-end justify-center rounded-[3px] bg-mark pb-1 font-mono text-[8px] font-medium text-white">PDF</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[11px] text-ink">asha-verma-resume.pdf</p>
          <p className="text-[10px] text-ink-3">1 page · A4 · no watermark</p>
        </div>
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-control bg-night text-night-ink dark:bg-highlight dark:text-night">
          <ArrowDownTrayIcon className="h-4 w-4" />
        </span>
      </div>
    </Frame>
  );
}

const STEPS = [
  { title: 'Start from what you have', body: 'Upload your old resume as a PDF or Word file and AI fills in the form, or start from a blank, guided form for free.', UI: ImportUI },
  { title: 'Pick a template', body: 'Every template uses real text, standard fonts and plain headings that applicant tracking systems can read. Switch any time.', UI: TemplatesUI },
  { title: 'Check it against the job', body: 'Paste the job post to see your score, the keywords you are missing and what to fix before you apply.', UI: AtsUI },
  { title: 'Download and apply', body: 'A clean PDF with no watermark, free. Come back, edit and download again whenever you need to.', UI: DownloadUI }
];

const NIGHT = '#0b1220';

// The climber: a resume page that climbs down the ladder as you scroll and is
// built up step by step: text lines, a heading, a highlighted keyword and,
// at the end, a finished badge. Limbs have two poses (data-limb a/b) that
// index.css swaps every half rung.
function Climber({ stage }) {
  const part = (k) => ({ className: 'climber-part', style: { opacity: stage >= k ? 1 : 0 } });
  return (
    <svg viewBox="0 0 40 52" className="block h-auto w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g data-limb="a" stroke="currentColor" strokeWidth="2">
        <path d="M11 16 7 11.5 6 5" /><path d="M29 16 33 16 34 12.5" />
        <path d="M16 34 12 41 13 47" /><path d="M24 34 29 37 28 42" />
        <path d="M11 47h4M26 42h4" />
      </g>
      <g data-limb="b" stroke="currentColor" strokeWidth="2">
        <path d="M29 16 33 11.5 34 5" /><path d="M11 16 7 16 6 12.5" />
        <path d="M24 34 28 41 27 47" /><path d="M16 34 11 37 12 42" />
        <path d="M25 47h4M10 42h4" />
      </g>
      {/* The page */}
      <path d="M11.5 6H25l5 5v23a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 10 34V7.5A1.5 1.5 0 0 1 11.5 6Z" fill="#fff" stroke="currentColor" strokeWidth="1.5" />
      <path d="M25 6v5h5" stroke="currentColor" strokeWidth="1.2" />
      <g className="climber-eyes" fill={NIGHT}><circle cx="16.5" cy="14" r="1.5" /><circle cx="23.5" cy="14" r="1.5" /></g>
      <path d="M18 17.8q2 1.6 4 0" stroke={NIGHT} strokeWidth="1.1" />
      {/* Built up as it passes each step */}
      <rect x="12.6" y="24.9" width="9.5" height="3.2" rx="0.6" fill="#ffd43b" {...part(3)} />
      <rect x="13" y="21.6" width="9" height="1.9" rx="0.9" fill={NIGHT} {...part(2)} />
      <g fill="#aab2c0" {...part(1)}>
        <rect x="13" y="25.8" width="14" height="1.3" rx="0.65" />
        <rect x="13" y="29" width="11" height="1.3" rx="0.65" />
      </g>
      <g {...part(4)}>
        <circle cx="30" cy="32" r="5" fill="#ffd43b" stroke={NIGHT} strokeWidth="1.2" />
        <path d="m27.8 32 1.5 1.5 3-3" stroke={NIGHT} strokeWidth="1.4" />
      </g>
    </svg>
  );
}

export default function ProcessPath() {
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const fillRef = useRef(null);
  const climberRef = useRef(null);
  const nodeRefs = useRef([]);
  const [reached, setReached] = useState(0);

  // Scroll drives the climber directly through the DOM (no re-render per
  // frame); React state only changes when a new step is reached.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    let last = -1;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const c = climberRef.current;
      // The climber's feet are 30% of its height below y: stop so it stands on the base.
      const end = r.height - (c ? c.offsetHeight * 0.3 : 0) - 3;
      const y = reduced ? end : Math.max(0, Math.min(end, window.innerHeight * 0.55 - r.top));
      if (fillRef.current) fillRef.current.style.height = `${y >= end ? r.height : y}px`;
      if (c) {
        c.style.transform = `translate(-50%, calc(${y}px - 62%))`;
        c.dataset.pose = Math.floor(y / 12) % 2 ? 'b' : 'a';
      }
      const count = nodeRefs.current.filter((n) => n && n.getBoundingClientRect().top + 16 - r.top <= y + 1).length;
      if (count !== last) { last = count; setReached(count); }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return (
    <div ref={ref} className="relative">
      <div aria-hidden="true" className="ladder absolute bottom-0 left-5 top-0 w-[28px] -translate-x-1/2 lg:left-1/2 lg:w-[42px]">
        <div ref={fillRef} className="ladder ladder-fill absolute -left-[2px] -right-[2px] top-0 h-0" />
      </div>
      {/* The ground the climber lands on */}
      <div aria-hidden="true" className={`absolute bottom-0 left-5 h-1.5 w-16 -translate-x-1/2 translate-y-1/2 rounded-full transition-colors duration-300 ease-out lg:left-1/2 lg:w-28 ${reached === STEPS.length ? 'bg-night dark:bg-highlight' : 'bg-line-strong'}`} />
      <ol className="space-y-10 lg:space-y-0">
        {STEPS.map(({ title, body, UI }, i) => {
          const done = i < reached;
          return (
            <li key={title} className="relative pl-14 lg:grid lg:grid-cols-2 lg:gap-24 lg:pl-0 lg:py-6">
              <span
                ref={(n) => { nodeRefs.current[i] = n; }}
                aria-hidden="true"
                className={`absolute left-5 top-5 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border-2 font-mono text-[11px] font-medium transition-colors duration-300 ease-out lg:left-1/2 lg:top-16 lg:h-11 lg:w-11 lg:text-xs ${done ? 'border-night bg-highlight text-night dark:border-highlight' : 'border-line-strong bg-canvas text-ink-3'}`}
              >
                {done ? <CheckIcon className="h-4 w-4" /> : String(i + 1).padStart(2, '0')}
              </span>
              <div className={`overflow-hidden rounded-panel border bg-surface shadow-card transition-[border-color] duration-300 ease-out ${done ? 'border-line-strong' : 'border-line'} ${i % 2 ? 'lg:col-start-2' : 'lg:col-start-1'}`}>
                <UI />
                <div className="p-5 sm:p-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">Step {i + 1}</p>
                  <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-ink">{title}</h3>
                  <p className="mt-1.5 text-ink-2">{body}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <div
        ref={climberRef}
        aria-hidden="true"
        data-pose="a"
        className="climber pointer-events-none absolute left-5 top-0 z-10 w-[38px] text-ink drop-shadow-[0_6px_10px_rgb(0_0_0/0.18)] lg:left-1/2 lg:w-14"
      >
        <Climber stage={reached} />
      </div>
    </div>
  );
}
