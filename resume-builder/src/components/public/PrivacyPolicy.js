import React from 'react';
import { Link } from 'react-router-dom';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { LEGAL_LAST_UPDATED } from '../../constants/legal';
import { SUPPORT_EMAIL } from '../../constants/brand';
import InfoPage, { InfoSection, InfoContact } from './InfoPage';

const sections = [
  {
    id: 1,
    title: "Information we collect",
    content: "We collect what you give us when you create an account, build resumes or contact support. If you sign in with Google or LinkedIn, we receive your name, email address and profile picture from them. Payments are handled by Razorpay; we receive the payment status and reference, not your card or bank details.",
    list: [
      "Name, email and contact details",
      "Resume content you enter or import",
      "Account settings and preferences",
      "Token purchases and usage history",
      "Which AI features you use and when"
    ]
  },
  {
    id: 2,
    title: "How we use your information",
    content: "We use your data to run the service: to save and display your resumes, create PDFs, run the AI features you ask for, process token purchases, and help you when you contact support. We look at aggregate usage to fix problems and improve the product.",
    list: [
      "Provide and maintain services",
      "Process resume creation/editing",
      "Deliver AI-powered features",
      "Manage accounts and tokens",
      "Technical support and updates"
    ]
  },
  {
    id: 3,
    title: "Information sharing",
    content: "We do not sell your personal information. We share data only with the service providers we need to run Presmistique, and only for that purpose.",
    list: [
      "Google (Gemini API): the resume text and job description needed for an AI feature you use",
      "Razorpay: payment processing for token packs",
      "Google and LinkedIn: sign-in, if you choose those options",
      "Cloudflare: website hosting, security and cookie-free traffic statistics",
      "Our email provider: account and support emails"
    ]
  },
  {
    id: 4,
    title: "Data security",
    content: "We use reasonable technical and organisational measures to protect your data. No online service can guarantee complete security, but we work to keep your information safe.",
    list: [
      "HTTPS encryption for all data in transit",
      "Passwords stored only as secure hashes",
      "Your own AI API key encrypted at rest",
      "Access to personal data limited to what is needed to run the service"
    ]
  },
  {
    id: 5,
    title: "Your rights",
    content: "You can see and update your information in your profile, and delete your account from your profile page at any time. To request a copy of your data, or for any other privacy request, email us at the address below.",
    list: [
      "Access and update your information",
      "Delete your account",
      "Ask for a copy of your data"
    ]
  },
  {
    id: 6,
    title: "AI and token processing",
    content: "When you use an AI feature, the text it needs (for example a resume section, or your resume and a job description) is sent to Google's Gemini API to produce the result. We don't train AI models on your data. If you use your own Gemini API key, the request runs on your Google account under Google's terms; on Google's free tier those terms may allow Google to use the content to improve its products."
  },
  {
    id: 7,
    title: "Cookies and tracking",
    content: "We use a session cookie while you sign in with Google or LinkedIn, and your browser's local storage to keep you logged in and remember settings such as dark mode. We don't use advertising or cross-site tracking cookies. Site traffic is measured with Cloudflare Web Analytics, which does not use cookies."
  },
  {
    id: 8,
    title: "Children's privacy",
    content: "Our services are not intended for children under 13. We do not knowingly collect information from children. If we discover such data, we will delete it immediately."
  }
];

const PrivacyPolicy = () => {
  useRouteScrollToTop();

  return (
    <InfoPage
      eyebrow="Legal"
      title="Privacy policy"
      intro="Your privacy is our priority. This policy explains how we collect, use, and protect your personal information when you use Presmistique - AI Resume Builder."
      updated={LEGAL_LAST_UPDATED}
    >
      {sections.map((section) => (
        <InfoSection key={section.id} id={`section-${section.id}`} title={`${section.id}. ${section.title}`} list={section.list}>
          <p>{section.content}</p>
        </InfoSection>
      ))}

      <InfoContact title="Privacy concerns?">
        Questions about your data or a privacy request? Email <a href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline underline-offset-4">{SUPPORT_EMAIL}</a> or use the <Link to="/contact-us" className="text-accent hover:underline underline-offset-4">contact form</Link>. Typical response time: within 48 hours.
      </InfoContact>
    </InfoPage>
  );
};

export default PrivacyPolicy;
