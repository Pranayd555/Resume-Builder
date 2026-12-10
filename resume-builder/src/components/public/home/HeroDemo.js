import React, { useEffect, useRef, useState } from 'react';
import { CheckIcon, PlusIcon } from '@heroicons/react/20/solid';
import useReducedMotion from './useReducedMotion';
import useCountUp from './useCountUp';

// The homepage hero: a live ATS match. Keywords from a job post are checked
// against a sample resume one by one. Found words get the highlighter; missing
// ones are added in red pen (the signature mark, used for ATS feedback only)
// and the score climbs. Visitors can switch the role.
//
// Text in [brackets] is a keyword from the job post (case-insensitive).
const ROLES = [
  {
    id: 'data',
    label: 'Data analyst',
    job: { title: 'Data Analyst', meta: 'Fintech · Bengaluru · Full time' },
    keywords: ['Python', 'SQL', 'Tableau', 'Dashboards', 'A/B testing', 'Stakeholders'],
    missing: ['SQL', 'A/B testing'],
    from: 58,
    to: 91,
    person: { name: 'Asha Verma', title: 'Data Analyst · Pune', contact: 'asha.verma@example.com · linkedin.com/in/ashaverma' },
    summary: 'Final-year B.Tech student who turns messy data into clear [dashboards] for business [stakeholders].',
    work: { title: 'Data Analyst Intern, Northwind Labs', dates: 'Jun – Aug 2025' },
    bullets: [
      'Automated a weekly sales report in [Python], cutting it from 6 hours to 1',
      'Built [Tableau] [dashboards] used by three product teams'
    ],
    education: { title: 'B.Tech, Computer Science', place: 'Pune Institute of Technology', dates: '2022 – 2026' },
    skills: ['Python', 'Tableau', 'Excel', 'Statistics']
  },
  {
    id: 'swe',
    label: 'Software engineer',
    job: { title: 'Frontend Engineer', meta: 'SaaS · Hyderabad · Hybrid' },
    keywords: ['React', 'TypeScript', 'REST APIs', 'Git', 'Testing', 'Performance'],
    missing: ['TypeScript', 'Testing'],
    from: 62,
    to: 93,
    person: { name: 'Rohan Iyer', title: 'Software Engineer · Chennai', contact: 'rohan.iyer@example.com · github.com/rohaniyer' },
    summary: 'Frontend developer who cares about [performance] and clean, readable code.',
    work: { title: 'Software Engineer Intern, Brightpath', dates: 'Jan – Jun 2025' },
    bullets: [
      'Rebuilt the signup flow in [React], reducing bundle size by 38%',
      'Connected the dashboard to [REST APIs] and reviewed pull requests on [Git]'
    ],
    education: { title: 'B.E., Information Technology', place: 'Anna University', dates: '2021 – 2025' },
    skills: ['JavaScript', 'React', 'Node.js', 'Git']
  },
  {
    id: 'mkt',
    label: 'Marketing',
    job: { title: 'Digital Marketing Associate', meta: 'D2C brand · Mumbai · On site' },
    keywords: ['SEO', 'Campaigns', 'Google Analytics', 'Content', 'Instagram', 'CRM'],
    missing: ['Google Analytics', 'CRM'],
    from: 55,
    to: 89,
    person: { name: 'Meera Shah', title: 'Marketing Graduate · Mumbai', contact: 'meera.shah@example.com · linkedin.com/in/meerashah' },
    summary: 'BBA graduate who writes [content] people read and runs [campaigns] that pay for themselves.',
    work: { title: 'Marketing Intern, Kettle & Co.', dates: 'May – Jul 2025' },
    bullets: [
      'Grew [Instagram] followers from 4,000 to 11,500 in ten weeks',
      'Rewrote 30 product pages for [SEO], lifting organic visits by 22%'
    ],
    education: { title: 'BBA, Marketing', place: 'Narsee Monjee College', dates: '2022 – 2025' },
    skills: ['Copywriting', 'Canva', 'SEO', 'Email']
  }
];

const STEP_MS = 650;
const HOLD_MS = 3400;

const lower = (s) => s.toLowerCase();

// Renders "text [keyword] text" with the keyword highlighted once found.
function Marked({ text, found }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return parts.map((part, i) => {
    if (!part.startsWith('[')) return <React.Fragment key={i}>{part}</React.Fragment>;
    const word = part.slice(1, -1);
    return <span key={i} className={`hl ${found.has(lower(word)) ? 'hl-on' : ''}`}>{word}</span>;
  });
}

function Section({ title, children }) {
  return (
    <div className="mt-3">
      <p className="border-b border-neutral-300 pb-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-neutral-800">{title}</p>
      <div className="mt-1.5 space-y-1">{children}</div>
    </div>
  );
}

function Sheet({ role, found, added }) {
  return (
    <div className="rounded-[6px] bg-white px-6 pb-7 pt-6 text-neutral-700 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] ring-1 ring-black/5 sm:px-8">
      <p className="text-[18px] font-semibold leading-tight tracking-tight text-neutral-900">{role.person.name}</p>
      <p className="mt-0.5 text-[10px] text-neutral-600">{role.person.title}</p>
      <p className="mt-0.5 text-[9px] text-neutral-500">{role.person.contact}</p>

      <Section title="Summary">
        <p className="text-[9.5px] leading-[1.55]"><Marked text={role.summary} found={found} /></p>
      </Section>

      <Section title="Experience">
        <div className="flex items-baseline justify-between gap-2 text-[9.5px]">
          <span className="font-semibold text-neutral-800">{role.work.title}</span>
          <span className="shrink-0 text-neutral-500">{role.work.dates}</span>
        </div>
        <ul className="list-disc space-y-0.5 pl-3.5 text-[9.5px] leading-[1.5]">
          {role.bullets.map((b) => <li key={b}><Marked text={b} found={found} /></li>)}
        </ul>
      </Section>

      <Section title="Education">
        <div className="flex items-baseline justify-between gap-2 text-[9.5px]">
          <span><span className="font-semibold text-neutral-800">{role.education.title}</span>, {role.education.place}</span>
          <span className="shrink-0 text-neutral-500">{role.education.dates}</span>
        </div>
      </Section>

      <Section title="Skills">
        <p className="text-[9.5px] leading-[1.6]">
          {role.skills.map((s, i) => (
            <React.Fragment key={s}>
              {i > 0 && ' · '}
              <span className={`hl ${found.has(lower(s)) ? 'hl-on' : ''}`}>{s}</span>
            </React.Fragment>
          ))}
          {/* Missing skills are always laid out (hidden until written in) so the sheet never changes height. */}
          {role.missing.map((s) => (
            <span key={s} className={`ml-1.5 inline-flex items-baseline gap-0.5 text-[#c0392b] ${added.includes(s) ? 'pen-in' : 'invisible'}`}>
              <svg viewBox="0 0 12 10" className="h-2 w-2.5 self-center" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M1 9 6 2l5 7" />
              </svg>
              <span className="font-[Georgia,serif] text-[11px] italic">{s}</span>
            </span>
          ))}
        </p>
      </Section>
    </div>
  );
}

// The visual for one role at a given step. Every role is rendered in the same
// grid cell and only the active one is shown, so the demo always takes the
// height of the tallest role and nothing around it moves when it changes.
function DemoVisual({ role, shown, score }) {
  const n = role.keywords.length;
  const done = role.keywords.slice(0, shown);
  const missing = new Set(role.missing.map(lower));
  const found = new Set(done.filter((k) => !missing.has(lower(k))).map(lower));
  const added = done.filter((k) => missing.has(lower(k)));

  return (
    <div className="grid content-start gap-4 lg:grid-cols-[196px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-5 lg:gap-y-3 lg:[grid-template-areas:'job_sheet'_'ats_sheet']">
      {/* Job post */}
      <div className="rounded-card border border-night-line bg-night-2 p-3.5 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.7)] lg:mt-6 lg:[grid-area:job]">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] text-night-ink-2">job-post.txt</span>
          <span className="flex gap-1"><i className="h-1.5 w-1.5 rounded-full bg-night-line" /><i className="h-1.5 w-1.5 rounded-full bg-night-line" /></span>
        </div>
        <p className="mt-2 text-sm font-semibold text-night-ink">{role.job.title}</p>
        <p className="text-[11px] text-night-ink-2">{role.job.meta}</p>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-night-ink-2">Keywords</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {role.keywords.map((k, i) => {
            const checked = i < shown;
            const isMissing = missing.has(lower(k));
            let cls = 'border-night-line text-night-ink-2';
            if (checked && !isMissing) cls = 'border-highlight bg-highlight text-night';
            if (checked && isMissing) cls = 'border-[#ef6b5f]/70 text-[#ff9b8f]';
            return (
              <li key={k} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors duration-300 ease-out ${cls}`}>
                {/* The icon slot is always there so chips keep their width. */}
                {checked && isMissing ? <PlusIcon className="h-3 w-3" /> : <CheckIcon className={`h-3 w-3 ${checked ? '' : 'opacity-40'}`} />}
                {k}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mx-auto w-full max-w-[410px] lg:max-w-none lg:self-start lg:[grid-area:sheet]">
        <Sheet role={role} found={found} added={added} />
      </div>

      {/* ATS score */}
      <div className="rounded-card border border-night-line bg-night-2 p-3.5 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.7)] lg:self-start lg:[grid-area:ats]">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-night-ink-2">ATS match</span>
          <span className="font-mono text-[10px] text-night-ink-2">sample</span>
        </div>
        <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-night-ink">
          {score}<span className="ml-1 text-sm font-normal text-night-ink-2">/ 100</span>
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-night-line">
          <div className="h-full rounded-full bg-highlight transition-[width] duration-500 ease-out" style={{ width: `${score}%` }} />
        </div>
        <ul className="mt-3 space-y-1 text-[11px] text-night-ink-2">
          <li className="flex items-center gap-1.5"><CheckIcon className="h-3.5 w-3.5 text-[#5fd39b]" />One column, standard fonts</li>
          <li className="flex items-center gap-1.5">
            <CheckIcon className={`h-3.5 w-3.5 ${shown === n ? 'text-[#5fd39b]' : 'text-night-line'}`} />
            Keywords <span className="tabular-nums text-night-ink">{shown}/{n}</span> checked
          </li>
          {role.missing.map((k) => (
            <li key={k} className={`flex items-center gap-1.5 text-[#ff9b8f] ${added.includes(k) ? 'pen-in' : 'invisible'}`}>
              <PlusIcon className="h-3.5 w-3.5 shrink-0" /><span className="truncate">Missing: {k}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function HeroDemo() {
  const reduced = useReducedMotion();
  const [roleIdx, setRoleIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [visible, setVisible] = useState(true);
  const ref = useRef(null);

  const role = ROLES[roleIdx];
  const n = role.keywords.length;
  const shown = reduced ? n : step;

  // Run only while the demo is on screen and the tab is visible.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && !document.hidden), { threshold: 0.2 });
    io.observe(el);
    const onVis = () => setVisible(!document.hidden && el.getBoundingClientRect().top < window.innerHeight);
    document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  useEffect(() => {
    if (reduced || !visible) return undefined;
    let t;
    if (step < n) {
      t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 900 : STEP_MS);
    } else if (auto) {
      t = setTimeout(() => { setRoleIdx((i) => (i + 1) % ROLES.length); setStep(0); }, HOLD_MS);
    }
    return () => clearTimeout(t);
  }, [step, n, auto, visible, reduced]);

  const target = Math.round(role.from + ((role.to - role.from) * shown) / n);
  const score = useCountUp(target, reduced);

  const pick = (i) => { setAuto(false); setRoleIdx(i); setStep(0); };

  return (
    <div ref={ref}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-night-ink-2">Try a role</span>
        <div className="inline-flex rounded-control border border-night-line bg-night-2/60 p-0.5" role="group" aria-label="Sample role">
          {ROLES.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => pick(i)}
              aria-pressed={i === roleIdx}
              className={`rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors duration-150 ease-out sm:px-3 ${i === roleIdx ? 'bg-night-ink text-night' : 'text-night-ink-2 hover:text-night-ink'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only">
        Example: a {role.job.title} job post lists {n} keywords. The sample resume already has {n - role.missing.length};
        the check adds {role.missing.join(' and ')}, and the ATS score goes from {role.from} to {role.to} out of 100.
      </p>

      <div aria-hidden="true" data-testid="hero-demo" className="mt-5 grid lg:mt-6">
        {ROLES.map((r, i) => (
          <div key={r.id} className={`[grid-area:1/1] ${i === roleIdx ? '' : 'invisible'}`}>
            {i === roleIdx
              ? <DemoVisual role={r} shown={shown} score={score} />
              : <DemoVisual role={r} shown={0} score={r.from} />}
          </div>
        ))}
      </div>
    </div>
  );
}
