import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, CheckIcon } from '@heroicons/react/24/outline';
import { Badge, Button, PageHeader } from './ui';

function ResumeTemplates() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('modern');
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const templates = {
    modern: [
      {
        id: 1,
        name: 'Sleek & Professional',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9kK5gdk9tK44kSP5YFnYEaTC_rteb8VPu1yXTFiYrzLq8y7KQd3cPJ6k6Jj35YqJn1CgnRZqSDulZ00olt1sBfYIbuvCr-gqgKfydfndMyA5QEQNnYqa4c3lJOVw-c1QEeDh5OVDFBiVQDyj_wAJYOFjcnBzjzcE2XaDWL-rIThjBVbU4ROWtdJJ1uyp_8JvhJl6terEfG8tybNMHh7avwGGKTW1CrlF3EDXdhiWRCT4ntGmgvYnwrU-HpXGhboHbnhgf7GVrUn6F'
      },
      {
        id: 2,
        name: 'Minimalist Design',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9SW-I-E21JhsLyzmEzLBzSN3QTwaz4xbh5zmHoKA6t080zzJ6r5BZBGFulPaDsRQcSZ3bXufmJp1QCrod4PE1LMDLhfn7_94Qn3-SwILRC1liqtq4cJD0WmFL_GOrgC7zvaWJPW5GTRmzjcKCv6fBf0QpSFByK6EMJgfbegaB0Bn2JqIzcT1ofjK5xNQ6yDZGwuULUC1ECfmvQfthQG_-e2vPIXs7KkkaCryZNQcKHSUKcF7FKn8fjBtEuhmiq6qRiUtPmbt9DNui'
      },
      {
        id: 3,
        name: 'Bold & Modern',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBYwMiPxm9dsPhx2oWfQsd8yPNEL9NvVX-qTRWZ9yN8djedbfx8AzwF3lLhIU9n9haj5njmMyFTyLwExKi6ERjfkYtuHogZ6kNMFTyn2Y8vCRMyYMXO3IWZVElRKZGG3Bz_mZBlCl-iMH8UGETSlkyXIqD74icFNxIv_e-duQ-doULURX5nWPP2bIX89--EkdvZhvqzD1pEsPCnNKYL-a9C87N953T20_RGzEYWeZx3hVvV4YPyvSjdHovDiOG7FkQcXI7wgxiXUoTa'
      }
    ],
    classic: [
      {
        id: 4,
        name: 'Traditional Classic',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9kK5gdk9tK44kSP5YFnYEaTC_rteb8VPu1yXTFiYrzLq8y7KQd3cPJ6k6Jj35YqJn1CgnRZqSDulZ00olt1sBfYIbuvCr-gqgKfydfndMyA5QEQNnYqa4c3lJOVw-c1QEeDh5OVDFBiVQDyj_wAJYOFjcnBzjzcE2XaDWL-rIThjBVbU4ROWtdJJ1uyp_8JvhJl6terEfG8tybNMHh7avwGGKTW1CrlF3EDXdhiWRCT4ntGmgvYnwrU-HpXGhboHbnhgf7GVrUn6F'
      },
      {
        id: 5,
        name: 'Elegant Classic',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9SW-I-E21JhsLyzmEzLBzSN3QTwaz4xbh5zmHoKA6t080zzJ6r5BZBGFulPaDsRQcSZ3bXufmJp1QCrod4PE1LMDLhfn7_94Qn3-SwILRC1liqtq4cJD0WmFL_GOrgC7zvaWJPW5GTRmzjcKCv6fBf0QpSFByK6EMJgfbegaB0Bn2JqIzcT1ofjK5xNQ6yDZGwuULUC1ECfmvQfthQG_-e2vPIXs7KkkaCryZNQcKHSUKcF7FKn8fjBtEuhmiq6qRiUtPmbt9DNui'
      }
    ],
    creative: [
      {
        id: 6,
        name: 'Creative Portfolio',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBYwMiPxm9dsPhx2oWfQsd8yPNEL9NvVX-qTRWZ9yN8djedbfx8AzwF3lLhIU9n9haj5njmMyFTyLwExKi6ERjfkYtuHogZ6kNMFTyn2Y8vCRMyYMXO3IWZVElRKZGG3Bz_mZBlCl-iMH8UGETSlkyXIqD74icFNxIv_e-duQ-doULURX5nWPP2bIX89--EkdvZhvqzD1pEsPCnNKYL-a9C87N953T20_RGzEYWeZx3hVvV4YPyvSjdHovDiOG7FkQcXI7wgxiXUoTa'
      },
      {
        id: 7,
        name: 'Artistic Design',
        image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9kK5gdk9tK44kSP5YFnYEaTC_rteb8VPu1yXTFiYrzLq8y7KQd3cPJ6k6Jj35YqJn1CgnRZqSDulZ00olt1sBfYIbuvCr-gqgKfydfndMyA5QEQNnYqa4c3lJOVw-c1QEeDh5OVDFBiVQDyj_wAJYOFjcnBzjzcE2XaDWL-rIThjBVbU4ROWtdJJ1uyp_8JvhJl6terEfG8tybNMHh7avwGGKTW1CrlF3EDXdhiWRCT4ntGmgvYnwrU-HpXGhboHbnhgf7GVrUn6F'
      }
    ]
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  const handleApplyTemplate = () => {
    if (selectedTemplate) {
      console.log('Applying template:', selectedTemplate);
      navigate('/resume-form', { state: { template: selectedTemplate } });
    }
  };

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template);
  };

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className="mx-auto max-w-page px-4 pb-32 pt-8 sm:px-6 lg:pt-10">
        <button
          type="button"
          onClick={handleBack}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-2 transition-colors duration-150 ease-out hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Resumes
        </button>

        <PageHeader
          eyebrow="Templates"
          title="Resume templates"
          description="Pick a layout to start a new resume with. You can change it later."
        />

        {/* Category filter */}
        <div role="group" aria-label="Filter templates by category" className="mb-6 flex flex-wrap gap-2">
          {Object.keys(templates).map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                className={`h-9 rounded-control border px-3 text-sm font-medium transition-colors duration-150 ease-out ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
                onClick={() => setActiveCategory(category)}
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </button>
            );
          })}
        </div>

        {/* Templates grid */}
        <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {templates[activeCategory].map((template) => {
            const isSelected = selectedTemplate?.id === template.id;
            return (
              <li key={template.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleTemplateSelect(template)}
                  className="group block w-full rounded-card text-left"
                >
                  {/* bg-white stays behind the thumbnail on purpose: the image is a
                      rendered resume page, which is white paper in every theme. */}
                  <div
                    className={`relative overflow-hidden rounded-card border bg-white shadow-card transition-colors duration-150 ease-out ${
                      isSelected ? 'border-accent ring-2 ring-accent' : 'border-line group-hover:border-line-strong'
                    }`}
                  >
                    <img
                      src={template.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="aspect-[1/1.414] w-full object-cover object-top"
                    />
                    {isSelected && (
                      <span className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-control bg-accent text-accent-fg shadow-card">
                        <CheckIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-medium text-ink transition-colors duration-150 ease-out group-hover:text-accent">
                    {template.name}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge>{activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1)}</Badge>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Apply bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface">
        <div className="mx-auto flex max-w-page flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-ink-2" aria-live="polite">
            {selectedTemplate ? (
              <>Selected: <span className="font-medium text-ink">{selectedTemplate.name}</span></>
            ) : (
              'No template selected'
            )}
          </p>
          <Button
            variant="brand"
            size="lg"
            onClick={handleApplyTemplate}
            disabled={!selectedTemplate}
            className="w-full sm:w-auto"
          >
            {selectedTemplate ? 'Apply template' : 'Select a template'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ResumeTemplates;
