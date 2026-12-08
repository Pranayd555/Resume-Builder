import React from 'react';
import { Link } from 'react-router-dom';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import { SUPPORT_EMAIL } from '../../constants/brand';

// Layout for legal and information pages (privacy, terms, refunds,
// shipping, contact, BYOK): public header, a readable column, footer.
//
//   <InfoPage title="Privacy policy" intro="..." updated={LEGAL_LAST_UPDATED}>
//     <InfoSection id="data" title="1. What we collect">...</InfoSection>
//   </InfoPage>
export default function InfoPage({ title, intro, updated, wide = false, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main id="main" className="flex-1">
        <div className={`mx-auto px-4 py-12 sm:px-6 sm:py-16 ${wide ? 'max-w-page' : 'max-w-3xl'}`}>
          <header className="border-b border-line pb-8">
            <h1 className="font-display text-4xl font-semibold tracking-[-0.025em] text-ink sm:text-5xl">{title}</h1>
            {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{intro}</p>}
            {updated && <p className="mt-4 text-sm text-ink-3">Last updated {updated}</p>}
          </header>
          <div className="pt-4">{children}</div>
        </div>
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
    <section className="mt-8 rounded-card border border-line bg-surface p-6 shadow-card">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-ink-2">
        {children || <>Email <a href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline underline-offset-4">{SUPPORT_EMAIL}</a> or use the <Link to="/contact-us" className="text-accent hover:underline underline-offset-4">contact form</Link>. We reply within 48 hours on business days.</>}
      </p>
    </section>
  );
}
