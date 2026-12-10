import React from 'react';
import cx from './cx';

// Surface for grouped content. padding: none | sm | md | lg.
// `interactive` adds a hover state for cards that are links or buttons.
const pads = { none: '', sm: 'p-4', md: 'p-5 sm:p-6', lg: 'p-6 sm:p-8' };

export default function Card({ as: Tag = 'div', padding = 'md', interactive = false, className, children, ...rest }) {
  return (
    <Tag
      className={cx(
        'bg-surface border border-line rounded-card shadow-card',
        pads[padding],
        interactive && 'transition-colors duration-150 ease-out hover:border-line-strong hover:bg-raised/40',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
