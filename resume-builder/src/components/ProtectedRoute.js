import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import RouteLoader from './annimations/RouteLoader';
import PublicHeader from './public/PublicHeader';
import NightBackdrop from './public/NightBackdrop';
import { Button } from './ui';

// Role hierarchy and permissions
export const ROLES = {
  USER: 'user',
  ADMIN: 'admin'
};

export const ROLE_HIERARCHY = {
  [ROLES.USER]: 0,
  [ROLES.ADMIN]: 1
};

// Route categories for better organization
export const ROUTE_CATEGORIES = {
  PUBLIC: 'public',
  AUTH: 'auth',
  USER: 'user',
  ADMIN: 'admin'
};

const ProtectedRoute = ({ children, requireAuth = true, requireRole = null, redirectTo = '/' }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  // Quick sign-in check on page load: a plain spinner, not the wait animation
  if (isLoading) {
    return <RouteLoader label="Checking your sign-in" />;
  }

  // If auth is required and user is not authenticated, redirect to login
  if (requireAuth && !isAuthenticated) {
    return (
      <Navigate 
        to={redirectTo} 
        state={{ from: location }} 
        replace 
      />
    );
  }

  // If auth is not required but user is authenticated, redirect to appropriate dashboard
  if (!requireAuth && isAuthenticated) {
    const dashboardRoute = user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';
    return <Navigate to={dashboardRoute} replace />;
  }

  // Check role requirements if specified
  if (requireRole && isAuthenticated) {
    const hasRequiredRole = ROLE_HIERARCHY[user?.role] >= ROLE_HIERARCHY[requireRole];

    if (!hasRequiredRole) {
      return (
        <Navigate 
          to="/unauthorized" 
          state={{ 
            from: location, 
            requiredRole: requireRole,
            currentRole: user?.role
          }} 
          replace 
        />
      );
    }
  }

  // Render the protected content
  return children;
};

// Higher-order component version
export const withProtectedRoute = (Component, options = {}) => {
  return function ProtectedComponent(props) {
    return (
      <ProtectedRoute {...options}>
        <Component {...props} />
      </ProtectedRoute>
    );
  };
};


// Role-based protection with enhanced features
export const RoleProtectedRoute = ({ 
  children, 
  requiredRole = ROLES.USER, 
  redirectTo = '/unauthorized',
  fallbackRoute = null,
  allowHigherRoles = true
}) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  // Show loading spinner while auth status is being determined
  if (isLoading) {
    return <RouteLoader label="Checking your sign-in" />;
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return (
      <Navigate 
        to="/login" 
        state={{ from: location }} 
        replace 
      />
    );
  }

  // Check role requirements
  const hasRequiredRole = allowHigherRoles 
    ? ROLE_HIERARCHY[user?.role] >= ROLE_HIERARCHY[requiredRole]
    : user?.role === requiredRole;

  if (!hasRequiredRole) {
    // If fallback route is provided and user has a valid role, redirect there
    if (fallbackRoute && user?.role) {
      return <Navigate to={fallbackRoute} replace />;
    }
    
    return (
      <Navigate 
        to={redirectTo} 
        state={{ 
          from: location, 
          requiredRole,
          currentRole: user?.role
        }} 
        replace 
      />
    );
  }

  // Render the protected content
  return children;
};

// Unauthorized page component
export const UnauthorizedPage = () => {
  const location = useLocation();
  const { user } = useAuth();
  const { requiredRole } = location.state || {};

  const getDashboardRoute = () => {
    if (user?.role === ROLES.ADMIN) {
      return '/admin/dashboard';
    }
    return '/dashboard';
  };


  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main id="main" className="relative flex flex-1 items-center justify-center overflow-hidden bg-night px-4 py-20 text-night-ink sm:px-6">
        <NightBackdrop />
        <div className="relative w-full max-w-xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-night-ink-2">403 · No access</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[3.25rem]">This page isn't available</h1>
          <p className="mt-5 text-lg leading-relaxed text-night-ink-2">
            {requiredRole === ROLES.ADMIN
              ? 'This page is only for administrators.'
              : "Your account doesn't have access to this page."}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button variant="highlight" to={getDashboardRoute()} className="w-full sm:w-auto">
              Go to your dashboard
            </Button>
            <Button variant="outline-night" onClick={() => window.history.back()} className="w-full sm:w-auto">
              Go back
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProtectedRoute; 