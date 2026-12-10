import React, { useState, useEffect } from 'react';
import { useRouteScrollToTop } from '../../hooks/useAutoScroll';
import { contactAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-toastify';
import { EnvelopeIcon, ClockIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { SUPPORT_EMAIL } from '../../constants/brand';
import InfoPage from './InfoPage';
import { Button, Card, Field, Input, Textarea, Select } from '../ui';

const ContactUs = () => {
  useRouteScrollToTop();
  const { user, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    category: 'general'
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email
      }));
    }
  }, [user]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const contactData = {
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
        category: formData.category
      };

      const response = await contactAPI.submitContact(contactData);

      if (response.success) {
        setSubmitStatus('success');
        toast.success('Message sent. We\'ll reply within 48 hours.');
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: '',
          category: 'general'
        });
      } else {
        setSubmitStatus('error');
        toast.error(response.error || 'Failed to send message. Please try again.');
      }
    } catch (error) {
      console.error('Contact form submission error:', error);
      setSubmitStatus('error');
      toast.error('Failed to send message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    {
      icon: EnvelopeIcon,
      title: 'Email support',
      details: [SUPPORT_EMAIL],
      href: `mailto:${SUPPORT_EMAIL}`,
      description: 'Get help with your account and technical issues'
    },
    {
      icon: ClockIcon,
      title: 'Business hours',
      details: ['Mon - Fri: 9 AM - 6 PM IST'],
      description: 'When we are available to respond'
    }
  ];

  // Feature requests and bug reports can earn tokens, so they are only
  // offered to signed-in users.
  const categories = [
    { value: 'general', label: 'General inquiry' },
    { value: 'technical', label: 'Technical support' },
    { value: 'billing', label: 'Billing & payments' },
    ...(isAuthenticated ? [
      { value: 'feature', label: 'Feature request (earn tokens)' },
      { value: 'bug', label: 'Bug report (earn tokens)' }
    ] : []),
    { value: 'partnership', label: 'Partnership' }
  ];

  return (
    <InfoPage
      eyebrow="Support"
      title="Contact us"
      intro="Questions about your account, a payment or a bug? Write to us and we will reply within 48 hours on business days."
      wide
    >
      <div className="grid grid-cols-1 gap-10 pt-6 lg:grid-cols-3">
        {/* Contact details */}
        <div className="space-y-8 lg:col-span-1">
          {contactInfo.map((info) => (
            <div key={info.title}>
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <info.icon className="h-5 w-5 text-ink-3" aria-hidden="true" />
                {info.title}
              </h2>
              <div className="mt-2 space-y-1">
                {info.details.map((detail) => (
                  info.href
                    ? <a key={detail} href={info.href} className="block text-sm font-medium text-accent hover:underline underline-offset-4">{detail}</a>
                    : <p key={detail} className="text-sm font-medium text-ink">{detail}</p>
                ))}
              </div>
              <p className="mt-1 text-sm text-ink-3">{info.description}</p>
            </div>
          ))}

          <div className="border-t border-line pt-8">
            <h2 className="text-base font-semibold text-ink">Urgent?</h2>
            <p className="mt-2 text-sm text-ink-2">For critical issues affecting account access:</p>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1 inline-block text-sm font-medium text-accent hover:underline underline-offset-4">{SUPPORT_EMAIL}</a>
          </div>

          <p className="text-sm text-ink-3">We typically respond within 48 hours.</p>
        </div>

        {/* Contact form */}
        <div className="lg:col-span-2">
          <Card padding="lg">
            <h2 className="text-lg font-semibold text-ink">Send us a message</h2>

            {submitStatus === 'success' && (
              <div className="mt-5 flex items-start gap-3 rounded-control border border-success/30 bg-success-soft p-4 text-success" role="status">
                <CheckCircleIcon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">Message sent. We will reply within 48 hours.</p>
                  <p className="text-sm">We'll get back to you within 48 hours.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Full name" required>
                  <Input
                    id="contact-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    disabled={isAuthenticated}
                    autoComplete="name"
                    placeholder="John Doe"
                  />
                </Field>
                <Field label="Email address" required>
                  <Input
                    id="contact-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    disabled={isAuthenticated}
                    autoComplete="email"
                    placeholder="john@example.com"
                  />
                </Field>
              </div>

              <Field label="Category">
                <Select
                  id="contact-category"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                >
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>{category.label}</option>
                  ))}
                </Select>
              </Field>

              <Field label="Subject" required>
                <Input
                  id="contact-subject"
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  placeholder="How can we help?"
                />
              </Field>

              <Field label="Message" required>
                <Textarea
                  id="contact-message"
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  rows={5}
                  className="resize-none"
                  placeholder="Tell us more about your inquiry..."
                />
              </Field>

              <Button type="submit" variant="brand" size="lg" loading={isSubmitting} className="w-full">
                {isSubmitting ? 'Sending message...' : 'Send message'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </InfoPage>
  );
};

export default ContactUs;
