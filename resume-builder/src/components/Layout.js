import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header';
import RouteSeo from './RouteSeo';
import { PUBLIC_ROUTES } from '../constants/routes';

// Public pages use the warm "paper" neutrals; the signed-in app stays
// graphite (see src/styles/tokens.css and docs/DESIGN.md).
const PAPER_ROUTES = new Set(Object.values(PUBLIC_ROUTES));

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
  
  const paper = notFound || PAPER_ROUTES.has(location.pathname);
  // Public pages render their own PublicHeader, so the app header never shows there.
  const shouldShowHeader = !paper && !routesWithoutHeader.includes(location.pathname);

  useEffect(() => {
    document.body.classList.toggle('paper', paper);
  }, [paper]);

  return (
    <>
      <RouteSeo notFound={notFound} />
      {shouldShowHeader && <Header />}
      {children}
    </>
  );
};

export default Layout; 