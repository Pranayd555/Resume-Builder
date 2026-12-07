import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { useAuth } from '../../contexts/AuthContext';
import { validators } from '../../models/dataModels';
import { Button, Field, Input } from '../ui';
import AuthShell, { FormError, PasswordInput, SocialAuth } from './AuthShell';

function Register() {
  const navigate = useNavigate();
  const { register, isLoading, error } = useAuth();
  useRouteScrollToTop();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false,
  });

  const [validationErrors, setValidationErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Clear validation error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const validateForm = () => {
    const validation = validators.validateRegistration(formData);

    // Add terms agreement validation
    if (!formData.agreeToTerms) {
      validation.errors.agreeToTerms = 'You must agree to the terms and conditions';
      validation.isValid = false;
    }

    setValidationErrors(validation.errors);
    return validation.isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const result = await register(formData);

    if (result.success) {
      // Always navigate to dashboard page
      navigate('/dashboard', {
        state: {
          requiresEmailVerification: result.requiresEmailVerification,
          email: formData.email
        }
      });
    }
  };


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
    };
  };

  const passwordStrengthInfo = passwordStrength(formData.password);

  // Email verification modal is now handled on the resume-list page

  return (
    <AuthShell
      title="Create your account"
      description="Free to use. You get 5 AI tokens to start."
      footer={<>Already have an account? <Link to="/login" className="font-medium text-accent hover:underline underline-offset-4">Log in</Link></>}
    >
      <FormError>{error}</FormError>

      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" error={validationErrors.firstName}>
            <Input id="register-firstName" name="firstName" autoComplete="given-name" value={formData.firstName} onChange={handleInputChange} required />
          </Field>
          <Field label="Last name" error={validationErrors.lastName}>
            <Input id="register-lastName" name="lastName" autoComplete="family-name" value={formData.lastName} onChange={handleInputChange} required />
          </Field>
        </div>

        <Field label="Email" error={validationErrors.email}>
          <Input id="register-email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleInputChange} required />
        </Field>

        <div>
          <Field label="Password" hint="At least 8 characters." error={validationErrors.password}>
            <PasswordInput id="register-password" name="password" autoComplete="new-password" value={formData.password} onChange={handleInputChange} required />
          </Field>
          {formData.password && (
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

        <Field label="Confirm password" error={validationErrors.confirmPassword}>
          <PasswordInput id="register-confirmPassword" name="confirmPassword" autoComplete="new-password" value={formData.confirmPassword} onChange={handleInputChange} required />
        </Field>

        <div>
          <div className="flex items-start gap-3">
            <input
              id="register-agreeToTerms"
              type="checkbox"
              name="agreeToTerms"
              checked={formData.agreeToTerms}
              onChange={handleInputChange}
              aria-invalid={validationErrors.agreeToTerms ? true : undefined}
              aria-describedby={validationErrors.agreeToTerms ? 'register-agreeToTerms-error' : undefined}
              className="mt-0.5 h-4 w-4 cursor-pointer rounded border-line-strong bg-surface text-accent focus:ring-accent/30"
            />
            <label htmlFor="register-agreeToTerms" className="text-sm text-ink-2">
              I agree to the{' '}
              <Link to="/terms-conditions" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline underline-offset-4">Terms</Link>
              {' '}and{' '}
              <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline underline-offset-4">Privacy policy</Link>
            </label>
          </div>
          {validationErrors.agreeToTerms && (
            <p id="register-agreeToTerms-error" role="alert" className="mt-1.5 text-xs text-danger">{validationErrors.agreeToTerms}</p>
          )}
        </div>

        <Button type="submit" variant="primary" size="lg" loading={isLoading} className="w-full">
          {isLoading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <SocialAuth verb="Sign up" />
    </AuthShell>
  );
}

export default Register;