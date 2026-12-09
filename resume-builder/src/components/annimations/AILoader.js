import React from 'react';

// Shown while an AI request runs. We can't know how far along the request is,
// so there is no percentage: a quiet spinner and an honest time estimate.
const AILoader = ({
  title = 'Working on it',
  subtitle = 'This usually takes 10 to 30 seconds.',
  compact = false
}) => (
  <div
    role="status"
    aria-live="polite"
    className={`flex flex-col items-center justify-center text-center w-full ${compact ? 'p-3' : 'p-6 sm:p-8'}`}
  >
    <span
      aria-hidden="true"
      className={`${compact ? 'h-6 w-6 mb-3' : 'h-8 w-8 mb-4'} rounded-full border-2 border-line-strong border-t-accent animate-spin motion-reduce:animate-none`}
    />
    <h2 className={`font-semibold text-ink mb-1 ${compact ? 'text-base' : 'text-lg'}`}>
      {title}
    </h2>
    <p className={`text-ink-2 ${compact ? 'text-xs max-w-xs' : 'text-sm max-w-sm'}`}>
      {subtitle}
    </p>
  </div>
);

export default AILoader;
