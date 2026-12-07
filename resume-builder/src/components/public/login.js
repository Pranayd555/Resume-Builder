import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { useAuth } from '../../contexts/AuthContext';
import { validators } from '../../models/dataModels';
import ForgotPassword from './forgotPassword';
import { Button, Field, Input } from '../ui';
import AuthShell, { FormError, PasswordInput, SocialAuth } from './AuthShell';

function Login({ isAdminLogin = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading, error } = useAuth();
  useRouteScrollToTop();

  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState(false);

  const openForgotPasswordModal = () => {
    setIsForgotPasswordModalOpen(true);
  };

  const closeForgotPasswordModal = () => {
    setIsForgotPasswordModalOpen(false);
  };

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [validationErrors, setValidationErrors] = useState({});

  // Get the redirect path from navigation state
  const from = location.state?.from?.pathname || (isAdminLogin ? '/admin/dashboard' : '/dashboard');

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
    const validation = validators.validateLogin(formData);
    setValidationErrors(validation.errors);
    return validation.isValid;
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const result = await login(formData);

    if (result.success) {
      navigate(from, { replace: true });
    }
  };

  return (
    <AuthShell
      title={isAdminLogin ? 'Admin sign in' : 'Welcome back'}
      description={isAdminLogin ? 'Sign in to the admin dashboard.' : 'Sign in to keep working on your resume.'}
      footer={!isAdminLogin && (
        <>Don't have an account? <Link to="/register" className="font-medium text-accent hover:underline underline-offset-4">Create one</Link></>
      )}
    >
      <FormError>{error}</FormError>

      <form noValidate onSubmit={handleLogin} className="space-y-5">
        <Field label="Email" error={validationErrors.email}>
          <Input id="login-email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleInputChange} required />
        </Field>

        <div>
          <Field label="Password" error={validationErrors.password}>
            <PasswordInput id="login-password" name="password" autoComplete="current-password" value={formData.password} onChange={handleInputChange} required />
          </Field>
          <div className="mt-2 text-right">
            <button type="button" onClick={openForgotPasswordModal} className="text-sm text-accent hover:text-accent-hover hover:underline underline-offset-4">
              Forgot password?
            </button>
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" loading={isLoading} className="w-full">
          {isLoading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {!isAdminLogin && <SocialAuth verb="Sign in" />}

      <ForgotPassword
        isOpen={isForgotPasswordModalOpen}
        closeModal={closeForgotPasswordModal}
      />
    </AuthShell>
  );
}

export default Login;
