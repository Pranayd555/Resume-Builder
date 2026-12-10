import React from 'react';
import WaitAnimation from './WaitAnimation';

// Shown while an AI request runs. We can't know how far along the request is,
// so there is no percentage: the wait animation and an honest time estimate.
const AILoader = ({
  title = 'Working on it',
  subtitle = 'This usually takes 10 to 30 seconds.',
  compact = false
}) => (
  <div
    role="status"
    aria-live="polite"
    className={`flex flex-col items-center justify-center text-center w-full ${compact ? 'p-3' : 'p-4 sm:p-6'}`}
  >
    <WaitAnimation className={compact ? 'h-24 w-24 mb-2' : 'h-36 w-36 mb-3'} />
    <h2 className={`font-semibold text-ink mb-1 ${compact ? 'text-base' : 'text-lg'}`}>
      {title}
    </h2>
    <p className={`text-ink-2 ${compact ? 'text-xs max-w-xs' : 'text-sm max-w-sm'}`}>
      {subtitle}
    </p>
  </div>
);

export default AILoader;
