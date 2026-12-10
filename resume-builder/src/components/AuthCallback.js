import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingScreen from './annimations/LoadingScreen';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { Button } from './ui';

function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginWithToken } = useAuth();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent multiple executions
    if (hasProcessed.current) {
      return;
    }

    const handleCallback = async () => {
      try {
        hasProcessed.current = true;
        const token = searchParams.get('token');
        const error = searchParams.get('error');

        if (error) {
          setError("We couldn't sign you in. Please try again.");
          setLoading(false);
          return;
        }

        if (token) {
          // Store the token and update auth context
          const result = await loginWithToken(token);
          if (result.success) {
            setLoading(false);
            navigate('/dashboard', { replace: true });
          } else {
            setError(result.error || "We couldn't sign you in. Please try again.");
            setLoading(false);
          }
        } else {
          setError('Sign-in was not completed. Please try again.');
          setLoading(false);
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        setError("We couldn't sign you in. Please try again.");
        setLoading(false);
      }
    };

    handleCallback();
  }, [loginWithToken, navigate, searchParams]); // Include all dependencies

  if (loading) {
    return (
      <LoadingScreen 
        title="Signing you in…"
        subtitle="This only takes a moment."
      />
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-panel border border-line bg-surface p-6 text-center shadow-card sm:p-8" role="alert">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
            <ExclamationTriangleIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-lg font-semibold text-ink">Sign-in didn't work</h1>
          <p className="mt-2 text-sm text-ink-2">{error}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button variant="brand" onClick={() => navigate('/login', { replace: true })}>Back to log in</Button>
            <Button variant="secondary" onClick={() => navigate('/')}>Home</Button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default AuthCallback; 