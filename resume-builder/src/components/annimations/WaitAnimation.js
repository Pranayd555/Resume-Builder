import React, { Suspense, lazy } from 'react';

// The animated figure shown while we wait on the server (loading a resume,
// an AI request, building a PDF). Page changes use the plain RouteLoader
// spinner instead, so the animation means "this takes a moment".
//
// The Lottie player and its animation are ~750 KB, so they load on demand
// instead of shipping in the main bundle. A plain ring shows until they
// arrive, and stays if they fail to load.
const LottieAnimation = lazy(() =>
  Promise.all([import('lottie-react'), import('../../assets/meditation_loader.json')])
    .then(([lottie, data]) => ({
      default: (props) => <lottie.default animationData={data.default} {...props} />
    }))
    .catch(() => ({ default: Ring }))
);

function Ring() {
  return <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-line-strong border-t-accent motion-reduce:animate-none" />;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function WaitAnimation({ className = 'h-40 w-40' }) {
  const still = prefersReducedMotion();
  return (
    <div aria-hidden="true" className={`flex shrink-0 items-center justify-center ${className}`}>
      <Suspense fallback={<Ring />}>
        <LottieAnimation
          loop={!still}
          autoplay={!still}
          style={{ width: '100%', height: '100%' }}
          rendererSettings={{ preserveAspectRatio: 'xMidYMid meet' }}
        />
      </Suspense>
    </div>
  );
}
