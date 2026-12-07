import React from 'react';
import { CheckIcon, PlusIcon } from '@heroicons/react/20/solid';

// The homepage illustration: a sample resume laid out like our templates,
// with a red-pen review mark and an ATS note beside it. Built in HTML so it
// is crisp at any size and costs no image download.
//
// The sheet is decorative (the page text says the same things), so screen
// readers get a one-line description instead of the whole sample.

function Section({ title, children }) {
  return (
    <section className="mt-3.5">
      <h3 className="border-b border-neutral-300 pb-0.5 text-[9.5px] font-semibold tracking-wide text-neutral-800">{title}</h3>
      <div className="mt-1.5 space-y-1.5">{children}</div>
    </section>
  );
}

export default function HeroResume() {
  return (
    <div className="relative mx-auto w-full max-w-[460px]" role="img" aria-label="Sample resume for a data analyst, with an ATS score of 86 out of 100 and a note to add SQL from the job post">
      {/* The sheet: always paper-white, like a printed page on the desk. */}
      <div aria-hidden="true" className="relative rounded-[6px] bg-white px-7 pb-16 pt-7 text-neutral-700 shadow-pop ring-1 ring-black/5 dark:ring-white/10 sm:px-9 sm:pt-8 rotate-[-1deg]">
        <header>
          <p className="text-[19px] font-semibold leading-tight text-neutral-900">Asha Verma</p>
          <p className="mt-0.5 text-[10.5px] text-neutral-600">Data Analyst · Pune, Maharashtra</p>
          <p className="mt-0.5 text-[9.5px] text-neutral-500">asha.verma@example.com · linkedin.com/in/ashaverma</p>
        </header>

        <Section title="Summary">
          <p className="text-[9.5px] leading-[1.5]">
            Final-year B.Tech student who turns messy data into clear dashboards. Comfortable with Python, Excel and Tableau.
          </p>
        </Section>

        <Section title="Experience">
          <div>
            <div className="flex items-baseline justify-between gap-2 text-[9.5px]">
              <span className="font-semibold text-neutral-800">Data Analyst Intern, Northwind Labs</span>
              <span className="shrink-0 text-neutral-500">Jun – Aug 2025</span>
            </div>
            <ul className="mt-1 list-disc space-y-0.5 pl-3.5 text-[9.5px] leading-[1.45]">
              <li>Built a Python report that cut weekly reporting from 6 hours to 1</li>
              <li>Grouped 40,000 support tickets to find the five most common complaints</li>
            </ul>
          </div>
        </Section>

        <Section title="Projects">
          <p className="text-[9.5px] leading-[1.45]">
            <span className="font-semibold text-neutral-800">Rainfall dashboard.</span> Streamlit app on 20 years of public rainfall data for Maharashtra.
          </p>
        </Section>

        <Section title="Education">
          <div className="flex items-baseline justify-between gap-2 text-[9.5px]">
            <span><span className="font-semibold text-neutral-800">B.Tech, Computer Science</span>, Pune Institute of Technology</span>
            <span className="shrink-0 text-neutral-500">2022 – 2026</span>
          </div>
        </Section>

        <Section title="Skills">
          <p className="relative text-[9.5px] leading-[1.45]">
            Python · Excel · Tableau
            {/* Red-pen insertion caret: the signature review mark. */}
            <span className="relative mx-1 inline-block text-mark">
              <svg viewBox="0 0 12 10" className="inline h-2.5 w-3 align-baseline" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 9 6 2l5 7" />
              </svg>
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 font-display text-[12px] italic leading-none">SQL</span>
            </span>
            · Statistics
          </p>
        </Section>

      </div>

      {/* ATS note */}
      <div aria-hidden="true" className="absolute -bottom-10 -right-2 w-[230px] sm:-right-8 rounded-card border border-line bg-surface p-3.5 shadow-pop">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-ink-2">ATS check</span>
          <span className="text-xs text-ink-3">Sample</span>
        </div>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">86<span className="text-sm font-normal text-ink-3"> / 100</span></p>
        <ul className="mt-2 space-y-1 text-xs text-ink-2">
          <li className="flex items-center gap-1.5"><CheckIcon className="h-3.5 w-3.5 text-success" />Clear section headings</li>
          <li className="flex items-center gap-1.5"><CheckIcon className="h-3.5 w-3.5 text-success" />One column, standard font</li>
          <li className="flex items-center gap-1.5"><PlusIcon className="h-3.5 w-3.5 text-mark" />Add "SQL" from the job post</li>
        </ul>
      </div>
    </div>
  );
}
