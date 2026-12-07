import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  DocumentTextIcon,
  PencilSquareIcon,
  ChartBarIcon,
  ArrowUpTrayIcon,
  ShieldCheckIcon,
  BugAntIcon
} from '@heroicons/react/24/outline';
import { CheckIcon } from '@heroicons/react/20/solid';
import { useAuth } from '../../contexts/AuthContext';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { USER_ROUTES, ADMIN_ROUTES, PUBLIC_ROUTES } from '../../constants/routes';
import { publicAPI } from '../../services/api';
import { Button } from '../ui';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import HeroResume from './HeroResume';
import TemplateGrid from './TemplateGrid';

// The numbers band only appears once there are enough real resumes to be worth showing.
const MIN_RESUMES_FOR_STATS = 1000;
const formatCount = (n) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1)}K+` : n.toLocaleString('en-IN'));

const STEPS = [
  { title: 'Add your details', body: 'Fill in a guided form, or upload your old resume and let AI copy the details across.' },
  { title: 'Pick a template', body: 'Templates use real text, standard fonts and plain headings that applicant tracking systems can read.' },
  { title: 'Download the PDF', body: 'Free, with no watermark. Come back and edit it any time.' }
];

const FREE = [
  'Every template',
  'Up to 3 resumes',
  'PDF downloads with no watermark',
  'No subscription, nothing auto-renews'
];

const PAID = [
  '5 free AI tokens when you sign up',
  'Packs from ₹49; tokens never expire',
  '1 token = 1 AI action; failed actions are refunded',
  'Or use your own Gemini API key and pay Google directly'
];

const FEATURES = [
  { icon: DocumentTextIcon, title: 'A form that knows resumes', body: 'Sections for education, experience, projects, certifications and skills, in the order recruiters expect.' },
  { icon: PencilSquareIcon, title: 'AI rewriting, when you ask', body: 'Turn rough notes into clear bullet points, or make a summary sound professional.' },
  { icon: ChartBarIcon, title: 'ATS check against a job post', body: 'Paste a job description and see a score, missing keywords and what to fix.' },
  { icon: ArrowUpTrayIcon, title: 'Import an existing resume', body: 'Upload a PDF or Word file and your details are filled into the form.' },
  { icon: ShieldCheckIcon, title: 'Your data stays yours', body: 'Sent over HTTPS, never sold, and deleted when you delete your account.' }
];

function SectionHeading({ title, body, id }) {
  return (
    <div className="max-w-2xl">
      <h2 id={id} className="font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">{title}</h2>
      {body && <p className="mt-3 text-base text-ink-2 sm:text-lg">{body}</p>}
    </div>
  );
}

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();
  useRouteScrollToTop();
  const dashboard = user?.role === 'admin' ? ADMIN_ROUTES.DASHBOARD : USER_ROUTES.DASHBOARD;
  const startTo = isAuthenticated ? dashboard : PUBLIC_ROUTES.REGISTER;

  // Stats stay null until the API answers: no made-up numbers on the page.
  const [stats, setStats] = useState(null);
  const [templateCount, setTemplateCount] = useState(null);
  const onCount = useCallback((n) => setTemplateCount(n), []);

  useEffect(() => {
    publicAPI.getHomeStats()
      .then((data) => {
        const s = data?.success && data.data.stats;
        if (s && s.totalResumes >= MIN_RESUMES_FOR_STATS) setStats(s);
      })
      .catch(() => {});
  }, []);

  const numbers = stats ? [
    { value: formatCount(stats.totalResumes), label: 'resumes created' },
    stats.averageAtsScore != null && { value: `${stats.averageAtsScore}/100`, label: 'average ATS score' },
    stats.resumesCreatedToday > 0 && { value: formatCount(stats.resumesCreatedToday), label: 'created today' }
  ].filter(Boolean) : [];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <PublicHeader />

      <main id="main">
        {/* Hero */}
        <section className="overflow-hidden">
          <div className="mx-auto grid max-w-page items-center gap-14 px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-28 lg:pt-20">
            <div>
              {/* One H1 carrying both the search phrase and the headline. */}
              <h1>
                <span className="block font-sans text-sm font-medium text-accent">Free AI resume builder for freshers and job seekers</span>
                <span className="mt-4 block font-display text-[2.6rem] font-normal leading-[1.05] tracking-tight text-ink sm:text-6xl">
                  A clean, ATS-friendly resume. Free to build and download.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-2">
                Fill in a guided form, pick a template and download a PDF with no watermark.
                Use AI only when you want it to sharpen your wording or check your resume against a job post.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button to={startTo} variant="primary" size="lg" iconRight={ArrowRightIcon}>
                  {isAuthenticated ? 'Go to my resumes' : 'Build my resume'}
                </Button>
                <Button href="/templates" size="lg">See templates</Button>
              </div>
              <p className="mt-4 text-sm text-ink-3">No card needed. 5 free AI tokens when you sign up.</p>
            </div>
            <div className="px-3 pb-6 sm:px-10 lg:px-0">
              <HeroResume />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-page px-4 py-20 sm:px-6">
            <SectionHeading id="how" title="How it works" body="Three steps from a blank page to a PDF you can send." />
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((step, i) => (
                <li key={step.title} className="border-t border-line-strong pt-5">
                  <span className="font-display text-2xl text-ink-3 tabular-nums">{i + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-ink-2">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Templates */}
        <section aria-labelledby="templates" className="border-t border-line">
          <div className="mx-auto max-w-page px-4 py-20 sm:px-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading id="templates" title="Templates built to be read" body="Clean layouts with standard fonts and clear headings, so both software and people can scan them." />
              <Button href="/templates" variant="link" iconRight={ArrowRightIcon} className="shrink-0">
                {templateCount ? `Browse all ${templateCount} templates` : 'Browse all templates'}
              </Button>
            </div>
            <div className="mt-10">
              <TemplateGrid onCount={onCount} />
            </div>
          </div>
        </section>

        {/* Real numbers, once there are enough of them */}
        {numbers.length > 0 && (
          <section aria-label="Usage" className="border-t border-line bg-surface">
            <dl className="mx-auto grid max-w-page grid-cols-1 gap-8 px-4 py-14 sm:grid-cols-3 sm:px-6">
              {numbers.map((n) => (
                <div key={n.label}>
                  <dt className="text-sm text-ink-2">{n.label}</dt>
                  <dd className="mt-1 font-display text-4xl text-ink tabular-nums">{n.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* What's free and what costs */}
        <section aria-labelledby="pricing" className="border-t border-line">
          <div className="mx-auto max-w-page px-4 py-20 sm:px-6">
            <SectionHeading id="pricing" title="Free where it matters. Pay only for AI." body="Building and downloading your resume never costs anything. AI actions use tokens you buy once." />
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <div className="rounded-card border border-line bg-surface p-6 shadow-card sm:p-8">
                <h3 className="text-lg font-semibold text-ink">Always free</h3>
                <ul className="mt-5 space-y-3">
                  {FREE.map((item) => (
                    <li key={item} className="flex gap-3 text-ink-2"><CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-card border border-line bg-surface p-6 shadow-card sm:p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-lg font-semibold text-ink">AI tools, pay as you go</h3>
                  <a href="/pricing" className="text-sm text-accent hover:text-accent-hover hover:underline underline-offset-4">See prices</a>
                </div>
                <ul className="mt-5 space-y-3">
                  {PAID.map((item) => (
                    <li key={item} className="flex gap-3 text-ink-2"><CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section aria-labelledby="features" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-page px-4 py-20 sm:px-6">
            <SectionHeading id="features" title="What you get" />
            <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <li key={f.title}>
                  <f.icon className="h-6 w-6 text-ink-2" aria-hidden="true" />
                  <h3 className="mt-3 text-base font-semibold text-ink">{f.title}</h3>
                  <p className="mt-1.5 text-ink-2">{f.body}</p>
                </li>
              ))}
              <li>
                <a href="/features" className="inline-flex items-center gap-1.5 text-accent hover:text-accent-hover hover:underline underline-offset-4">
                  All features <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </section>

        {/* Feedback for tokens */}
        <section aria-labelledby="feedback" className="border-t border-line">
          <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
            <div className="flex flex-col gap-6 rounded-panel border border-line bg-surface p-6 shadow-card sm:p-10 md:flex-row md:items-center md:justify-between">
              <div className="flex gap-4">
                <BugAntIcon className="mt-1 h-6 w-6 shrink-0 text-ink-2" aria-hidden="true" />
                <div>
                  <h2 id="feedback" className="text-xl font-semibold text-ink">Found a bug or missing a feature?</h2>
                  <p className="mt-2 max-w-xl text-ink-2">Tell us. If we act on your report or idea, we add free AI tokens to your account, usually within 48 hours.</p>
                </div>
              </div>
              <Button to={isAuthenticated ? USER_ROUTES.FEEDBACK : PUBLIC_ROUTES.CONTACT_US} className="shrink-0">
                {isAuthenticated ? 'Send feedback' : 'Contact us'}
              </Button>
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section aria-labelledby="start" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-page px-4 py-20 text-center sm:px-6">
            <h2 id="start" className="font-display text-3xl font-normal tracking-tight text-ink sm:text-5xl">Your next application starts here</h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-ink-2">Free to start. No card, no subscription.</p>
            <div className="mt-8 flex justify-center">
              <Button to={startTo} variant="primary" size="lg" iconRight={ArrowRightIcon}>
                {isAuthenticated ? 'Go to my resumes' : 'Build my resume'}
              </Button>
            </div>
            {!isAuthenticated && (
              <p className="mt-4 text-sm text-ink-3">
                Already have an account? <Link to={PUBLIC_ROUTES.LOGIN} className="text-accent hover:underline underline-offset-4">Log in</Link>
              </p>
            )}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default HomePage;
