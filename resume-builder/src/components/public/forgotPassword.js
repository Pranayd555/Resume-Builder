import { useState } from 'react';
import { authAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { Button, Field, Input, Modal } from '../ui';
import { PasswordInput } from './AuthShell';

const ForgotPassword = ({ isOpen, closeModal }) => {
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const passwordStrength = (password) => {
    if (!password) return { strength: 0, label: '' };

    let strength = 0;
    const checks = [
      password.length >= 8,
      /[a-z]/.test(password),
      /[A-Z]/.test(password),
      /[0-9]/.test(password),
      /[^A-Za-z0-9]/.test(password),
    ];

    strength = checks.filter(Boolean).length;

    const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-accent', 'bg-success'];

    return {
      strength,
      label: labels[strength - 1] || '',
      color: colors[strength - 1] || 'bg-line',
      percentage: (strength / 5) * 100,
    };
  };

  const passwordStrengthInfo = passwordStrength(newPassword);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'otp') setOtp(value);
    else if (name === 'newPassword') setNewPassword(value);
    else if (name === 'confirmPassword') setConfirmPassword(value);

    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const validateSendResetLinkForm = () => {
    let errors = {};
    let isValid = true;

    const emailRegex = /^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/;
    if (!email.trim()) {
      errors.email = 'Email is required';
      isValid = false;
    } else if (!emailRegex.test(email)) {
      errors.email = 'Please enter a valid email address';
      isValid = false;
    }

    setValidationErrors(errors);
    return isValid;
  };

  const validateResetPasswordForm = () => {
    let errors = {};
    let isValid = true;

    if (!otp.trim()) {
      errors.otp = 'OTP is required';
      isValid = false;
    }

    if (!newPassword) {
      errors.newPassword = 'New Password is required';
      isValid = false;
    } else if (newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters long';
      isValid = false;
    } else if (!/[a-z]/.test(newPassword)) {
      errors.newPassword = 'Password must contain at least one lowercase letter';
      isValid = false;
    } else if (!/[A-Z]/.test(newPassword)) {
      errors.newPassword = 'Password must contain at least one uppercase letter';
      isValid = false;
    } else if (!/[0-9]/.test(newPassword)) {
      errors.newPassword = 'Password must contain at least one number';
      isValid = false;
    } else if (!/[^A-Za-z0-9]/.test(newPassword)) {
      errors.newPassword = 'Password must contain at least one special character';
      isValid = false;
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirm New Password is required';
      isValid = false;
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }

    setValidationErrors(errors);
    return isValid;
  };

  const handleSendResetLink = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!validateSendResetLinkForm()) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await authAPI.forgotEmailVerification(email);
      setMessage(response.message + '. Please check your email for the OTP.');
      setOtpSent(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!validateResetPasswordForm()) {
      return;
    }

    setIsLoading(true);
    try {
      await authAPI.forgotPassword(email, otp, newPassword);
      toast.success('Password reset. Log in with your new password.');
      closeModal();
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset password. Please try again.');
      toast.error(err.response?.data?.error || 'Failed to reset password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const status = (
    <>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {message && <p role="status" className="text-sm text-success">{message}</p>}
    </>
  );

  return (
    <Modal
      open={isOpen}
      onClose={closeModal}
      size="sm"
      title="Reset your password"
      description={otpSent ? 'Enter the 6-digit code we emailed you and choose a new password.' : 'We will email you a 6-digit code.'}
    >
      {!otpSent ? (
        <form noValidate onSubmit={handleSendResetLink} className="space-y-4">
          <Field label="Email" error={validationErrors.email}>
            <Input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); handleInputChange(e); }}
            />
          </Field>
          {status}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button onClick={closeModal}>Cancel</Button>
            <Button type="submit" variant="primary" loading={isLoading}>Send code</Button>
          </div>
        </form>
      ) : (
        <form noValidate onSubmit={handleResetPassword} className="space-y-4">
          <Field label="Code" error={validationErrors.otp}>
            <Input
              type="text"
              id="otp"
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={handleInputChange}
              required
              maxLength="6"
              pattern="[0-9]{1,6}"
              onInput={(e) => { e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 6); }}
            />
          </Field>
          <div>
            <Field label="New password" hint="At least 8 characters." error={validationErrors.newPassword}>
              <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" value={newPassword} onChange={handleInputChange} required />
            </Field>
            {newPassword && (
              <div className="mt-2 flex items-center gap-3" aria-live="polite">
                <div className="flex flex-1 gap-1" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={`h-1 flex-1 rounded-full ${n <= passwordStrengthInfo.strength ? passwordStrengthInfo.color : 'bg-line'}`} />
                  ))}
                </div>
                <span className="text-xs text-ink-2">{passwordStrengthInfo.label}</span>
              </div>
            )}
          </div>
          <Field label="Confirm new password" error={validationErrors.confirmPassword}>
            <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" value={confirmPassword} onChange={handleInputChange} required />
          </Field>
          {status}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button onClick={closeModal}>Cancel</Button>
            <Button type="submit" variant="primary" loading={isLoading}>Reset password</Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default ForgotPassword;