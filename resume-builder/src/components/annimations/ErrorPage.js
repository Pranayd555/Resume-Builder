import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { SUPPORT_EMAIL } from '../../constants/brand';
import PublicHeader from '../public/PublicHeader';
import NightBackdrop from '../public/NightBackdrop';
import { Button } from '../ui';

// Friendlier copy for the error codes routes pass in (see App.js).
const ERROR_COPY = {
  'Network Timeout': {
    title: 'Connection timed out',
    subtitle: "We couldn't reach our server. Check your internet connection and try again.",
  },
};

const ErrorPage = ({
  errorCode,
  code = 'Error',
  title = ERROR_COPY[errorCode]?.title || 'Something went wrong',
  subtitle = ERROR_COPY[errorCode]?.subtitle || 'Something went wrong on our side. Please try again, or go back to the home page.',
  showLoginButton = true,
  showBackButton = true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  // Get error details from navigation state
  // Raw error text from API calls isn't shown to users; the page keeps to plain language.
  const { from } = location.state || {};

  const handleLogin = () => {
    navigate('/login');
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main id="main" className="relative flex flex-1 items-center justify-center overflow-hidden bg-night px-4 py-20 text-night-ink sm:px-6">
        <NightBackdrop />
        <div className="relative w-full max-w-xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-night-ink-2">{code}</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[3.25rem]">
            {from === 'dashboard' ? "We couldn't load your resumes" : title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-night-ink-2">
            {subtitle}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button variant="highlight" onClick={handleGoHome} className="w-full sm:w-auto">
              Go to home
            </Button>
            {showBackButton && (
              <Button variant="outline-night" icon={ArrowLeftIcon} onClick={handleGoBack} className="w-full sm:w-auto">
                Go back
              </Button>
            )}
            {showLoginButton && !isAuthenticated && (
              <Button variant="outline-night" onClick={handleLogin} className="w-full sm:w-auto">
                Log in
              </Button>
            )}
          </div>

          <p className="mt-10 text-sm text-night-ink-2">
            If the problem continues, email <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-highlight underline-offset-4 hover:underline">{SUPPORT_EMAIL}</a>.
          </p>
        </div>
      </main>
    </div>
  );
};

export default ErrorPage;
