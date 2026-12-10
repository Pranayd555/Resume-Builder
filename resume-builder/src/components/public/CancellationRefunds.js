import React from 'react';
import { Link } from 'react-router-dom';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { LEGAL_LAST_UPDATED } from '../../constants/legal';
import InfoPage, { InfoSection, InfoContact } from './InfoPage';

const CancellationRefunds = () => {
  useRouteScrollToTop();

  return (
    <InfoPage
      eyebrow="Legal"
      title="Cancellation and refunds"
      intro="We aim for transparency. This policy explains how tokens, cancellations and payment problems are handled."
      updated={LEGAL_LAST_UPDATED}
    >
      <InfoSection id="cancellation" title="1. Account cancellation">
        <p>
          You can cancel your account at any time. Since our service is token-based, there are no recurring subscriptions to manage.
        </p>
        <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
          <div className="rounded-card border border-line bg-surface p-4">
            <h3 className="font-medium text-ink">Free accounts</h3>
            <p className="mt-1 text-sm text-ink-2">Stop using the service anytime. No fees or penalties apply.</p>
          </div>
          <div className="rounded-card border border-line bg-surface p-4">
            <h3 className="font-medium text-ink">Token usage</h3>
            <p className="mt-1 text-sm text-ink-2">Tokens never expire. Unused tokens stay in your account until you use them.</p>
          </div>
        </div>
      </InfoSection>

      <InfoSection
        id="refunds"
        title="2. Purchases are non-refundable"
        list={[
          'Token purchases are non-refundable',
          'Tokens never expire, so nothing is lost',
          '1 token = 1 AI action',
          'Free and bonus tokens have no cash value'
        ]}
      >
        <p>AI tokens are a digital service delivered to your account instantly, so purchases are final:</p>
      </InfoSection>
      <div className="-mt-4 mb-8 rounded-card border border-warning/30 bg-warning-soft p-4 text-sm text-warning">
        Try AI with your free signup tokens before buying, and start with the smallest pack if you are unsure.
      </div>

      <InfoSection id="technical-failures" title="3. Technical failures">
        <p>
          If an AI action fails due to technical errors or system malfunctions, the affected tokens will be automatically re-credited to your account. We do not issue cash refunds for technical glitches, but we ensure you get the service you paid for.
        </p>
      </InfoSection>

      <InfoContact title="Problem with a payment?">
        If you were charged twice, charged without receiving tokens, or could not use the service because of a fault on our side, contact us with your receipt number and registered email. We investigate every claim and, where it is valid, refund the payment in full to the original method or add tokens to your account. Any other refund we agree to as a goodwill gesture is made minus the payment processing charge (about 2.4% of the amount), which our payment provider does not return.
        <span className="mt-3 block">
          <Link to="/contact-us" className="text-accent hover:underline underline-offset-4">Contact billing team</Link>
          <span className="text-ink-3"> · Approved refunds reach your account in 5-7 business days</span>
        </span>
      </InfoContact>
    </InfoPage>
  );
};

export default CancellationRefunds;
