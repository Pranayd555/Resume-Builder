import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header';
import RouteSeo from './RouteSeo';
import { PUBLIC_ROUTES } from '../constants/routes';

// Public pages render their own PublicHeader, so the app header never shows there.
const PUBLIC_PATHS = new Set(Object.values(PUBLIC_ROUTES));

// notFound: set on the catch-all route so unknown URLs get noindex.
const Layout = ({ children, notFound = false }) => {
  const location = useLocation();
  
  // Routes that should not show the header
  const routesWithoutHeader = [
    '/',
    '/login', 
    '/register', 
    '/privacy-policy', 
    '/unauthorized',
    '/terms-conditions',
    '/cancellation-refunds',
    '/shipping',
    '/contact-us',
    '/admin-login',
    '/admin/dashboard',
    '/admin/users',
    '/admin/resumes',
    '/admin/templates',
    '/admin/contacts',
    '/admin/feedback',
    '/admin/analytics',
    '/admin/email-test',
    '/admin/settings'
  ];
  
  const isPublic = notFound || PUBLIC_PATHS.has(location.pathname);
  const shouldShowHeader = !isPublic && !routesWithoutHeader.includes(location.pathname);

  // Every page in this layout, public or signed in, uses the "paper" theme:
  // warm paper in light mode, navy in dark mode (src/styles/tokens.css).
  // The admin area has its own layout and is not affected.
  useEffect(() => {
    document.body.classList.add('paper');
    return () => document.body.classList.remove('paper');
  }, []);

  return (
    <>
      <RouteSeo notFound={notFound} />
      {shouldShowHeader && <Header />}
      {children}
    </>
  );
};

export default Layout; 