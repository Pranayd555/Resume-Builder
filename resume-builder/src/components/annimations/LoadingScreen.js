import React from 'react';
import WaitAnimation from './WaitAnimation';

// Full-page wait while a page's data comes from the server (your resumes,
// a resume to edit or preview, templates, analytics, signing in).
const LoadingScreen = ({ title = 'Loading', subtitle, compact = false }) => (
  <div className="flex min-h-screen items-center justify-center bg-canvas px-4 pt-16" role="status" aria-live="polite">
    <div className="flex flex-col items-center text-center">
      <WaitAnimation className={compact ? 'h-32 w-32 sm:h-36 sm:w-36' : 'h-44 w-44 sm:h-56 sm:w-56'} />
      <h2 className="mt-2 text-lg font-semibold tracking-[-0.01em] text-ink sm:text-xl">{title}</h2>
      {subtitle && <p className="mt-1 max-w-sm text-sm text-ink-2">{subtitle}</p>}
    </div>
  </div>
);

export default LoadingScreen;
