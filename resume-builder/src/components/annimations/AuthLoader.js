import React, { Suspense, lazy } from 'react';

// The Lottie player and its animation are ~750 KB, so they are loaded on
// demand instead of shipping in the main bundle (which every page, including
// the homepage, downloads). A plain CSS ring shows until they arrive, and
// stays if they fail to load.
const LottieAnimation = lazy(() =>
  Promise.all([import('lottie-react'), import('../../assets/meditation_loader.json')])
    .then(([lottie, data]) => ({
      default: (props) => <lottie.default animationData={data.default} {...props} />
    }))
    .catch(() => ({ default: Spinner }))
);

function Spinner() {
  return <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-[3px] border-line-strong border-t-accent motion-reduce:animate-none" />;
}

const AuthLoader = ({
  title = "Authenticating...",
  subtitle = "Please wait while we verify your credentials.",
  compact = false
}) => {
  return (
    <div className="flex items-center justify-center min-h-screen" role="status">
      <div className="flex flex-col items-center space-y-4">
        <div className={`${compact ? 'w-32 h-32 sm:w-40 sm:h-40' : 'w-48 h-48 sm:w-56 sm:h-56 md:w-64 md:h-64 lg:w-72 lg:h-72'} flex items-center justify-center`}>
          <Suspense fallback={<Spinner />}>
            <LottieAnimation
              loop
              autoplay
              style={{ width: '100%', height: '100%', maxWidth: '100%', maxHeight: '100%' }}
              rendererSettings={{ preserveAspectRatio: 'xMidYMid meet' }}
            />
          </Suspense>
        </div>

        <div className="text-center">
          <h3 className={`text-gray-900 dark:text-gray-200 mb-2 font-semibold ${compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl md:text-2xl lg:text-3xl'}`}>
            {title}
          </h3>
          <p className={`text-gray-600 dark:text-gray-400 ${compact ? 'text-sm sm:text-base' : 'text-sm sm:text-base md:text-lg lg:text-xl'} max-w-xs sm:max-w-md md:max-w-lg lg:max-w-xl mx-auto`}>
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLoader;
