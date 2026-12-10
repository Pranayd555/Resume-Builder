import React from 'react';
import { Link } from 'react-router-dom';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import NightBackdrop from './NightBackdrop';
import { SUPPORT_EMAIL } from '../../constants/brand';

// Layout for legal and information pages (privacy, terms, refunds,
// shipping, contact, BYOK): public header, a night title band, a readable
// paper column, footer.
//
//   <InfoPage eyebrow="Legal" title="Privacy policy" intro="..." updated={LEGAL_LAST_UPDATED}>
//     <InfoSection id="data" title="1. What we collect">...</InfoSection>
//   </InfoPage>
export default function InfoPage({ eyebrow, title, intro, updated, wide = false, children }) {
  const column = `mx-auto px-4 sm:px-6 ${wide ? 'max-w-page' : 'max-w-3xl'}`;
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main id="main" className="flex-1">
        <header className="relative overflow-hidden bg-night text-night-ink">
          <NightBackdrop />
          <div className={`relative ${column} pb-12 pt-14 sm:pb-16 sm:pt-20`}>
            {eyebrow && <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-night-ink-2">{eyebrow}</p>}
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[3.25rem]">{title}</h1>
            {intro && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-night-ink-2">{intro}</p>}
            {updated && <p className="mt-5 font-mono text-xs text-night-ink-2">Last updated {updated}</p>}
          </div>
        </header>
        <div className={`${column} pb-16 pt-6 sm:pb-20`}>{children}</div>
      </main>
      <PublicFooter />
    </div>
  );
}

// One numbered section of a policy. `list` renders a plain bulleted list.
export function InfoSection({ id, title, children, list }) {
  return (
    <section id={id} className="scroll-mt-24 border-b border-line py-8 last:border-b-0">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-ink-2">{children}</div>
      {list && list.length > 0 && (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-2 marker:text-ink-3">
          {list.map((item) => <li key={item}>{item}</li>)}
        </ul>
      )}
    </section>
  );
}

// Closing "questions?" panel used at the end of policy pages.
export function InfoContact({ title = 'Questions?', children }) {
  return (
    <section className="mt-8 rounded-panel border border-night bg-night p-6 text-night-ink sm:p-8 dark:border-night-line [&_.text-ink-3]:!text-night-ink-2 [&_a]:!font-medium [&_a]:!text-highlight">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-night-ink-2">
        {children || <>Email <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-highlight underline-offset-4 hover:underline">{SUPPORT_EMAIL}</a> or use the <Link to="/contact-us" className="font-medium text-highlight underline-offset-4 hover:underline">contact form</Link>. We reply within 48 hours on business days.</>}
      </p>
    </section>
  );
}
