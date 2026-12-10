import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import LoadingScreen from './annimations/LoadingScreen';
import {
  ArrowLeftIcon,
  DocumentTextIcon,
  ChartBarIcon,
  ChevronDownIcon,
  CreditCardIcon
} from '@heroicons/react/24/outline';
import PaymentHistory from './PaymentHistory';
import { Badge, Button, PageHeader, cx } from './ui';

// A row of numbers in one bordered strip, like the dashboard's stats.
function StatStrip({ stats, columns }) {
  return (
    <dl className={cx('grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line shadow-card', columns)}>
      {stats.map((s) => (
        <div key={s.label} className="bg-surface px-4 py-4 sm:px-5">
          <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">{s.label}</dt>
          <dd className="mt-1 flex items-center gap-2 text-2xl font-semibold tabular-nums tracking-tight text-ink">
            {s.dot && <span className="h-2 w-2 rounded-full bg-highlight ring-2 ring-highlight/30" aria-hidden="true" />}
            {s.value}
          </dd>
          {s.hint && <dd className="mt-1 text-xs tabular-nums text-ink-3">{s.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

// A card whose body opens and closes from its header button.
function Section({ id, icon: Icon, title, badge, open, onToggle, children }) {
  return (
    <section className="rounded-card border border-line bg-surface shadow-card" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          className={cx(
            'flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors duration-150 ease-out hover:bg-raised sm:px-6',
            open ? 'rounded-t-card border-b border-line' : 'rounded-card'
          )}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Icon className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
            <span className="text-lg font-semibold text-ink">{title}</span>
            {badge}
          </span>
          <ChevronDownIcon
            className={cx('h-5 w-5 shrink-0 text-ink-3 transition-transform duration-150 ease-out', open && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      </h2>
      {open && (
        <div id={`${id}-panel`} className="p-5 sm:p-6">
          {children}
        </div>
      )}
    </section>
  );
}

const th = 'px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3';

function AnalyticsDashboard() {
  // Same balance as the header (AuthContext); /analytics/summary also refreshes it.
  const { balance } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isTemplatesAccordionOpen, setIsTemplatesAccordionOpen] = useState(false);
  const [isPaymentHistoryAccordionOpen, setIsPaymentHistoryAccordionOpen] = useState(false);

  // Thin scrollbars for the scrolling lists, in token colours so they follow the theme
  const scrollbarStyles = `
    .payment-scrollbar::-webkit-scrollbar {
      width: 8px;
    }
    .payment-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }
    .payment-scrollbar::-webkit-scrollbar-thumb {
      background: rgb(var(--c-line-strong));
      border-radius: 4px;
    }
    .payment-scrollbar::-webkit-scrollbar-thumb:hover {
      background: rgb(var(--c-ink-3));
    }
  `;
  const scrollbarStyle = { scrollbarWidth: 'thin', scrollbarColor: 'rgb(var(--c-line-strong)) transparent' };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleBack = () => {
    navigate('/dashboard');
  };

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      const response = await analyticsAPI.getAnalyticsSummary();
      if (response.success) {
        setAnalytics(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      toast.error('Could not load your analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <LoadingScreen
        title="Loading analytics"
        subtitle="Fetching your resume numbers."
      />
    );
  }

  const header = (
    <>
      <Button variant="ghost" size="sm" icon={ArrowLeftIcon} onClick={handleBack} className="-ml-2 mb-4">
        Resumes
      </Button>
      <PageHeader
        eyebrow="Insights"
        title="Analytics"
        description="How often your resumes are viewed and downloaded, and how many AI tokens you have."
      />
    </>
  );

  if (!analytics) {
    return (
      <div className="min-h-screen bg-canvas pt-16">
        <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10">
          {header}
          <div className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
            <ChartBarIcon className="mx-auto h-8 w-8 text-ink-3" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-medium text-ink">No analytics data</h2>
            <p className="mt-1 text-sm text-ink-2">Start creating resumes to see your analytics.</p>
          </div>
        </div>
      </div>
    );
  }

  // Safely destructure with defaults to prevent rendering objects directly
  const resumes = analytics?.resumes || { total: 0, totalViews: 0, totalDownloads: 0, averageViews: 0, averageDownloads: 0 };
  const templates = analytics?.templates || { totalUsed: 0, templates: [] };

  const mainStats = [
    { label: 'Resumes', value: resumes.total, hint: `${resumes.averageViews} avg views per resume` },
    { label: 'Total views', value: resumes.totalViews, hint: `${resumes.averageViews} avg per resume` },
    { label: 'Downloads', value: resumes.totalDownloads, hint: `${resumes.averageDownloads} avg per resume` },
    { label: 'AI tokens', value: balance.total, hint: `${balance.purchased} purchased + ${balance.bonus} bonus`, dot: true }
  ];
  const usageStats = [
    {
      label: 'Download rate',
      value: `${resumes.totalViews > 0 ? Math.round((resumes.totalDownloads / resumes.totalViews) * 100) : 0}%`,
      hint: 'Downloads per view'
    },
    { label: 'Templates used', value: templates.totalUsed, hint: `${templates.templates.length} unique templates` },
    { label: 'Purchased tokens left', value: balance.purchased, hint: 'Not counting bonus tokens' }
  ];

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <style dangerouslySetInnerHTML={{ __html: scrollbarStyles }} />
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10">
        {header}

        <div className="space-y-4">
          <StatStrip stats={mainStats} columns="lg:grid-cols-4" />
          <StatStrip stats={usageStats} columns="sm:grid-cols-3 [&>div:last-child]:col-span-2 sm:[&>div:last-child]:col-span-1" />
        </div>

        <div className="mt-8 space-y-4">
          {/* Template usage */}
          {templates.totalUsed > 0 && (
            <Section
              id="template-usage"
              icon={DocumentTextIcon}
              title="Template usage"
              badge={<Badge><span className="font-mono tabular-nums">{templates.totalUsed}</span> total uses</Badge>}
              open={isTemplatesAccordionOpen}
              onToggle={() => setIsTemplatesAccordionOpen(!isTemplatesAccordionOpen)}
            >
              <div className="max-h-80 overflow-auto rounded-card border border-line payment-scrollbar" style={scrollbarStyle}>
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="bg-raised">
                    <tr>
                      <th scope="col" className={th}>Template</th>
                      <th scope="col" className={th}>Category</th>
                      <th scope="col" className={`${th} text-right`}>Uses</th>
                      <th scope="col" className={`${th} text-right`}>Unique users</th>
                      <th scope="col" className={`${th} text-right`}>Avg rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-surface">
                    {templates.templates.map((template) => (
                      <tr key={template.id}>
                        <td className="px-4 py-3 font-medium text-ink">{template.name}</td>
                        <td className="px-4 py-3 capitalize text-ink-2">{template.category}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">{template.usage.totalUses}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-2">{template.usage.uniqueUsers.length}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-ink-2">
                          {template.usage.rating.average || 'N/A'}
                          {template.usage.rating.count > 0 && (
                            <span className="text-ink-3"> ({template.usage.rating.count})</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {/* Payment history */}
          <Section
            id="payment-history"
            icon={CreditCardIcon}
            title="Payment history"
            open={isPaymentHistoryAccordionOpen}
            onToggle={() => setIsPaymentHistoryAccordionOpen(!isPaymentHistoryAccordionOpen)}
          >
            <div className="max-h-[28rem] overflow-y-auto payment-scrollbar" style={scrollbarStyle}>
              {isPaymentHistoryAccordionOpen && <PaymentHistory />}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

export default AnalyticsDashboard;
