import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { paymentAPI } from '../services/api';
import { Badge, Button, Spinner } from './ui';

const formatDate = (value) => (value
  ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  : '');
const rupees = (paise) => `₹${(Number(paise || 0) / 100).toFixed(2)}`;

function statusLabel(payment) {
  if (payment.type === 'bonus') return { text: 'Bonus', tone: 'success' };
  if (payment.status === 'refunded') {
    return payment.refund?.status === 'processed'
      ? { text: `Refunded ${rupees(payment.refund.amount)}`, tone: 'neutral' }
      : { text: 'Refund in progress', tone: 'warning' };
  }
  if (payment.status === 'paid') return { text: 'Paid', tone: 'success' };
  return { text: payment.status, tone: 'neutral' };
}

const th = 'px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3';

/**
 * The user's token purchases and bonus grants, newest first. Tokens are
 * non-refundable; payment problems go to support (Contact Us).
 */
const PaymentHistory = () => {
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await paymentAPI.getPaymentHistory();
      setPayments(res?.data?.payments || []);
      setError(null);
    } catch (err) {
      setError('Could not load your payment history.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="py-6 text-center">
        <p className="mb-3 text-sm text-danger">{error}</p>
        <Button size="sm" onClick={load}>Try again</Button>
      </div>
    );
  }
  if (!payments) {
    return (
      <p className="flex items-center justify-center gap-2 py-6 text-sm text-ink-3" role="status">
        <Spinner size="sm" />
        Loading payment history…
      </p>
    );
  }
  if (payments.length === 0) {
    return <p className="py-6 text-center text-sm text-ink-3">No payments yet.</p>;
  }

  return (
    <>
      <div className="overflow-x-auto rounded-card border border-line">
        <table className="w-full min-w-[32rem] text-left text-sm" data-testid="payment-history">
          <thead className="bg-raised">
            <tr>
              <th scope="col" className={th}>Date</th>
              <th scope="col" className={th}>Item</th>
              <th scope="col" className={`${th} text-right`}>Amount</th>
              <th scope="col" className={`${th} text-right`}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface">
            {payments.map((payment) => {
              const status = statusLabel(payment);
              const isBonus = payment.type === 'bonus';
              const meta = [
                payment.receiptNumber ? `Receipt ${payment.receiptNumber}` : '',
                isBonus && payment.reason ? payment.reason : ''
              ].filter(Boolean).join(' · ');
              return (
                <tr key={payment.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-2">
                    {formatDate(payment.paidAt || payment.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">
                      {isBonus
                        ? `${payment.bonusTokens} bonus tokens`
                        : `${payment.tokens} tokens${payment.bonusTokens > 0 ? ` + ${payment.bonusTokens} bonus` : ''}`}
                    </p>
                    {meta && <p className="mt-0.5 text-xs text-ink-3">{meta}</p>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-ink">
                    {isBonus
                      ? <><span className="text-ink-3" aria-hidden="true">–</span><span className="sr-only">No charge</span></>
                      : rupees(payment.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Badge tone={status.tone}>{status.text}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-ink-3">
        Tokens never expire and are non-refundable. A problem with a payment (charged twice, or charged
        without receiving tokens)? <Link to="/contact-us" className="text-accent hover:text-accent-hover hover:underline">Contact us</Link> with
        the receipt number and we&apos;ll look into it.
      </p>
    </>
  );
};

export default PaymentHistory;
