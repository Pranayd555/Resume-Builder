import React from 'react';
import cx from './cx';

// A single number with a label. No icon tiles, no gradients: the number is
// the content.
export default function StatCard({ label, value, hint, className }) {
  return (
    <div className={cx('rounded-card border border-line bg-surface p-4 sm:p-5 shadow-card', className)}>
      <p className="text-sm text-ink-2">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}
