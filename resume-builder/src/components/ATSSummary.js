import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ChevronDownIcon, CheckCircleIcon, ExclamationTriangleIcon, AdjustmentsHorizontalIcon, KeyIcon } from '@heroicons/react/24/outline';
import { apiHelpers } from '../services/api';
import aiService from '../services/aiService';
import AILoader from './annimations/AILoader';
import { useAuth } from '../contexts/AuthContext';
import { Badge, Button, Modal } from './ui';

const ATSSummary = ({ atsAnalysis, isGenerating = false, isNewAnalysis = false, resume = null, resumeId = null }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showAllKeywords, setShowAllKeywords] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingType, setProcessingType] = useState(null);
  const navigate = useNavigate();
  // Token balance and AI permission come from AuthContext
  const { canUseAI } = useAuth();
  const isTokenExhausted = !canUseAI;
  const { summary, projects, workExperience, skills, education, achievements } = resume;
  const { ats_warnings, missing_keywords, recommendations } = atsAnalysis;





  // Auto-open when new analysis is available
  useEffect(() => {
    if (atsAnalysis && atsAnalysis.overall_score !== null && isNewAnalysis) {
      setIsOpen(true);
    }
  }, [atsAnalysis, isNewAnalysis]);

  if (!atsAnalysis || atsAnalysis.overall_score === null) {
    return null;
  }

  // Same tones and labels as the score on the dashboard cards (resume-list.js).
  const getScoreTone = (score) => {
    if (score >= 80) return { text: 'text-success', bar: 'bg-success' };
    if (score >= 60) return { text: 'text-accent', bar: 'bg-accent' };
    if (score >= 40) return { text: 'text-warning', bar: 'bg-warning' };
    return { text: 'text-danger', bar: 'bg-danger' };
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return 'Strong match';
    if (score >= 60) return 'Good match';
    if (score >= 40) return 'Fair match';
    return 'Needs work';
  };

  const getScoreDescription = (score) => {
    if (score >= 80) return 'Your resume lines up well with the job requirements.';
    if (score >= 60) return 'Your resume lines up with most of the job requirements, with a few gaps to close.';
    if (score >= 40) return 'Your resume covers some of the job requirements. Work through the gaps below.';
    return 'Your resume needs more work to match the job requirements.';
  };

  const getCategoryWidth = (score, maxScore) => {
    return Math.min((score / maxScore) * 100, 100);
  };


  // Handle Adjust Tone action
  const handleAdjustTone = async () => {
    if (!resume || !resumeId) {
      toast.error('Resume data not available');
      return;
    }

    if (!canUseAI) {
      toast.error('You have no AI tokens left. Buy tokens to keep using AI.');
      return;
    }

    try {
      setIsProcessing(true);
      setProcessingType('adjust-tone');
      
      const response = await aiService.adjustTone(resumeId, {
        summary, projects, workExperience, education, achievements
      }, {ats_warnings, missing_keywords, recommendations}, ["summary", "workExperience", "projects", "education", "achievements"]);
      
      if (response.success) {
        
        // Store the AI-enhanced data in localStorage with a flag
        const aiEnhancedData = {
          ...response.data,
          _aiEnhanced: true,
          _enhancementType: 'adjust-tone',
          _timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('ai_enhanced_resume_data', JSON.stringify(aiEnhancedData));
        
        // Navigate to edit page
        navigate('/resume-form', { 
          state: { 
            resumeId, 
            editMode: true,
            fromAIEnhancement: true
          } 
        });
      } else {
        throw new Error(response.error || 'Failed to adjust tone');
      }
    } catch (error) {
      console.error('Adjust tone error:', error);
      toast.error(apiHelpers.formatError(error));
    } finally {
      setIsProcessing(false);
      setProcessingType(null);
    }
  };

  // Handle Enhance Keywords action
  const handleEnhanceKeywords = async () => {
    if (!resume || !resumeId) {
      toast.error('Resume data not available');
      return;
    }

    if (!canUseAI) {
      toast.error('You have no AI tokens left. Buy tokens to keep using AI.');
      return;
    }

    try {
      setIsProcessing(true);
      setProcessingType('enhance-keywords');
      
      const response = await aiService.enhanceKeywords(resumeId, {
        projects, workExperience, skills, education,
      }, {ats_warnings, missing_keywords, recommendations}, ["workExperience", "projects", "education", "skills"]);
      
      if (response.success) {
        
        // Store the AI-enhanced data in localStorage with a flag
        const aiEnhancedData = {
          ...response.data,
          _aiEnhanced: true,
          _enhancementType: 'enhance-keywords',
          _timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('ai_enhanced_resume_data', JSON.stringify(aiEnhancedData));
        
        // Navigate to edit page
        navigate('/resume-form', { 
          state: { 
            resumeId, 
            editMode: true,
            fromAIEnhancement: true
          } 
        });
      } else {
        throw new Error(response.error || 'Failed to enhance keywords');
      }
    } catch (error) {
      console.error('Enhance keywords error:', error);
      toast.error(apiHelpers.formatError(error));
    } finally {
      setIsProcessing(false);
      setProcessingType(null);
    }
  };

  const score = atsAnalysis.overall_score;
  const tone = getScoreTone(score);
  const categories = [
    { label: 'Skills match', value: atsAnalysis.category_scores.keyword_skill_match, max: 40 },
    { label: 'Experience', value: atsAnalysis.category_scores.experience_alignment, max: 20 },
    { label: 'Completeness', value: atsAnalysis.category_scores.section_completeness, max: 15 },
    { label: 'Projects', value: atsAnalysis.category_scores.project_impact, max: 10 },
    { label: 'Formatting', value: atsAnalysis.category_scores.formatting, max: 10 },
    { label: 'Bonus skills', value: atsAnalysis.category_scores.bonus_skills, max: 5 }
  ];
  const sectionTitle = 'text-sm font-semibold text-ink';
  const noTokensTitle = isTokenExhausted ? 'No AI tokens left. Buy tokens to continue.' : undefined;

  return (
    <section className="rounded-panel border border-line bg-surface shadow-card" aria-label="ATS score">
      <details
        open={isOpen}
        onToggle={(e) => setIsOpen(e.target.open)}
        className="group"
      >
        <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-panel p-5 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">ATS score</p>
            <p className="mt-1 flex items-baseline gap-1">
              <span className={`font-mono text-4xl font-medium tabular-nums tracking-tight ${tone.text}`}>{score}</span>
              <span className="font-mono text-sm tabular-nums text-ink-3">/100</span>
            </p>
            <p className={`mt-1 text-sm font-medium ${tone.text}`}>{getScoreLabel(score)}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden="true">
              <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.min(Math.max(score, 0), 100)}%` }} />
            </div>
          </div>
          <span className="mt-0.5 text-ink-3">
            <span className="sr-only">{isOpen ? 'Hide details' : 'Show details'}</span>
            <ChevronDownIcon
              className={`h-5 w-5 transition-transform duration-150 ease-out ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </span>
        </summary>

        <div className="space-y-5 px-5 pb-5">
          {/* Overall score */}
          <div className="border-t border-line pt-4">
            <p className="text-sm leading-relaxed text-ink-2">
              Your resume scored <span className="font-mono font-medium tabular-nums text-ink">{score}</span> out of 100. {getScoreDescription(score)}
            </p>
          </div>

          {/* Category scores */}
          <div className="border-t border-line pt-4">
            <h4 className={sectionTitle}>Category scores</h4>
            <dl className="mt-3 space-y-3">
              {categories.map((c) => (
                <div key={c.label}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <dt className="text-ink-2">{c.label}</dt>
                    <dd className="font-mono text-xs tabular-nums text-ink">{c.value}/{c.max}</dd>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-ink-2 transition-[width] duration-500 ease-out"
                      style={{ width: `${getCategoryWidth(c.value, c.max)}%` }}
                    />
                  </div>
                </div>
              ))}
            </dl>
          </div>

          {/* Missing keywords */}
          {atsAnalysis.missing_keywords && atsAnalysis.missing_keywords.length > 0 && (
            <div className="border-t border-line pt-4">
              <h4 className={sectionTitle}>Missing keywords</h4>
              <p className="mt-1 text-xs text-ink-3">Terms from the job description that your resume does not mention.</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {(showAllKeywords ? atsAnalysis.missing_keywords : atsAnalysis.missing_keywords.slice(0, 10)).map((keyword, index) => (
                  <Badge key={index} tone="neutral" className="border border-line">
                    {keyword}
                  </Badge>
                ))}
                {atsAnalysis.missing_keywords.length > 10 && !showAllKeywords && (
                  <Button variant="link" className="ml-1 text-xs" onClick={() => setShowAllKeywords(true)}>
                    {atsAnalysis.missing_keywords.length - 10} more
                  </Button>
                )}
                {showAllKeywords && atsAnalysis.missing_keywords.length > 10 && (
                  <Button variant="link" className="ml-1 text-xs" onClick={() => setShowAllKeywords(false)}>
                    Show less
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Strengths and weaknesses */}
          <div className="grid grid-cols-1 gap-5 border-t border-line pt-4 md:grid-cols-2 lg:grid-cols-1">
            <div>
              <h4 className={sectionTitle}>Strengths</h4>
              <ul className="mt-2 space-y-2">
                {atsAnalysis.strengths && atsAnalysis.strengths.length > 0 ? (
                  atsAnalysis.strengths.slice(0, 3).map((strength, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-ink-2">
                      <CheckCircleIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" aria-hidden="true" />
                      <span>{strength}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-ink-3">No strengths found.</li>
                )}
              </ul>
            </div>

            <div>
              <h4 className={sectionTitle}>Weaknesses</h4>
              <ul className="mt-2 space-y-2">
                {atsAnalysis.weaknesses && atsAnalysis.weaknesses.length > 0 ? (
                  atsAnalysis.weaknesses.slice(0, 3).map((weakness, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-ink-2">
                      <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-warning" aria-hidden="true" />
                      <span>{weakness}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-ink-3">No weaknesses found.</li>
                )}
              </ul>
            </div>
          </div>

          {/* ATS warnings (red-pen mark) and suggestions (plain list) */}
          {((atsAnalysis.ats_warnings && atsAnalysis.ats_warnings.length > 0) ||
            (atsAnalysis.recommendations && atsAnalysis.recommendations.length > 0)) && (
            <div className="space-y-4 border-t border-line pt-4">
              {atsAnalysis.ats_warnings && atsAnalysis.ats_warnings.length > 0 && (
                <div>
                  <h4 className={sectionTitle}>ATS warnings</h4>
                  <ul className="mt-2 space-y-2">
                    {atsAnalysis.ats_warnings.slice(0, 2).map((warning, index) => (
                      <li key={`warning-${index}`} className="flex items-start gap-2 text-sm text-ink-2">
                        <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-mark" aria-hidden="true" />
                        <span>{warning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {atsAnalysis.recommendations && atsAnalysis.recommendations.length > 0 && (
                <div>
                  <h4 className={sectionTitle}>Suggestions</h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink-2 marker:text-ink-3">
                    {atsAnalysis.recommendations.slice(0, 3).map((recommendation, index) => (
                      <li key={`rec-${index}`}>{recommendation}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* AI actions */}
          <div className="border-t border-line pt-4">
            <h4 className={sectionTitle}>Improve with AI</h4>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <Button
                icon={AdjustmentsHorizontalIcon}
                onClick={handleAdjustTone}
                disabled={isProcessing || isTokenExhausted}
                title={noTokensTitle}
                className="w-full"
              >
                {isTokenExhausted ? 'No tokens left' : 'Adjust tone'}
              </Button>
              <Button
                icon={KeyIcon}
                onClick={handleEnhanceKeywords}
                disabled={isProcessing || isTokenExhausted}
                title={noTokensTitle}
                className="w-full"
              >
                {isTokenExhausted ? 'No tokens left' : 'Add missing keywords'}
              </Button>
            </div>
            {isTokenExhausted ? (
              <p className="mt-3 rounded-control bg-warning-soft px-3 py-2 text-sm text-ink">
                You have no AI tokens left.{' '}
                <Link to="/payment" className="font-medium text-accent underline-offset-4 hover:underline">Buy tokens</Link>
                {' '}to keep using AI.
              </p>
            ) : (
              <p className="mt-2 text-xs text-ink-3">
                Each uses 1 AI token. The changes open in the editor, where you can review them before saving.
              </p>
            )}
          </div>
        </div>
      </details>

      {/* AI request in progress */}
      <Modal open={isProcessing} onClose={() => {}} dismissible={false} size="sm">
        <AILoader
          title={processingType === 'adjust-tone' ? 'Adjusting the tone' : 'Adding keywords'}
          subtitle={processingType === 'adjust-tone'
            ? 'Rewriting your text to match the job description. This usually takes 10 to 30 seconds.'
            : 'Adding keywords from the job description where they fit. This usually takes 10 to 30 seconds.'
          }
        />
      </Modal>
    </section>
  );
};

export default ATSSummary;
