import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { feedbackAPI, apiHelpers } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useRouteScrollToTop } from '../hooks/useAutoScroll';
import { SUPPORT_EMAIL, BRAND_NAME } from '../constants/brand';
import { toast } from 'react-toastify';
import {
  ArrowLeftIcon,
  EnvelopeIcon,
  ClockIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { Button, Field, Input, PageHeader, Textarea } from './ui';

const RATING_LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };

function Feedback() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  useRouteScrollToTop();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      toast.warning('Log in to send feedback.');
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);
  const [feedback, setFeedback] = useState({
    subject: '',
    message: '',
    rating: 5
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (field, value) => {
    setFeedback(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Submit feedback to API (protected, user must be authenticated)
      const response = await feedbackAPI.submitFeedback(feedback);

      console.log('Feedback submitted successfully:', response);

      // Reset form
      setFeedback({
        subject: '',
        message: '',
        rating: 5
      });

      // Show success message
      toast.success('Thanks. We read every message.');

    } catch (error) {
      console.error('Error submitting feedback:', error);
      const errorMessage = apiHelpers.formatError(error);
      toast.error(`Could not send your feedback: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10">
        <button
          type="button"
          onClick={handleBack}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-2 transition-colors duration-150 ease-out hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Resumes
        </button>

        <PageHeader
          eyebrow="Feedback"
          title="Tell us what to fix"
          description="Tell us what works and what does not. Your feedback decides what we fix and build next."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Feedback form */}
          <section
            aria-labelledby="feedback-form-title"
            className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6 lg:col-span-2"
          >
            <h2 id="feedback-form-title" className="text-lg font-semibold text-ink">Share your feedback</h2>
            {(fullName || user?.email) && (
              <p className="mt-1 text-sm text-ink-2">
                Sending as <span className="font-medium text-ink">{fullName || user?.email}</span>
                {fullName && user?.email && <span className="text-ink-3"> ({user.email})</span>}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <Field label="Subject" required>
                <Input
                  type="text"
                  value={feedback.subject}
                  onChange={(e) => handleInputChange('subject', e.target.value)}
                  placeholder="For example: PDF download is slow"
                />
              </Field>

              <fieldset>
                <legend className="mb-1.5 block text-sm font-medium text-ink">Rating</legend>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= feedback.rating;
                    return (
                      <label key={star} className="cursor-pointer rounded-control p-1 transition-colors duration-150 ease-out hover:bg-raised has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                        <input
                          type="radio"
                          name="feedback-rating"
                          value={star}
                          checked={feedback.rating === star}
                          onChange={(e) => handleInputChange('rating', Number(e.target.value))}
                          className="sr-only"
                        />
                        <span className="sr-only">{star} of 5, {RATING_LABELS[star]}</span>
                        <StarIcon
                          aria-hidden="true"
                          className={`h-7 w-7 transition-colors duration-150 ease-out ${filled ? 'fill-current text-ink' : 'text-ink-3'}`}
                        />
                      </label>
                    );
                  })}
                  <span className="ml-2 text-sm text-ink-2">
                    <span className="font-mono tabular-nums">{feedback.rating}/5</span>
                    <span className="text-ink-3"> · {RATING_LABELS[feedback.rating]}</span>
                  </span>
                </div>
              </fieldset>

              <Field label="Message" required>
                <Textarea
                  value={feedback.message}
                  onChange={(e) => handleInputChange('message', e.target.value)}
                  rows={6}
                  className="resize-y"
                  placeholder="What happened, and what did you expect?"
                />
              </Field>

              <div className="flex justify-end">
                <Button type="submit" variant="brand" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
                  {isSubmitting ? 'Sending' : 'Send feedback'}
                </Button>
              </div>
            </form>
          </section>

          {/* Contact information */}
          <aside aria-labelledby="feedback-contact-title" className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
            <h2 id="feedback-contact-title" className="text-lg font-semibold text-ink">Other ways to reach us</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              Questions or ideas about {BRAND_NAME}? Write to us. We reply to every message.
            </p>

            <dl className="mt-6 space-y-5 text-sm">
              <div className="flex gap-3">
                <dt className="shrink-0 pt-0.5">
                  <EnvelopeIcon className="h-5 w-5 text-ink-3" aria-hidden="true" />
                  <span className="sr-only">Email</span>
                </dt>
                <dd className="min-w-0">
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="break-all font-medium text-accent underline-offset-4 hover:text-accent-hover hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                  <p className="mt-0.5 text-ink-3">We reply within 48 hours on business days.</p>
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="shrink-0 pt-0.5">
                  <ClockIcon className="h-5 w-5 text-ink-3" aria-hidden="true" />
                  <span className="sr-only">Business hours</span>
                </dt>
                <dd>
                  <p className="font-medium text-ink">Monday to Friday, 9 AM to 6 PM IST</p>
                  <p className="mt-0.5 text-ink-3">When our team is available to respond.</p>
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default Feedback;
