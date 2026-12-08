import React, { useState } from 'react';
import { ArrowRightIcon } from '@heroicons/react/20/solid';

// What one token buys: pick an AI action, see a before and after.
// Text in [brackets] is what the AI added (shown with the highlighter).
const ACTIONS = [
  {
    id: 'rewrite',
    label: 'Rewrite a bullet',
    before: 'Worked on dashboard for sales team.',
    after: '[Built] a [Tableau] dashboard that the sales team [uses in its weekly review].'
  },
  {
    id: 'summary',
    label: 'Polish a summary',
    before: 'I am a hardworking fresher looking for a job in a good company where I can grow.',
    after: '[Computer science graduate] with [internship experience in data analysis], looking for an [entry-level analyst role].'
  },
  {
    id: 'shorten',
    label: 'Shorten a section',
    before: 'Was responsible for collecting the data from different sources and then cleaning it and after that making reports for the managers every week.',
    after: '[Cleaned data from four sources] and [sent weekly reports] to managers.'
  },
  {
    id: 'keywords',
    label: 'Add missing keywords',
    before: 'Skills: Python, Excel, Tableau, Statistics',
    after: 'Skills: Python, [SQL], Excel, Tableau, [A/B testing], Statistics'
  }
];

function Marked({ text }) {
  return text.split(/(\[[^\]]+\])/g).map((part, i) => (
    part.startsWith('[')
      ? <span key={i} className="hl hl-on hl-solid text-night">{part.slice(1, -1)}</span>
      : <React.Fragment key={i}>{part}</React.Fragment>
  ));
}

export default function AIDesk() {
  const [active, setActive] = useState(0);
  const action = ACTIONS[active];

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
      <div role="tablist" aria-label="AI actions" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {ACTIONS.map((a, i) => (
          <button
            key={a.id}
            id={`ai-tab-${a.id}`}
            role="tab"
            type="button"
            aria-selected={i === active}
            aria-controls="ai-panel"
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setActive((active + 1) % ACTIONS.length); }
              if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setActive((active - 1 + ACTIONS.length) % ACTIONS.length); }
            }}
            className={`group flex shrink-0 items-center justify-between gap-6 rounded-card border px-4 py-3.5 text-left transition-colors duration-150 ease-out lg:px-5 lg:py-4 ${i === active ? 'border-night-ink/25 bg-night-2 text-night-ink' : 'border-transparent text-night-ink-2 hover:bg-night-2/60 hover:text-night-ink'}`}
          >
            <span className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-night-ink-2">{String(i + 1).padStart(2, '0')}</span>
              <span className="whitespace-nowrap text-sm font-medium lg:text-base">{a.label}</span>
            </span>
            <ArrowRightIcon className={`hidden h-4 w-4 transition-opacity duration-150 lg:block ${i === active ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
          </button>
        ))}
      </div>

      <div id="ai-panel" role="tabpanel" aria-labelledby={`ai-tab-${action.id}`} className="rounded-panel border border-night-line bg-night-2 p-5 sm:p-7">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-night-ink-2">Example</span>
          <span className="rounded-full border border-night-line px-2.5 py-0.5 font-mono text-[11px] text-night-ink">1 token</span>
        </div>
        <div key={action.id} className="pen-in">
          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-night-ink-2">Before</p>
          <p className="mt-2 text-base leading-relaxed text-night-ink-2 line-through decoration-[#ef6b5f]/70 decoration-1">{action.before}</p>
          <div className="my-5 h-px bg-night-line" />
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-night-ink-2">After</p>
          <p className="mt-2 text-lg leading-relaxed text-night-ink"><Marked text={action.after} /></p>
        </div>
        <p className="mt-6 text-sm text-night-ink-2">The result lands in your editor, where you can keep editing it or undo it.</p>
      </div>
    </div>
  );
}
