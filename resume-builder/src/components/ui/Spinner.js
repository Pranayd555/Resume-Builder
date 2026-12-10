import React from 'react';
import cx from './cx';

// Small indeterminate spinner. Decorative: pair it with visible text.
export default function Spinner({ className, size = 'md' }) {
  const dims = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';
  return (
    <span
      aria-hidden="true"
      className={cx(
        'inline-block shrink-0 rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none',
        dims,
        className
      )}
    />
  );
}
