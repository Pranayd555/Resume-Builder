import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bars3Icon, XMarkIcon, SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { useDarkMode } from '../../contexts/DarkModeContext';
import { PUBLIC_ROUTES, USER_ROUTES, ADMIN_ROUTES } from '../../constants/routes';
import { BRAND_NAME } from '../../constants/brand';
import { Button } from '../ui';

// Product pages are static HTML (marketing/build-static.js), so they use a
// plain <a> for a full page load.
const NAV = [
  { label: 'Templates', href: '/templates' },
  { label: 'ATS checker', href: '/ats-resume-checker' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'FAQ', href: '/faq' }
];

// `onNight`: for use on a night section (always the light-on-dark logo).
export function BrandMark({ className = '', onNight = false }) {
  const { isDarkMode } = useDarkMode();
  const darkLogo = onNight || isDarkMode;
  return (
    <Link to={PUBLIC_ROUTES.HOME} className={`inline-flex items-center gap-2.5 rounded-control ${className}`}>
      <img
        src={darkLogo ? '/resume-builder-logo-192-dark.png' : '/resume-builder-logo-192-light.png'}
        width="28"
        height="28"
        alt=""
        className="h-7 w-7 rounded-md"
      />
      <span className={`text-[15px] font-semibold tracking-tight ${onNight ? "text-night-ink" : "text-ink"}`}>{BRAND_NAME}</span>
    </Link>
  );
}

export function ThemeToggle() {
  const { isDarkMode, toggleDarkMode } = useDarkMode();
  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      className="inline-flex h-9 w-9 items-center justify-center rounded-control text-ink-2 hover:bg-raised hover:text-ink transition-colors duration-150 ease-out"
      aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDarkMode ? <SunIcon className="h-5 w-5" aria-hidden="true" /> : <MoonIcon className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
}

// Header for every signed-out page. `minimal` (login, register) shows only
// the brand and theme toggle.
export default function PublicHeader({ minimal = false }) {
  const { isAuthenticated, user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const dashboard = user?.role === 'admin' ? ADMIN_ROUTES.DASHBOARD : USER_ROUTES.DASHBOARD;

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:shadow-pop">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-4 sm:px-6">
        <BrandMark />

        {!minimal && (
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="rounded-control px-3 py-2 text-sm text-ink-2 hover:text-ink hover:bg-raised transition-colors duration-150 ease-out">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {!minimal && (
            isAuthenticated ? (
              <Button to={dashboard} variant="brand" size="sm" className="hidden sm:inline-flex">Dashboard</Button>
            ) : (
              <>
                <Button to={PUBLIC_ROUTES.LOGIN} variant="ghost" size="sm" className="hidden sm:inline-flex">Log in</Button>
                <Button to={PUBLIC_ROUTES.REGISTER} variant="brand" size="sm" className="hidden sm:inline-flex">Sign up free</Button>
              </>
            )
          )}
          {!minimal && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-control text-ink-2 hover:bg-raised hover:text-ink md:hidden"
              aria-expanded={open}
              aria-controls="public-mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
            >
              {open ? <XMarkIcon className="h-5 w-5" aria-hidden="true" /> : <Bars3Icon className="h-5 w-5" aria-hidden="true" />}
            </button>
          )}
        </div>
      </div>

      {!minimal && open && (
        <nav id="public-mobile-menu" aria-label="Main" className="border-t border-line bg-canvas md:hidden">
          <ul className="mx-auto max-w-page px-4 py-2">
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="block rounded-control px-2 py-3 text-base text-ink hover:bg-raised">{item.label}</a>
              </li>
            ))}
          </ul>
          <div className="mx-auto flex max-w-page gap-2 border-t border-line px-4 py-3">
            {isAuthenticated ? (
              <Button to={dashboard} variant="brand" className="flex-1">Dashboard</Button>
            ) : (
              <>
                <Button to={PUBLIC_ROUTES.LOGIN} className="flex-1">Log in</Button>
                <Button to={PUBLIC_ROUTES.REGISTER} variant="brand" className="flex-1">Sign up free</Button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
