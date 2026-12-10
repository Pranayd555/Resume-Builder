import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ArrowLeftIcon,
  ShieldCheckIcon,
  ClockIcon,
  ArrowUturnLeftIcon,
  EnvelopeIcon,
  KeyIcon,
  CreditCardIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { paymentAPI } from '../services/api';
import { PRODUCT_NAME } from '../constants/brand';
import { Badge, Button, PageHeader, Spinner, cx } from './ui';

const CHECKOUT_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

/** Load Razorpay Checkout once; resolves false if it cannot be loaded. */
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${CHECKOUT_SCRIPT}"]`);
    const script = existing || document.createElement('script');
    script.addEventListener('load', () => resolve(true));
    script.addEventListener('error', () => resolve(false));
    if (!existing) {
      script.src = CHECKOUT_SCRIPT;
      document.body.appendChild(script);
    }
  });
}

const errorMessage = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

const Payment = () => {
  const navigate = useNavigate();
  const { user, balance, refreshBalance } = useAuth();
  const [config, setConfig] = useState(null); // { enabled, keyId, packs }
  const [selectedPackId, setSelectedPackId] = useState(null);
  const [processing, setProcessing] = useState(false);

  // Show the latest balance (grants and refunds can change it server-side)
  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  // Packs and prices come from the server, the only place they are defined
  useEffect(() => {
    let cancelled = false;
    paymentAPI.getConfig()
      .then((res) => {
        if (cancelled || !res?.success) return;
        setConfig(res.data);
        const packs = res.data.packs || [];
        setSelectedPackId((current) => current || (packs.find((p) => p.popular) || packs[0])?.id || null);
        if (res.data.enabled) loadCheckout();
      })
      .catch(() => {
        if (!cancelled) setConfig({ enabled: false, packs: [] });
      });
    return () => { cancelled = true; };
  }, []);

  const packs = config?.packs || [];
  const selectedPack = packs.find((pack) => pack.id === selectedPackId) || null;
  // Biggest pack first (price anchoring), with savings measured honestly against
  // the per-token price of the smallest pack: real prices only, no made-up "was" prices.
  const perToken = (pack) => pack.price / (pack.tokens + (pack.bonus || 0));
  const displayPacks = [...packs].sort((a, b) => b.price - a.price);
  const basePerToken = packs.length ? Math.max(...packs.map(perToken)) : 0;
  const bestPerToken = packs.length ? Math.min(...packs.map(perToken)) : 0;
  const savingPct = (pack) => (basePerToken ? Math.round((1 - perToken(pack) / basePerToken) * 100) : 0);
  const paymentsEnabled = Boolean(config?.enabled);

  const confirmPayment = useCallback(async (response) => {
    try {
      const result = await paymentAPI.verifyPayment({
        orderId: response.razorpay_order_id,
        paymentId: response.razorpay_payment_id,
        signature: response.razorpay_signature
      });
      // The API layer applies the new balance from data.tokens.
      toast.success(result?.message || 'Payment successful. Tokens added to your account.');
      navigate('/analytics');
    } catch (error) {
      // Razorpay's webhook (or the reconcile job) will still credit a real payment.
      toast.info(errorMessage(error, 'We are confirming your payment. Your tokens will appear within a few minutes.'));
      setTimeout(() => refreshBalance(), 15000);
    } finally {
      setProcessing(false);
    }
  }, [navigate, refreshBalance]);

  const handlePurchase = async () => {
    if (!selectedPack || processing) return;
    setProcessing(true);
    try {
      if (!(await loadCheckout())) {
        throw new Error('Could not load the payment window. Please check your connection and try again.');
      }
      const res = await paymentAPI.createOrder(selectedPack.id);
      const order = res?.data;
      if (!order?.orderId) throw new Error(res?.message || 'Could not start the payment.');

      const checkout = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: PRODUCT_NAME,
        description: `${selectedPack.tokens} AI tokens${selectedPack.bonus > 0 ? ` + ${selectedPack.bonus} bonus` : ''}`,
        prefill: {
          name: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
          email: user?.email || ''
        },
        theme: { color: '#0b1220' },
        handler: confirmPayment,
        modal: {
          ondismiss: () => setProcessing(false)
        }
      });
      checkout.on('payment.failed', (response) => {
        toast.error(response?.error?.description || 'Payment failed. You can try again.');
      });
      checkout.open();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not start the payment. Please try again.'));
      setProcessing(false);
    }
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10">
        <Button variant="ghost" size="sm" icon={ArrowLeftIcon} onClick={handleBack} className="-ml-2 mb-4">
          Resumes
        </Button>

        <PageHeader
          eyebrow="AI tokens"
          title="Buy tokens"
          description="1 token = 1 AI action. Bigger packs cost less per token, and tokens never expire."
          actions={user?.isOwnApiKey ? (
            <p className="flex max-w-xs items-start gap-2.5 rounded-card border border-line bg-raised px-4 py-3 text-sm text-ink-2">
              <KeyIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
              You&apos;re using your own Gemini API key, so AI actions don&apos;t use tokens.
            </p>
          ) : (
            <div className="rounded-card border border-line bg-surface px-4 py-3 shadow-card" data-testid="payment-token-balance">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Your balance</p>
              <p className="mt-1 flex items-center gap-2 text-ink">
                <span className="h-2 w-2 rounded-full bg-highlight ring-2 ring-highlight/30" aria-hidden="true" />
                <span className="font-mono text-2xl font-semibold tabular-nums">{balance.total}</span>
                <span className="text-sm text-ink-2">{balance.total === 1 ? 'token' : 'tokens'}</span>
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-ink-3">
                {balance.purchased} purchased + {balance.bonus} bonus
              </p>
            </div>
          )}
        />

        {/* While payments are off: how to get tokens instead */}
        {config && !paymentsEnabled && (
          <div className="mb-8 flex items-start gap-3 rounded-card border border-warning/30 bg-warning-soft p-4 sm:p-5">
            <InformationCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="font-medium text-ink">Payments are not open yet</p>
              <p className="mt-0.5 text-sm text-ink-2">
                To get more tokens, send us feedback about a bug you hit or a feature you need. If we act on it, we add tokens to your account, usually within 48 hours.
              </p>
            </div>
          </div>
        )}

        {/* Token packs */}
        <section aria-labelledby="packs-title">
          <div className="mb-4">
            <h2 id="packs-title" className="text-lg font-semibold text-ink">Choose a pack</h2>
            <p className="mt-1 text-sm text-ink-2">Each pack is a one-time payment. Nothing renews.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {!config && (
              <div className="col-span-full flex items-center justify-center gap-2 rounded-panel border border-line bg-surface py-10 text-sm text-ink-3" role="status">
                <Spinner size="sm" />
                Loading packs…
              </div>
            )}
            {displayPacks.map((pkg) => {
              const selected = selectedPackId === pkg.id;
              const lowest = !pkg.popular && packs.length > 1 && perToken(pkg) === bestPerToken;
              return (
                <button
                  type="button"
                  key={pkg.id}
                  aria-pressed={selected}
                  className={cx(
                    'relative flex h-full flex-col rounded-panel border bg-surface p-5 text-left shadow-card transition-colors duration-150 ease-out',
                    pkg.popular ? 'border-highlight' : 'border-line hover:border-line-strong',
                    selected && 'ring-2 ring-accent ring-offset-2 ring-offset-canvas'
                  )}
                  onClick={() => setSelectedPackId(pkg.id)}
                >
                  <span className="flex min-h-[22px] items-start justify-between gap-2">
                    {pkg.popular ? (
                      <span className="rounded-md bg-highlight px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-night">
                        Recommended
                      </span>
                    ) : lowest ? (
                      <span className="rounded-md bg-raised px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-2">
                        Lowest per token
                      </span>
                    ) : (
                      <span />
                    )}
                    <span
                      className={cx(
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                        selected ? 'border-accent' : 'border-line-strong'
                      )}
                      aria-hidden="true"
                    >
                      {selected && <span className="h-2 w-2 rounded-full bg-accent" />}
                    </span>
                  </span>

                  <span className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">
                    {pkg.tokens} tokens
                  </span>
                  <span className="mt-1 font-mono text-3xl font-semibold tracking-tight tabular-nums text-ink">
                    ₹{pkg.price}
                  </span>
                  {pkg.bonus > 0 && (
                    <span className="mt-1 text-sm font-medium text-success">
                      +{pkg.bonus} bonus tokens
                    </span>
                  )}
                  <span className="mt-1 text-sm text-ink-2">
                    {pkg.tokens + (pkg.bonus || 0)} AI actions
                  </span>

                  <span className="mt-auto block pt-4">
                    <span className="flex min-h-[34px] flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                      <span className="font-mono text-xs tabular-nums text-ink-3">₹{perToken(pkg).toFixed(2)} per token</span>
                      {savingPct(pkg) >= 5 && <Badge tone="success">Save {savingPct(pkg)}%</Badge>}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Checkout, or other ways to get tokens while payments are off */}
        <div className="mt-6 rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
          {paymentsEnabled ? (
            <>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Selected pack</p>
                  <p className="mt-1 text-ink">
                    {selectedPack ? (
                      <>
                        <span className="font-mono tabular-nums">{selectedPack.tokens + (selectedPack.bonus || 0)}</span> tokens for{' '}
                        <span className="font-mono font-semibold tabular-nums">₹{selectedPack.price}</span>
                      </>
                    ) : 'Choose a pack above'}
                  </p>
                </div>
                <Button
                  variant="brand"
                  size="lg"
                  icon={CreditCardIcon}
                  onClick={handlePurchase}
                  loading={processing}
                  disabled={processing || !selectedPack}
                  className="w-full sm:w-auto"
                >
                  {processing ? 'Processing…' : <>Pay <span className="font-mono tabular-nums">₹{selectedPack?.price ?? 0}</span></>}
                </Button>
              </div>
              <p className="mt-4 border-t border-line pt-4 text-sm text-ink-3">
                Secure payment by Razorpay (UPI, cards, net banking, wallets). Tokens are added instantly,
                never expire and are non-refundable. 1 token = 1 AI action; if an AI action fails, its token
                is returned automatically. Charged twice or didn&apos;t get your tokens? Contact us and we&apos;ll fix it.
              </p>
            </>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-ink">Other ways to use AI</p>
                <p className="mt-0.5 text-sm text-ink-2">
                  Add your own Gemini API key in your profile, or ask us for tokens.
                  {config && ' Payments are paused right now, so contact us to request tokens.'}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="brand" icon={KeyIcon} onClick={() => navigate('/profile')}>
                  Bring your own key
                </Button>
                <Button icon={EnvelopeIcon} onClick={() => navigate('/contact-us')}>
                  Contact us to earn tokens
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* How tokens work */}
        <section aria-labelledby="how-tokens-title" className="mt-12 border-t border-line pt-8">
          <h2 id="how-tokens-title" className="font-mono text-xs uppercase tracking-[0.14em] text-ink-3">How tokens work</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {[
              { icon: ClockIcon, title: 'Tokens never expire', body: 'Buy once and use them whenever you need. One token covers one AI action.' },
              { icon: ShieldCheckIcon, title: 'Paid through Razorpay', body: 'Card, UPI and netbanking are handled by Razorpay. We never see your card details.' },
              { icon: ArrowUturnLeftIcon, title: 'Failed actions are free', body: 'If an AI action fails, its token goes back to your balance automatically.' }
            ].map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex items-start gap-3 rounded-card border border-line bg-surface p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-medium text-ink">{title}</span>
                  <span className="mt-0.5 block text-sm text-ink-2">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default Payment;
