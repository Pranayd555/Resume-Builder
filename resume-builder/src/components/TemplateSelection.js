import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { templateAPI, resumeAPI, apiHelpers } from '../services/api';
import { toast } from 'react-toastify';
import { ArrowLeftIcon, CheckIcon, DocumentTextIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import LoadingScreen from './annimations/LoadingScreen';
import { Badge, Button, PageHeader, Spinner } from './ui';

const capitalize = (value) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : '');

// free -> "Free", pro_monthly / pro_yearly -> "Pro", enterprise -> "Enterprise".
const tierLabel = (tier) => {
  if (!tier || tier === 'free') return 'Free';
  if (tier.startsWith('pro')) return 'Pro';
  return capitalize(tier.replace(/_/g, ' '));
};

function TemplateSelection() {
  const { resumeId } = useParams();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  // Thumbnails that failed to load fall back to the "No preview yet" tile.
  const [brokenThumbs, setBrokenThumbs] = useState({});
  const [filterCategory, setFilterCategory] = useState('all');

  // Add ref to prevent duplicate API calls during StrictMode
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    // Prevent duplicate calls during React StrictMode in development
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await templateAPI.getTemplates();

      if (response.success) {
        const templates = response.data.templates.map(t => {
          return {
            ...t,
            preview: {
              ...t.preview,
              thumbnail: {
                ...t.preview.thumbnail,
                url: apiHelpers.normalizeUrl(t.preview.thumbnail.url)
              }
            }
          }
        }) || [];
        setTemplates(templates);
      } else {
        throw new Error(response.error || 'Failed to fetch templates');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = async (template) => {
    try {
      setSelecting(true);
      setSelectedTemplate(template._id);

      const response = await resumeAPI.selectTemplate(resumeId, {
        templateId: template._id
      });

      if (response.success) {
        toast.success('Template selected');
        // Navigate to preview with updated resume data
        navigate(`/resume-preview/${resumeId}`, {
          state: {
            resume: response.data.resume,
            templateChanged: true
          }
        });
      } else {
        throw new Error(response.error || 'Failed to select template');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setSelecting(false);
      setSelectedTemplate(null);
    }
  };

  // Back to dashboard function
  const handleBackToDashboard = () => {
    navigate('/dashboard');
  };

  const filteredTemplates = templates.filter(template =>
    filterCategory === 'all' || template.category === filterCategory
  );

  const categories = [
    { value: 'all', label: 'All templates' },
    { value: 'modern', label: 'Modern' },
    { value: 'classic', label: 'Classic' },
    { value: 'creative', label: 'Creative' },
    { value: 'minimalist', label: 'Minimalist' },
    { value: 'professional', label: 'Professional' },
    { value: 'academic', label: 'Academic' },
    // { value: 'executive', label: 'Executive' },
    // { value: 'corporate', label: 'Corporate' },
    // { value: 'tech', label: 'Tech' },
    // { value: 'design', label: 'Design' }
  ];

  const activeCategoryLabel = categories.find((c) => c.value === filterCategory)?.label || capitalize(filterCategory);

  if (loading) {
    return (
      <LoadingScreen
        title="Loading templates"
        subtitle="Fetching the templates you can use."
      />
    );
  }

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10">
        <button
          type="button"
          onClick={handleBackToDashboard}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-2 transition-colors duration-150 ease-out hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Resumes
        </button>

        <PageHeader
          eyebrow="Templates"
          title="Choose a template"
          description="Pick a layout for this resume. You can switch templates any time without retyping anything."
          actions={(
            <Button
              icon={PencilSquareIcon}
              onClick={() => navigate('/resume-form', { state: { resumeId, editMode: true } })}
              disabled={selecting}
            >
              Edit resume
            </Button>
          )}
        />

        {/* Category filter */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Filter templates by category" className="flex flex-wrap gap-2">
            {categories.map(category => {
              const active = filterCategory === category.value;
              return (
                <button
                  key={category.value}
                  type="button"
                  onClick={() => setFilterCategory(category.value)}
                  aria-pressed={active}
                  className={`h-9 rounded-control border px-3 text-sm font-medium transition-colors duration-150 ease-out ${
                    active
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {category.label}
                </button>
              );
            })}
          </div>
          {filteredTemplates.length > 0 && (
            <p className="shrink-0 font-mono text-xs text-ink-3 tabular-nums" aria-live="polite">
              {filteredTemplates.length} {filteredTemplates.length === 1 ? 'template' : 'templates'}
            </p>
          )}
        </div>

        {/* Templates */}
        {filteredTemplates.length > 0 && (
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {filteredTemplates.map((template) => {
              const isSelected = selectedTemplate === template._id;
              const isApplying = isSelected && selecting;
              const tier = template.availability?.tier;
              const thumb = brokenThumbs[template._id] ? null : template.preview?.thumbnail?.url;
              return (
                <li key={template._id}>
                  <button
                    type="button"
                    onClick={() => handleTemplateSelect(template)}
                    disabled={selecting}
                    aria-pressed={isSelected}
                    aria-busy={isApplying || undefined}
                    aria-label={`Use the ${template.name} template`}
                    className="group block w-full rounded-card text-left disabled:cursor-wait"
                  >
                    {/* bg-white stays behind the thumbnail on purpose: the image is a
                        rendered resume page, which is white paper in every theme. */}
                    <div
                      className={`relative overflow-hidden rounded-card border shadow-card transition-colors duration-150 ease-out ${
                        thumb ? 'bg-white' : 'bg-raised'
                      } ${
                        isSelected ? 'border-accent ring-2 ring-accent' : 'border-line group-hover:border-line-strong'
                      }`}
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          width="300"
                          height="424"
                          loading="lazy"
                          decoding="async"
                          onError={() => setBrokenThumbs((prev) => ({ ...prev, [template._id]: true }))}
                          className="aspect-[1/1.414] w-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex aspect-[1/1.414] w-full flex-col items-center justify-center gap-2 p-4 text-center">
                          <DocumentTextIcon className="h-8 w-8 text-ink-3" aria-hidden="true" />
                          <span className="text-xs text-ink-3">No preview yet</span>
                        </div>
                      )}

                      {isSelected && (
                        <span className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-control bg-accent text-accent-fg shadow-card">
                          <CheckIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}

                      {isApplying && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface/85 text-sm text-ink">
                          <Spinner />
                          <span>Applying template</span>
                        </div>
                      )}
                    </div>

                    <p className="mt-3 text-sm font-medium text-ink transition-colors duration-150 ease-out group-hover:text-accent">
                      {template.name}
                    </p>
                    {template.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-3">{template.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {template.category && <Badge>{capitalize(template.category)}</Badge>}
                      <Badge tone={!tier || tier === 'free' ? 'success' : 'accent'}>{tierLabel(tier)}</Badge>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* Empty state */}
        {filteredTemplates.length === 0 && !loading && (
          <div className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
            <DocumentTextIcon className="mx-auto h-8 w-8 text-ink-3" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold text-ink">
              {filterCategory === 'all' ? 'No templates yet' : 'No templates in this category'}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">
              {filterCategory === 'all'
                ? 'No templates are available right now. Try again later.'
                : `There are no ${activeCategoryLabel.toLowerCase()} templates yet.`
              }
            </p>
            {filterCategory !== 'all' && (
              <Button className="mt-5" onClick={() => setFilterCategory('all')}>
                Show all templates
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default TemplateSelection;
