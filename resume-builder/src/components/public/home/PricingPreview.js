import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckIcon } from '@heroicons/react/20/solid';
import { paymentAPI } from '../../../services/api';
import { useAuth } from '../../../contexts/AuthContext';
import { PUBLIC_ROUTES, USER_ROUTES } from '../../../constants/routes';

// Token packs come from the API (backend/config/tokenPacks.js is the only
// place prices live), so this never shows a stale price.
const FREE = ['Every template', 'Up to 3 resumes', 'PDF download, no watermark', '5 AI tokens when you sign up'];

const perToken = (p) => (p.price / (p.tokens + (p.bonus || 0))).toFixed(2);

export default function PricingPreview() {
  const { isAuthenticated } = useAuth();
  const [packs, setPacks] = useState(null);

  useEffect(() => {
    let cancelled = false;
    paymentAPI.getConfig()
      .then((res) => { if (!cancelled && res?.success) setPacks(res.data.packs || []); })
      .catch(() => !cancelled && setPacks([]));
    return () => { cancelled = true; };
  }, []);

  const buyTo = isAuthenticated ? USER_ROUTES.PAYMENT : PUBLIC_ROUTES.REGISTER;

  return (
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <div className="rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">Free</p>
        <p className="mt-2 text-5xl font-semibold tracking-tight text-ink">₹0</p>
        <p className="mt-1 text-sm text-ink-2">Build, edit and download. Forever.</p>
        <ul className="mt-6 space-y-2.5">
          {FREE.map((f) => (
            <li key={f} className="flex gap-2.5 text-sm text-ink-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />{f}</li>
          ))}
        </ul>
      </div>

      <div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4">
          {(packs || Array.from({ length: 4 }, (_, i) => ({ id: i }))).map((p) => {
            if (!p.price) {
              return <li key={p.id} aria-hidden="true" className="h-36 rounded-panel border border-line bg-raised" />;
            }
            const rec = p.popular;
            return (
              <li key={p.id}>
                <Link
                  to={buyTo}
                  className={`group relative flex h-full flex-col rounded-panel border p-5 transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-pop ${rec ? 'border-night bg-night text-night-ink' : 'border-line bg-surface text-ink shadow-card'}`}
                >
                  {rec && <span className="absolute right-4 top-4 rounded-full bg-highlight px-2 py-0.5 text-[11px] font-semibold text-night">Recommended</span>}
                  <span className={`font-mono text-[11px] uppercase tracking-[0.12em] ${rec ? 'text-night-ink-2' : 'text-ink-3'}`}>{p.tokens + (p.bonus || 0)} tokens</span>
                  <span className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">₹{p.price}</span>
                  <span className={`mt-auto pt-3 font-mono text-xs ${rec ? 'text-night-ink-2' : 'text-ink-3'}`}>₹{perToken(p)} per AI action</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <ul className="mt-5 grid gap-x-6 gap-y-2 text-sm text-ink-2 sm:grid-cols-3">
          <li className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />One-time payment</li>
          <li className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />Tokens never expire</li>
          <li className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />Failed action, token back</li>
        </ul>
      </div>
    </div>
  );
}
