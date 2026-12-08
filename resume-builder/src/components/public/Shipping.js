import React from 'react';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { LEGAL_LAST_UPDATED } from '../../constants/legal';
import { SUPPORT_EMAIL } from '../../constants/brand';
import InfoPage, { InfoSection, InfoContact } from './InfoPage';

const features = [
  {
    title: "Instant access",
    description: "Get immediate access to all resume templates and tools upon registration. No waiting, no shipping."
  },
  {
    title: "Cloud storage",
    description: "Your resumes are securely stored in the cloud, accessible from any device, anywhere in the world."
  },
  {
    title: "Secure delivery",
    description: "Digital exports (PDF) are generated instantly and delivered directly to your device."
  }
];

const timeline = [
  {
    title: "Free & Pro access",
    description: "Immediate activation upon account creation or upgrade."
  },
  {
    title: "Token purchases",
    description: "AI tokens are credited to your account instantly after successful payment."
  }
];

function ItemList({ items }) {
  return (
    <dl className="space-y-4">
      {items.map((item) => (
        <div key={item.title}>
          <dt className="font-medium text-ink">{item.title}</dt>
          <dd className="mt-0.5 text-ink-2">{item.description}</dd>
        </div>
      ))}
    </dl>
  );
}

const Shipping = () => {
  useRouteScrollToTop();

  return (
    <InfoPage
      eyebrow="Legal"
      title="Digital delivery and service"
      intro="Presmistique - AI Resume Builder is a 100% digital platform. We provide instant access to professional tools without the need for physical shipping."
      updated={LEGAL_LAST_UPDATED}
    >
      <InfoSection id="delivery" title="How you receive the service">
        <ItemList items={features} />
      </InfoSection>

      <InfoSection id="timeline" title="Service timeline">
        <ItemList items={timeline} />
      </InfoSection>

      <InfoSection id="availability" title="Availability and support">
        <p>
          Our service is available online around the clock. Occasional maintenance or outages can happen, and we aim to announce planned maintenance in advance.
        </p>
      </InfoSection>

      <InfoContact>
        Email <a href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline underline-offset-4">{SUPPORT_EMAIL}</a>. Response within 48 hours.
      </InfoContact>
    </InfoPage>
  );
};

export default Shipping;
