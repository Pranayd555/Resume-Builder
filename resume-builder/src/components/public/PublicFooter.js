import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { PUBLIC_ROUTES, USER_ROUTES, ADMIN_ROUTES } from '../../constants/routes';
import { SUPPORT_EMAIL } from '../../constants/brand';
import { BrandMark } from './PublicHeader';

// Real links so crawlers can follow them. Product pages are static HTML
// (marketing/build-static.js), so they use plain <a> for a full page load.
const link = 'text-ink-2 hover:text-ink transition-colors duration-150 ease-out';

function Column({ id, title, children }) {
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="text-sm font-medium text-ink">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">{children}</ul>
    </nav>
  );
}

export default function PublicFooter() {
  const { isAuthenticated, user } = useAuth();
  const dashboard = user?.role === 'admin' ? ADMIN_ROUTES.DASHBOARD : USER_ROUTES.DASHBOARD;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto max-w-page px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          <div className="col-span-2">
            <BrandMark />
            <p className="mt-3 max-w-xs text-sm text-ink-2">
              Free resume templates and PDF downloads, with pay-per-use AI tools and no subscription.
            </p>
            <a href={`mailto:${SUPPORT_EMAIL}`} className={`mt-3 inline-block text-sm ${link}`}>{SUPPORT_EMAIL}</a>
          </div>

          <Column id="footer-product" title="Product">
            <li><a href="/features" className={link}>Features</a></li>
            <li><a href="/templates" className={link}>Resume templates</a></li>
            <li><a href="/ats-resume-checker" className={link}>ATS resume checker</a></li>
            <li><a href="/import-resume" className={link}>Import a resume</a></li>
            <li><a href="/pricing" className={link}>Pricing</a></li>
            <li><Link to={PUBLIC_ROUTES.BYOK} className={link}>Use your own AI key</Link></li>
          </Column>

          <Column id="footer-help" title="Help">
            <li><a href="/resume-builder-for-freshers" className={link}>Resume for freshers</a></li>
            <li><a href="/faq" className={link}>FAQ</a></li>
            <li><a href="/about" className={link}>About</a></li>
            <li><Link to={PUBLIC_ROUTES.CONTACT_US} className={link}>Contact us</Link></li>
            <li>
              {isAuthenticated
                ? <Link to={dashboard} className={link}>Dashboard</Link>
                : <Link to={PUBLIC_ROUTES.LOGIN} className={link}>Log in</Link>}
            </li>
          </Column>

          <Column id="footer-legal" title="Legal">
            <li><Link to={PUBLIC_ROUTES.PRIVACY_POLICY} className={link}>Privacy policy</Link></li>
            <li><Link to={PUBLIC_ROUTES.TERMS_CONDITIONS} className={link}>Terms and conditions</Link></li>
            <li><Link to={PUBLIC_ROUTES.CANCELLATION_REFUNDS} className={link}>Cancellation and refunds</Link></li>
            <li><Link to={PUBLIC_ROUTES.SHIPPING} className={link}>Shipping and delivery</Link></li>
          </Column>
        </div>
        <p className="mt-10 border-t border-line pt-6 text-sm text-ink-3">&copy; {year} Presmistique. All rights reserved.</p>
      </div>
    </footer>
  );
}
