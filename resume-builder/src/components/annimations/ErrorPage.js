import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { SUPPORT_EMAIL } from '../../constants/brand';
import PublicHeader from '../public/PublicHeader';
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
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="w-full max-w-xl text-center">
          <h1 className="font-display text-4xl font-semibold tracking-[-0.025em] text-ink sm:text-5xl">
            {from === 'dashboard' ? "We couldn't load your resumes" : title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-2">
            {subtitle}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button variant="primary" onClick={handleGoHome} className="w-full sm:w-auto">
              Go to home
            </Button>
            {showBackButton && (
              <Button icon={ArrowLeftIcon} onClick={handleGoBack} className="w-full sm:w-auto">
                Go back
              </Button>
            )}
            {showLoginButton && !isAuthenticated && (
              <Button variant="ghost" onClick={handleLogin} className="w-full sm:w-auto">
                Log in
              </Button>
            )}
          </div>

          <p className="mt-8 text-sm text-ink-3">
            If the problem continues, email <a href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline underline-offset-4">{SUPPORT_EMAIL}</a>.
          </p>
        </div>
      </main>
    </div>
  );
};

export default ErrorPage;
