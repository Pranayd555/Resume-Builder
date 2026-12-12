import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRightIcon, CheckIcon, XMarkIcon } from '@heroicons/react/20/solid';
import { useAuth } from '../../contexts/AuthContext';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { USER_ROUTES, ADMIN_ROUTES, PUBLIC_ROUTES } from '../../constants/routes';
import { publicAPI } from '../../services/api';
import { Button } from '../ui';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import lazyWithRetry from '../../utils/lazyWithRetry';
import HeroDemo from './home/HeroDemo';
import NightBackdrop from './NightBackdrop';
import Deferred from './home/Deferred';

// Below the fold: each part is its own chunk, mounted when it nears the
// viewport (see Deferred) and fetched early when the browser is idle.
const loaders = [
  () => import('./home/ProcessPath'),
  () => import('./home/AIDesk'),
  () => import('./TemplateGrid'),
  () => import('./home/PricingPreview')
];
const [ProcessPath, AIDesk, TemplateGrid, PricingPreview] = loaders.map((load) => lazyWithRetry(load));

// The numbers band only appears once there are enough real resumes to be worth showing.
const MIN_RESUMES_FOR_STATS = 1000;
const formatCount = (n) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1)}K+` : n.toLocaleString('en-IN'));

const TYPICAL = [
  'Two columns and tables that get scrambled when software reads them',
  'Skills shown as icons, stars or progress bars',
  'Missing the exact words the job post uses',
  'Decorative fonts, or text placed inside images'
];

const OURS = [
  'One clean column with standard section headings',
  'Real, selectable text in standard fonts',
  'Keywords checked against the job you are applying for',
  'AI help with wording, only when you ask for it'
];

const TRUST = [
  { label: 'AES-256', title: 'Your API key, encrypted', body: 'If you use your own Gemini key, it is encrypted before it is stored.' },
  { label: 'Razorpay', title: 'Secure checkout', body: 'Payments run through Razorpay. Card and UPI details never reach our servers.' },
  { label: 'No subscription', title: 'Pay once, nothing renews', body: 'Every token pack is a one-time payment. No auto-debit, ever.' },
  { label: 'Privacy', title: 'Your data is not for sale', body: 'We do not sell your personal information to anyone.' }
];

function Eyebrow({ children, night = false }) {
  return <p className={`font-mono text-[11px] uppercase tracking-[0.14em] ${night ? 'text-night-ink-2' : 'text-ink-3'}`}>{children}</p>;
}

function SectionHeading({ id, eyebrow, title, body, night = false, className = '' }) {
  return (
    <div className={`max-w-2xl ${className}`}>
      {eyebrow && <Eyebrow night={night}>{eyebrow}</Eyebrow>}
      <h2 id={id} className={`mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-[2.6rem] sm:leading-[1.1] ${night ? 'text-night-ink' : 'text-ink'}`}>{title}</h2>
      {body && <p className={`mt-4 text-base leading-relaxed sm:text-lg ${night ? 'text-night-ink-2' : 'text-ink-2'}`}>{body}</p>}
    </div>
  );
}

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();
  useRouteScrollToTop();
  const dashboard = user?.role === 'admin' ? ADMIN_ROUTES.DASHBOARD : USER_ROUTES.DASHBOARD;
  const startTo = isAuthenticated ? dashboard : PUBLIC_ROUTES.REGISTER;
  const startLabel = isAuthenticated ? 'Go to my resumes' : 'Build my resume free';

  // Stats stay null until the API answers: no made-up numbers on the page.
  const [stats, setStats] = useState(null);
  const [templateCount, setTemplateCount] = useState(null); // null = loading, 0 = unknown
  const onCount = useCallback((n) => setTemplateCount(n), []);

  useEffect(() => {
    publicAPI.getHomeStats()
      .then((data) => {
        const s = data?.success && data.data.stats;
        setTemplateCount((n) => n || s?.totalTemplates || 0);
        if (!s) return;
        if (s.totalResumes >= MIN_RESUMES_FOR_STATS) setStats(s);
      })
      .catch(() => setTemplateCount((n) => n || 0));
  }, []);

  // Fetch the below-the-fold chunks once the page has settled.
  useEffect(() => {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => loaders.forEach((load) => load().catch(() => {})), { timeout: 4000 });
    return () => cancel(id);
  }, []);

  const facts = [
    { value: '₹0', label: 'to build and download' },
    // Always four slots so the strip never reflows; a skeleton holds the count while it loads.
    { value: templateCount === null ? null : (templateCount ? String(templateCount) : 'Free'), label: 'ATS-friendly templates' },
    stats ? { value: formatCount(stats.totalResumes), label: 'resumes created' } : { value: '1 token', label: 'per AI action' },
    { value: 'Never', label: 'do tokens expire' }
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <PublicHeader />

      <main id="main">
        {/* Hero: the night stage with a live ATS match */}
        <section className="relative overflow-hidden bg-night text-night-ink">
          <NightBackdrop />
          <div className="relative mx-auto grid max-w-page items-center gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1fr_1.12fr] lg:gap-8 lg:pb-24 lg:pt-24">
            <div>
              {/* One H1 carrying both the search phrase and the headline. */}
              <h1>
                <span className="inline-flex items-center gap-2 rounded-full border border-night-line bg-night-2/70 px-3 py-1 font-sans text-xs font-medium text-night-ink-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-highlight" aria-hidden="true" />
                  Free AI resume builder for freshers and job seekers
                </span>
                <span className="mt-6 block text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.04em] text-night-ink sm:text-[4.1rem]">
                  A resume engineered to get you <span className="hl hl-on hl-solid text-night">shortlisted</span>.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-night-ink-2">
                Write it in a guided form, pick an ATS-friendly template and download a clean PDF, free.
                When you want help, AI sharpens your wording and checks your resume against the job post.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button to={startTo} variant="highlight" size="lg" iconRight={ArrowRightIcon}>{startLabel}</Button>
                <Button href="/templates" variant="outline-night" size="lg">See templates</Button>
              </div>
              {!isAuthenticated && <p className="mt-5 font-mono text-xs text-night-ink-2">No card · No watermark · No paywall at download · 5 free AI tokens</p>}
            </div>
            <HeroDemo />
          </div>
        </section>

        {/* Product facts */}
        <section aria-label="At a glance" className="border-b border-line">
          <div className="mx-auto max-w-page sm:px-6">
            <dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
              {facts.map((f) => (
                <div key={f.label} className="bg-canvas px-5 py-7 sm:px-8 sm:py-9">
                  <dt className="sr-only">{f.label}</dt>
                  <dd>
                    <span className="block text-3xl font-semibold tracking-tight text-ink tabular-nums sm:text-4xl">
                      {f.value ?? <span className="inline-block h-[1em] w-[1.6em] animate-pulse rounded bg-raised align-[-0.12em]" />}
                    </span>
                    <span className="mt-1 block text-sm text-ink-2">{f.label}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Why the format matters */}
        <section aria-labelledby="why" className="cv-auto mx-auto max-w-page px-4 py-20 sm:px-6 lg:py-28">
          <SectionHeading
            id="why"
            eyebrow="Why it matters"
            title="Software reads your resume before a recruiter does."
            body="Many companies, especially larger ones, run applications through an applicant tracking system first. If it cannot read your resume, a person may never see it."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <div className="flex flex-col rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8">
              <Eyebrow>A typical resume</Eyebrow>
              <h3 className="mt-2 text-xl font-semibold tracking-tight text-ink">Looks nice. Reads badly.</h3>
              <ul className="mt-6 space-y-3 border-t border-line pt-6">
                {TYPICAL.map((t) => (
                  <li key={t} className="flex gap-3 text-ink-2"><XMarkIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />{t}</li>
                ))}
              </ul>
              <p className="mt-auto pt-8"><span className="block rounded-card bg-raised px-4 py-3 text-sm font-medium text-ink-2">The result: a rejection you never hear about.</span></p>
            </div>
            <div className="flex flex-col rounded-panel border border-night bg-night p-6 text-night-ink sm:p-8">
              <Eyebrow night>Built with Presmistique</Eyebrow>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">Clear for software. Easy for people.</h3>
              <ul className="mt-6 space-y-3 border-t border-night-line pt-6">
                {OURS.map((t) => (
                  <li key={t} className="flex gap-3 text-night-ink-2"><CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-highlight" aria-hidden="true" /><span className="text-night-ink">{t}</span></li>
                ))}
              </ul>
              <p className="mt-auto pt-8"><span className="block rounded-card bg-highlight px-4 py-3 text-sm font-semibold text-night">The result: every section is read the way you wrote it.</span></p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how" className="border-t border-line bg-surface/60">
          <div className="mx-auto max-w-page px-4 py-20 sm:px-6 lg:py-28">
            <SectionHeading id="how" eyebrow="How it works" title="From old resume to ready-to-send PDF, in one sitting." className="lg:mx-auto lg:text-center" />
            <div className="mt-14">
              <Deferred minHeight={1500}><ProcessPath /></Deferred>
            </div>
          </div>
        </section>

        {/* AI, one token at a time */}
        <section aria-labelledby="ai" className="bg-canvas">
          <div className="overflow-hidden bg-night text-night-ink dark:border-y dark:border-night-line lg:mx-4 lg:rounded-[28px] xl:mx-6 lg:dark:border">
            <div className="mx-auto max-w-page px-4 py-20 sm:px-6 lg:py-24">
              <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                <SectionHeading
                  night
                  id="ai"
                  eyebrow="AI tools"
                  title="An editor on call. One token per job."
                  body="Use AI only where it helps. Each action costs one token, and if an action fails, the token comes back to you."
                />
                <Button href="/pricing" variant="outline-night" iconRight={ArrowRightIcon} className="self-start lg:self-auto">See token prices</Button>
              </div>
              <div className="mt-12">
                <Deferred minHeight={420}><AIDesk /></Deferred>
              </div>
            </div>
          </div>
        </section>

        {/* Templates */}
        <section aria-labelledby="templates" className="mx-auto max-w-page px-4 py-20 sm:px-6 lg:py-28">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="templates" eyebrow="Templates" title="Designed to be read, by software and people." body="Clean layouts with standard fonts and clear headings. Switch templates any time without retyping anything." />
            <Button href="/templates" variant="link" iconRight={ArrowRightIcon} className="shrink-0">
              {templateCount ? `Browse all ${templateCount} templates` : 'Browse all templates'}
            </Button>
          </div>
          <div className="mt-12">
            <Deferred minHeight={900}><TemplateGrid onCount={onCount} /></Deferred>
          </div>
        </section>

        {/* Pricing */}
        <section aria-labelledby="pricing" className="border-t border-line bg-surface/60">
          <div className="mx-auto max-w-page px-4 py-20 sm:px-6 lg:py-28">
            <SectionHeading id="pricing" eyebrow="Pricing" title="Free to build. Free to download. Pay only for AI." body="Building and downloading your resume never costs anything: no subscription, and no paywall when you hit download. When you want AI help, buy tokens once. They never expire." />
            <div className="mt-12">
              <Deferred minHeight={520}><PricingPreview /></Deferred>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section aria-labelledby="trust" className="cv-auto mx-auto max-w-page px-4 py-20 sm:px-6 lg:py-24">
          <SectionHeading id="trust" eyebrow="Built carefully" title="Your career details deserve care." />
          <ul className="mt-12 grid gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map((t) => (
              <li key={t.label} className="bg-surface p-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">{t.label}</p>
                <h3 className="mt-4 text-base font-semibold text-ink">{t.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{t.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-4 rounded-panel border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-ink-2">
              <span className="font-semibold text-ink">Found a bug or missing a feature?</span>{' '}
              Tell us. If we act on it, we add free AI tokens to your account.
            </p>
            <Button to={isAuthenticated ? USER_ROUTES.FEEDBACK : PUBLIC_ROUTES.CONTACT_US} className="shrink-0">
              {isAuthenticated ? 'Send feedback' : 'Contact us'}
            </Button>
          </div>
        </section>

        {/* Closing call to action */}
        <section aria-labelledby="start" className="relative overflow-hidden bg-night text-night-ink">
          <NightBackdrop />
          <div className="relative mx-auto max-w-page px-4 py-24 text-center sm:px-6 lg:py-32">
            <h2 id="start" className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-6xl">
              Beat the ATS. <br className="hidden sm:block" /><span className="hl hl-on hl-solid text-night">Land the interview.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-lg text-night-ink-2">
              {isAuthenticated ? 'Your resumes are saved. Pick up where you left off.' : 'Free to start. No card, no subscription, no watermark.'}
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Button to={startTo} variant="highlight" size="lg" iconRight={ArrowRightIcon}>{startLabel}</Button>
              {!isAuthenticated && <Button to={PUBLIC_ROUTES.LOGIN} variant="outline-night" size="lg">Log in</Button>}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default HomePage;
