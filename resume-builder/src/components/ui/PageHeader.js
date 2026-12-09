import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import cx from './cx';

// Title row at the top of a signed-in page: optional back link, a mono
// eyebrow ("Account", "AI tokens"), the title, one line of description, and
// actions on the right (one primary at most). Same type as the editor title.
export default function PageHeader({ eyebrow, title, description, actions, back, className }) {
  return (
    <div className={cx('mb-8', className)}>
      {back && (
        <Link
          to={back.to}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-2 transition-colors duration-150 ease-out hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          {back.label || 'Back'}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="mb-2 font-mono text-xs uppercase tracking-[0.14em] text-ink-3">{eyebrow}</p>}
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.4rem] sm:leading-[1.1]">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm text-ink-2 sm:text-base">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
