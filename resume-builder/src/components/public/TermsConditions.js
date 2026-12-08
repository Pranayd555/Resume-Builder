import React from 'react';
import { Link } from 'react-router-dom';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { LEGAL_LAST_UPDATED } from '../../constants/legal';
import InfoPage, { InfoSection, InfoContact } from './InfoPage';

const sections = [
  {
    id: 1,
    title: "Acceptance of terms",
    content: "By accessing and using Presmistique - AI Resume Builder (\"the Service\"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service. These Terms of Service apply to all visitors, users, and others who access or use the Service."
  },
  {
    id: 2,
    title: "Description of service",
    content: "Presmistique - AI Resume Builder is an online platform providing tools for professional resume creation. Our service includes templates, AI-powered content suggestions, ATS compatibility analysis, and cloud storage for your resumes. Some features are token-based and require an active account.",
    list: [
      "Resume templates and design tools",
      "AI-powered content suggestions (token-based)",
      "ATS compatibility analysis and export",
      "Secure cloud storage for resume data",
      "Tips for writing and improving your resume"
    ]
  },
  {
    id: 3,
    title: "User accounts",
    content: "To use certain features, you must create an account. You agree to provide accurate information, maintain account security, and accept responsibility for all activities under your account. We reserve the right to terminate accounts for violations of these terms."
  },
  {
    id: 4,
    title: "Acceptable use policy",
    content: "You agree not to use the Service for unlawful purposes, infringe on intellectual property, harass others, submit false information, or attempt unauthorized access. Violation of these policies may result in immediate account termination."
  },
  {
    id: 5,
    title: "Privacy and data protection",
    content: "We take reasonable measures to protect your personal information and resume data. By using the Service, you agree to the collection and use of information as described in our Privacy Policy."
  },
  {
    id: 6,
    title: "Intellectual property",
    content: "The Service and its original content are the exclusive property of Presmistique - AI Resume Builder. You retain ownership of the content you create, granting us a limited license to store and process it to provide the Service."
  },
  {
    id: 7,
    title: "Token system and payment",
    content: "New users receive 5 free AI tokens. Additional tokens can be purchased securely via Razorpay. Tokens are delivered instantly, never expire and are non-refundable; payment problems are handled as described in our Cancellation & Refunds policy. Payment processing charges (about 2.4%) are not refunded unless the problem was on our side. If an AI action fails, its token is returned automatically. Pricing is subject to change with 30 days notice.",
    list: [
      "Every AI action uses 1 token",
      "Rewriting or summarizing a section, ATS analysis, importing a resume, adjusting tone, adding keywords",
      "Tokens have no cash value and cannot be transferred",
      "Building, editing and downloading resumes is free"
    ]
  },
  {
    id: 8,
    title: "AI-generated content",
    content: "AI features produce suggestions automatically. They can be inaccurate, incomplete or unsuitable for your situation, and an ATS score is an estimate, not a guarantee of how any employer's system will rank you. Review everything before you use it. You are responsible for the content of your resume and for making sure it is truthful."
  },
  {
    id: 9,
    title: "Limitation of liability",
    content: "Presmistique - AI Resume Builder shall not be liable for indirect, incidental, or consequential damages resulting from your use of the Service. Our total liability is limited to the amount paid in the 12 months preceding any claim."
  }
];

const TermsConditions = () => {
  useRouteScrollToTop();

  return (
    <InfoPage
      eyebrow="Legal"
      title="Terms and conditions"
      intro="Please read these terms carefully before using our service. They outline your rights, responsibilities, and our commitment to you."
      updated={LEGAL_LAST_UPDATED}
    >
      {sections.map((section) => (
        <InfoSection key={section.id} id={`section-${section.id}`} title={`${section.id}. ${section.title}`} list={section.list}>
          <p>{section.content}</p>
        </InfoSection>
      ))}

      <p className="mt-2 text-sm text-ink-3">Your continued use of the Service means you accept these Terms.</p>

      <InfoContact>
        Our support team is here to help you with any legal or technical queries. <Link to="/contact-us" className="text-accent hover:underline underline-offset-4">Contact support</Link>. Typical response time: within 48 hours.
      </InfoContact>
    </InfoPage>
  );
};

export default TermsConditions;
