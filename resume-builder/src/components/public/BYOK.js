import React, { useEffect } from 'react';
import {
  ShieldCheckIcon,
  LockClosedIcon,
  EyeSlashIcon,
  ServerIcon,
  ArrowTopRightOnSquareIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ComputerDesktopIcon,
  CircleStackIcon,
} from '@heroicons/react/24/outline';
import { useScrollToTop } from '../../hooks/useAutoScroll';
import InfoPage, { InfoSection } from './InfoPage';
import { Button, Card } from '../ui';

const AI_STUDIO_URL = 'https://aistudio.google.com/apikey';

/* Numbered step marker: a plain number. */
const StepNumber = ({ n }) => (
  <span className="w-6 flex-shrink-0 pt-px text-base font-semibold tabular-nums text-ink-3" aria-hidden="true">
    {n}.
  </span>
);

/* Inline code chip */
const Code = ({ children }) => (
  <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-xs text-ink">
    {children}
  </code>
);

/* Security pipeline diagram: bordered boxes joined by line arrows. */
const SecurityPipeline = () => {
  const nodes = [
    { icon: ComputerDesktopIcon, label: 'Your browser', sub: 'HTTPS / TLS 1.3' },
    { icon: LockClosedIcon, label: 'Our server', sub: 'AES-256-CBC + random IV' },
    { icon: CircleStackIcon, label: 'Database', sub: 'Only ciphertext stored' },
    { icon: EyeSlashIcon, label: 'Back to you', sub: '80% masked on display' },
  ];

  return (
    <div className="overflow-x-auto pb-1">
      <ol className="mx-auto flex w-fit min-w-max items-stretch">
        {nodes.map((node, i) => (
          <li key={node.label} className="flex items-center">
            <div className="flex w-32 flex-col items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-3 text-center">
              <node.icon className="h-5 w-5 text-ink-2" aria-hidden="true" />
              <p className="text-xs font-medium leading-tight text-ink">{node.label}</p>
              <p className="text-[11px] leading-tight text-ink-3">{node.sub}</p>
            </div>
            {i < nodes.length - 1 && (
              <svg className="mx-1 h-3 w-8 flex-shrink-0 text-line-strong" viewBox="0 0 32 12" fill="none" aria-hidden="true">
                <path d="M0 6h30M25 1l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
};

const linkClass = 'text-accent hover:underline underline-offset-4';

const BYOKGuide = () => {
  const { scrollToTop } = useScrollToTop();

  useEffect(() => {
    scrollToTop();
  },[scrollToTop]);

  const geminiSteps = [
    {
      title: 'Go to Google AI Studio',
      desc: (
        <>
          Visit{' '}
          <a
            href={AI_STUDIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${linkClass} inline-flex items-center gap-0.5`}
          >
            aistudio.google.com/apikey
            <ArrowTopRightOnSquareIcon className="h-3 w-3" aria-hidden="true" />
          </a>{' '}
          and sign in with your Google account.
        </>
      ),
    },
    {
      title: 'Create a new API key',
      desc: (
        <>
          Click <strong className="font-medium text-ink">"Create API key"</strong>, choose{' '}
          <strong className="font-medium text-ink">"Create API key in new project"</strong> (or select an
          existing project), then click <strong className="font-medium text-ink">"Create"</strong>.
        </>
      ),
    },
    {
      title: 'Copy your key',
      desc: (
        <>
          Your key will look like <Code>AIzaSy…</Code>. Click the copy icon next to it. Keep it safe — Google will not
          show it again in full after you leave the page.
        </>
      ),
    },
    {
      title: 'Paste it in Presmistique',
      desc: (
        <>
          Head to your <strong className="font-medium text-ink">Profile → API Key</strong> section, paste
          the key, and hit <strong className="font-medium text-ink">Save</strong>. That's it: AI features run on your key
          and don't use Presmistique tokens.
        </>
      ),
    },
  ];

  const securityPoints = [
    {
      icon: ShieldCheckIcon,
      title: 'Encrypted in transit',
      desc: 'Your key travels from your browser to our server over HTTPS/TLS, so it is never visible on the network.',
    },
    {
      icon: LockClosedIcon,
      title: 'AES-256 at rest',
      desc: 'We encrypt your key with AES-256-CBC and a unique random IV before persisting it. Only the ciphertext enters the database — never the raw key.',
    },
    {
      icon: EyeSlashIcon,
      title: 'Masked on display',
      desc: "When your key is sent back to the UI it's 80% masked (e.g. AIz**************kQ). You can confirm it's saved without exposing the full value.",
    },
    {
      icon: ServerIcon,
      title: 'Used only for your requests',
      desc: 'Your decrypted key is used exclusively to call the Gemini API on your behalf and is never logged, exported, or shared.',
    },
  ];

  const faqItems = [
    {
      q: 'Is the free Gemini API tier enough?',
      a: "For most people, yes. Google's free tier has daily request limits that comfortably cover normal resume work. If you hit a limit, wait for it to reset or switch to a paid Google plan.",
    },
    {
      q: 'Can I remove my key later?',
      a: 'Absolutely. Go to Profile → API Key and click "Remove Key". It is deleted from our database immediately.',
    },
    {
      q: 'What happens to my Presmistique tokens if I use BYOK?',
      a: 'Your existing tokens are preserved. BYOK simply bypasses the token system — the AI calls are charged to your own Google account instead.',
    },
    {
      q: 'Which Gemini model does Presmistique use?',
      a: 'A fast Gemini Flash-Lite model by default. With your own key you can choose a different Gemini model in your profile.',
    },
  ];

  return (
    <InfoPage
      eyebrow="AI tools"
      title="Use your own Gemini API key"
      intro="Plug in your own Gemini API key and use AI resume suggestions, ATS analysis and more without buying tokens. Google's free-tier limits apply."
      wide={false}
    >
      {/* How to get your Gemini key */}
      <InfoSection id="get-key" title="Step by step: get your Gemini API key">
        <ol className="space-y-5 pt-1">
          {geminiSteps.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <StepNumber n={i + 1} />
              <div className="flex-1">
                <p className="font-medium text-ink">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-2">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="pt-3">
          <Button href={AI_STUDIO_URL} target="_blank" rel="noopener noreferrer" iconRight={ArrowTopRightOnSquareIcon}>
            Open Google AI Studio
          </Button>
        </div>
      </InfoSection>

      {/* How we keep your key safe */}
      <InfoSection id="security" title="How we keep your key safe">
        <p>
          We treat your API key with the same care we'd want for our own. Here's exactly what happens under the hood.
        </p>

        <div className="rounded-card border border-line p-5">
          <h3 className="mb-4 text-center text-sm font-medium text-ink">Key lifecycle</h3>
          <SecurityPipeline />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {securityPoints.map((pt) => (
            <div key={pt.title} className="flex gap-3 rounded-card border border-line bg-surface p-4">
              <pt.icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-ink-2" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-ink">{pt.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{pt.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Technical details */}
        <div className="flex gap-3 rounded-card border border-line bg-raised p-4">
          <InformationCircleIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-ink-3" aria-hidden="true" />
          <div className="space-y-1.5 text-sm leading-relaxed text-ink-2">
            <p>
              <span className="font-medium text-ink">Encryption:</span> AES-256-CBC with a unique{' '}
              <Code>crypto.randomBytes(16)</Code> IV per encryption. Format stored:{' '}
              <Code>ivHex:ciphertext</Code>.
            </p>
            <p>
              <span className="font-medium text-ink">Validation:</span> Before decryption we check the
              pattern — malformed values are rejected, never decoded.
            </p>
            <p>
              <span className="font-medium text-ink">Display masking:</span> Only the first 3 and last 2
              characters are shown in the UI — the remaining characters are replaced with <Code>*</Code>.
            </p>
          </div>
        </div>
      </InfoSection>

      {/* Important notice */}
      <div className="my-2 flex gap-3 rounded-card border border-warning/30 bg-warning-soft p-4 text-warning">
        <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
        <div className="text-sm leading-relaxed">
          <p className="font-medium">Keep your API key private</p>
          <p className="mt-1">
            Never share your Gemini API key publicly or commit it to source control. If you believe your key has
            been compromised, revoke it immediately in{' '}
            <a
              href={AI_STUDIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              Google AI Studio
            </a>{' '}
            and generate a new one.
          </p>
        </div>
      </div>

      {/* FAQ */}
      <InfoSection id="faq" title="Frequently asked questions">
        <dl className="divide-y divide-line">
          {faqItems.map((item) => (
            <div key={item.q} className="py-4 first:pt-0 last:pb-0">
              <dt className="font-medium text-ink">{item.q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-ink-2">{item.a}</dd>
            </div>
          ))}
        </dl>
      </InfoSection>

      {/* CTA */}
      <Card padding="lg" className="mt-4 flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
        <div>
          <h2 className="text-lg font-semibold text-ink">Ready to add your key?</h2>
          <p className="mt-1 text-sm text-ink-2">
            Go to your profile and paste your Gemini API key to start using AI without tokens.
          </p>
        </div>
        <Button variant="brand" to="/profile" className="flex-shrink-0">
          Go to profile
        </Button>
      </Card>
    </InfoPage>
  );
};

export default BYOKGuide;
