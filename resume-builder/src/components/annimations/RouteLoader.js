import React from 'react';
import { Spinner } from '../ui';

// Quiet spinner for page changes and the sign-in check. These are usually
// over in a blink, so they get no animation or copy.
const RouteLoader = ({ label = 'Loading' }) => (
  <div className="flex min-h-screen items-center justify-center bg-canvas" role="status" aria-live="polite">
    <Spinner size="lg" className="text-ink-3" />
    <span className="sr-only">{label}</span>
  </div>
);

export default RouteLoader;
