import React, { forwardRef, useState } from 'react';
import { EyeIcon, EyeSlashIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { CheckIcon } from '@heroicons/react/20/solid';
import PublicHeader from './PublicHeader';
import NightBackdrop from './NightBackdrop';
import { Input } from '../ui';

const PROMISES = [
  'Free to build and download, no watermark',
  '5 free AI tokens when you sign up',
  'One-time token packs, no subscription'
];

// The night panel beside the form on large screens: the brand promise, what
// is free, and a sample ATS score, over the glowing-trails grid.
function AuthStage() {
  return (
    <aside aria-label="Why Presmistique" className="relative hidden w-[44%] max-w-[640px] shrink-0 overflow-hidden bg-night text-night-ink lg:flex">
      <NightBackdrop />
      <div className="relative flex w-full flex-col justify-between gap-12 p-12 xl:p-16">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-night-ink-2">Free AI resume builder</p>
          <p className="mt-4 text-4xl font-semibold leading-[1.06] tracking-[-0.035em] xl:text-[2.7rem]">
            A resume engineered to get you <span className="hl hl-on hl-solid text-night">shortlisted</span>.
          </p>
          <ul className="mt-8 space-y-3">
            {PROMISES.map((p) => (
              <li key={p} className="flex gap-3 text-night-ink-2">
                <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-highlight" aria-hidden="true" />
                <span className="text-night-ink">{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden="true" className="max-w-[280px] rounded-card border border-night-line bg-night-2 p-4 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.7)]">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-night-ink-2">
            <span>ATS match</span><span className="normal-case tracking-normal">sample</span>
          </div>
          <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">91<span className="ml-1 text-sm font-normal text-night-ink-2">/ 100</span></p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-night-line"><div className="h-full w-[91%] rounded-full bg-highlight" /></div>
        </div>
      </div>
    </aside>
  );
}

// Shared layout for login and register: minimal header, the night panel on
// large screens and one form card.
export default function AuthShell({ title, description, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader minimal />
      <main id="main" className="flex flex-1">
        <AuthStage />
        <div className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:py-16">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <h1 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.1rem]">{title}</h1>
              {description && <p className="mt-2 text-ink-2">{description}</p>}
            </div>
            <div className="rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8">
              {children}
            </div>
            {footer && <div className="mt-6 text-sm text-ink-2">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-5 flex gap-2 rounded-control border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger">
      <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

// Password input with a show/hide toggle. Works inside <Field>.
export const PasswordInput = forwardRef(function PasswordInput(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input ref={ref} type={show ? 'text' : 'password'} className="pr-10" {...props} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-control text-ink-3 hover:text-ink"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeSlashIcon className="h-5 w-5" aria-hidden="true" /> : <EyeIcon className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
});

const social = 'inline-flex h-10 w-full items-center justify-center gap-2 rounded-control border border-line-strong bg-surface text-sm font-medium text-ink shadow-card hover:bg-raised transition-colors duration-150 ease-out';

export function SocialAuth({ verb = 'Continue' }) {
  const api = process.env.REACT_APP_API_URL;
  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-xs text-ink-3">
        <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" className={social} onClick={() => { window.location.href = `${api}/auth/google`; }}>
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span><span className="sr-only">{verb} with </span>Google</span>
        </button>
        <button type="button" className={social} onClick={() => { window.location.href = `${api}/auth/linkedin`; }}>
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#0A66C2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
          <span><span className="sr-only">{verb} with </span>LinkedIn</span>
        </button>
      </div>
    </div>
  );
}
