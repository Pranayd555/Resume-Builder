import React, { useState, useEffect, useRef } from 'react';
import { authAPI } from '../services/api';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { Button, Modal, cx } from './ui';

function EmailVerification({ 
  isOpen = true,
  onClose,
  email, 
  onVerificationSuccess, 
  onSkip, 
  type = 'registration',
  showSkip = false 
}) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  // Separate from success, which means the email is verified.
  const [codeResent, setCodeResent] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60); // 60 seconds
  const [canResend, setCanResend] = useState(false);
  const [isResending, setIsResending] = useState(false);
  
  const inputRefs = useRef([]);
  const timerRef = useRef(null);

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [timeLeft]);

  // Auto-focus first input
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleOtpChange = (index, value) => {
    // Only allow numbers
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError('');

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all fields are filled
    if (newOtp.every(digit => digit !== '') && newOtp.join('').length === 6) {
      handleVerifyOtp(newOtp.join(''));
    }
  };

  const handleKeyDown = (index, e) => {
    // Handle backspace
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];
    
    for (let i = 0; i < pastedData.length && i < 6; i++) {
      newOtp[i] = pastedData[i];
    }
    
    setOtp(newOtp);
    setError('');

    // Focus the next empty input or the last one
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();

    // Auto-submit if complete
    if (pastedData.length === 6) {
      handleVerifyOtp(pastedData);
    }
  };

  const handleVerifyOtp = async (otpCode = null) => {
    const otpToVerify = otpCode || otp.join('');
    
    if (otpToVerify.length !== 6) {
      setError('Please enter a complete 6-digit code');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await authAPI.verifyEmail(otpToVerify);
      
      if (response.success) {
        setSuccess(true);
        setTimeout(() => {
          onVerificationSuccess && onVerificationSuccess();
        }, 1500);
      } else {
        setError(response.error || 'Invalid verification code');
        // Clear OTP on error
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Verification failed. Please try again.');
      // Clear OTP on error
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setIsResending(true);
    setError('');

    try {
      const response = await authAPI.resendOtp();
      
      if (response.success) {
        setTimeLeft(60); // Reset timer to 60 seconds
        setCanResend(false);
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
        // Show success message briefly
        setCodeResent(true);
        setTimeout(() => setCodeResent(false), 4000);
      } else {
        setError(response.error || 'Failed to resend verification code');
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to resend verification code');
    } finally {
      setIsResending(false);
    }
  };

  // Don't render if modal is not open
  if (!isOpen) return null;

  if (success && !isLoading) {
    return (
      <Modal open onClose={onClose} dismissible={false} size="sm">
        <div className="py-6 text-center" role="status">
          <CheckCircleIcon className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-ink">
            Email verified
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            {type === 'registration'
              ? 'Your account is now active.'
              : type === 'profile-verification'
              ? 'Your email is verified.'
              : 'Your email has been updated and verified.'
            }
          </p>
        </div>
      </Modal>
    );
  }

  const otpComplete = otp.join('').length === 6;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={false}
      title="Verify your email"
      size="md"
      footer={(
        <>
          {showSkip && (
            <Button variant="ghost" onClick={onSkip}>
              Skip for now
            </Button>
          )}
          <Button
            variant="brand"
            onClick={() => handleVerifyOtp()}
            disabled={!otpComplete}
            loading={isLoading}
          >
            {isLoading ? 'Verifying' : 'Verify email'}
          </Button>
        </>
      )}
    >
      <p className="text-sm text-ink-2">
        We sent a 6-digit code to <span className="font-medium text-ink break-all">{email}</span>.
      </p>

      {/* Error Message */}
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger" role="alert">
          <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Success Message (for resend) */}
      {codeResent && (
        <div className="mt-4 flex items-start gap-2 rounded-control bg-success-soft px-3 py-2.5 text-sm text-success" role="status">
          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>We sent a new code.</span>
        </div>
      )}

      {/* OTP Input */}
      <div className="mt-6" role="group" aria-labelledby="email-otp-label">
        <p id="email-otp-label" className="mb-3 text-center text-sm font-medium text-ink">
          Verification code
        </p>
        <div className="flex justify-center gap-2 sm:gap-3">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength="1"
              value={digit}
              onChange={(e) => handleOtpChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              aria-label={`Digit ${index + 1} of 6`}
              aria-invalid={error ? true : undefined}
              className={cx(
                'h-11 w-10 rounded-control border bg-surface text-center font-mono text-lg font-medium tabular-nums text-ink shadow-card sm:h-12 sm:w-12 sm:text-xl',
                'transition-colors duration-150 ease-out focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25',
                'disabled:bg-raised disabled:text-ink-3',
                error ? 'border-danger' : 'border-line-strong'
              )}
              disabled={isLoading}
            />
          ))}
        </div>
      </div>

      {/* Timer and Resend */}
      <div className="mt-5 flex justify-center">
        {!canResend ? (
          <p className="flex items-center gap-1.5 text-sm text-ink-3">
            <ClockIcon className="h-4 w-4" aria-hidden="true" />
            <span>
              Resend code in <span className="font-mono tabular-nums">{formatTime(timeLeft)}</span>
            </span>
          </p>
        ) : (
          <Button
            variant="link"
            className="text-sm"
            onClick={handleResendOtp}
            disabled={isResending}
            loading={isResending}
          >
            {isResending ? 'Sending' : 'Send a new code'}
          </Button>
        )}
      </div>
    </Modal>
  );
}

export default EmailVerification;
