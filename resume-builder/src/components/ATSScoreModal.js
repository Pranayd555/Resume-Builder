import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ChartBarIcon, DocumentTextIcon, DocumentArrowUpIcon, XCircleIcon } from '@heroicons/react/24/outline';
import CustomCKEditorComponent from './customCkeditor.js';
import AILoader from './annimations/AILoader';
import { apiHelpers } from '../services/api';
import aiService from '../services/aiService';
import { useAuth } from '../contexts/AuthContext';
import { Button, Modal } from './ui';

const ATSScoreModal = ({
  isOpen,
  onClose,
  resumeId,
  onSuccess
}) => {
  const [atsJobDescription, setAtsJobDescription] = useState('');
  const [atsFile, setAtsFile] = useState(null);
  const [atsInputType, setAtsInputType] = useState('text'); // 'text' or 'file'
  const [atsGenerating, setAtsGenerating] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  // Token balance and AI permission come from AuthContext
  const { canUseAI } = useAuth();
  const isTokenExhausted = !canUseAI;

  // Helper function to strip HTML tags from CKEditor content
  const stripHtmlTags = (html) => {
    if (!html) return '';
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText || '';
  };


  // Handle modal close
  const handleClose = () => {
    if (!atsGenerating) {
      onClose();
    }
  };

  // Handle successful API response
  const handleSuccess = () => {
    // Reset form
    setAtsJobDescription('');
    setAtsFile(null);
    setAtsInputType('text');
    setAtsGenerating(false);

    // Close modal
    onClose();

    // Call success callback if provided
    if (onSuccess) {
      onSuccess();
    }
  };

  // Handle API error
  const handleError = (error) => {
    console.error('ATS Score Error:', error);
    // Use the standard error formatting from apiHelpers
    const errorMessage = apiHelpers.formatError(error);
    toast.error(errorMessage);
    setAtsGenerating(false);
    // Modal stays open for retry
  };

  // Handle form submission
  const handleSubmit = async () => {
    // Check if tokens are exhausted
    if (!canUseAI) {
      toast.error('You have no AI tokens left. Buy tokens to keep using AI.');
      return;
    }

    try {
      setAtsGenerating(true);

      // Prepare data for API call
      const jobDescription = atsInputType === 'text' ? stripHtmlTags(atsJobDescription) : null;
      const jobDescriptionFile = atsInputType === 'file' ? atsFile : null;

      // Call the ATS score API
      await aiService.generateATSScore(
        resumeId,
        atsInputType,
        jobDescription,
        jobDescriptionFile
      );

      toast.success('Your ATS score is ready.');
      handleSuccess();

    } catch (error) {
      handleError(error);
    }
  };

  if (!isOpen) return null;

  const jdEmpty = atsInputType === 'text' ? !stripHtmlTags(atsJobDescription).trim() : !atsFile;
  const optionClass = (active) =>
    `flex-1 rounded-card border p-3 text-left transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${
      active ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-line-strong hover:bg-raised'
    }`;

  const acceptFile = (file) => {
    if (!file) return;
    const okType = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ].includes(file.type);
    const okExt = ['.pdf', '.docx'].some((ext) => file.name.toLowerCase().endsWith(ext));
    if (okType || okExt) setAtsFile(file);
    else toast.error('Please upload a PDF or DOCX file. Save old .doc files as .docx first.');
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      dismissible={!atsGenerating}
      size="lg"
      title="Check ATS score"
      description="Compare this resume with a job description. Uses 1 AI token."
      footer={atsGenerating ? null : (
        <>
          <Button onClick={handleClose}>Cancel</Button>
          <Button
            variant="brand"
            icon={ChartBarIcon}
            onClick={handleSubmit}
            disabled={isTokenExhausted || jdEmpty}
            title={isTokenExhausted ? 'No AI tokens left. Buy tokens to continue.' : undefined}
          >
            {isTokenExhausted ? 'No tokens left' : 'Check ATS score'}
          </Button>
        </>
      )}
    >
      {atsGenerating ? (
        <div className="flex h-[360px] items-center justify-center">
          <AILoader
            title="Checking your resume"
            subtitle="We compare your resume with common ATS rules. This usually takes 10 to 30 seconds."
          />
        </div>
      ) : (
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">Job description</legend>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setAtsInputType('text')}
                aria-pressed={atsInputType === 'text'}
                className={optionClass(atsInputType === 'text')}
              >
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                  <DocumentTextIcon className="h-5 w-5 text-ink-3" aria-hidden="true" /> Paste text
                </span>
                <span className="mt-0.5 block pl-7 text-xs text-ink-2">Copy the job post and paste it here</span>
              </button>
              <button
                type="button"
                onClick={() => setAtsInputType('file')}
                aria-pressed={atsInputType === 'file'}
                className={optionClass(atsInputType === 'file')}
              >
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                  <DocumentArrowUpIcon className="h-5 w-5 text-ink-3" aria-hidden="true" /> Upload a file
                </span>
                <span className="mt-0.5 block pl-7 text-xs text-ink-2">A PDF or DOCX of the job description</span>
              </button>
            </div>
          </fieldset>

          {atsInputType === 'text' && (
            <div>
              <div className="overflow-hidden rounded-control border border-line-strong">
                <CustomCKEditorComponent
                  value={atsJobDescription}
                  onChange={setAtsJobDescription}
                  placeholder="Paste the job description here..."
                  className="ats-editor"
                  disabled={atsGenerating}
                  showAIButton={false}
                />
              </div>
              <p className="mt-1.5 text-xs text-ink-3">Formatting is fine. Long job descriptions work too.</p>
            </div>
          )}

          {atsInputType === 'file' && (
            <div
              className={`relative rounded-card border-2 border-dashed p-6 text-center transition-colors duration-150 ease-out ${
                dragOver ? 'border-accent bg-accent-soft' : atsFile ? 'border-success/50 bg-success-soft' : 'border-line-strong hover:border-ink-3'
              }`}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }}
              onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(false); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragOver(false);
                acceptFile(e.dataTransfer.files[0]);
              }}
            >
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => acceptFile(e.target.files[0])}
                className="sr-only"
                id="ats-file-input"
              />
              <label htmlFor="ats-file-input" className="flex cursor-pointer flex-col items-center">
                <DocumentArrowUpIcon className={`mb-2 h-9 w-9 ${atsFile ? 'text-success' : 'text-ink-3'}`} aria-hidden="true" />
                <span className="text-sm font-medium text-ink">{atsFile ? atsFile.name : 'Choose a file or drop it here'}</span>
                <span className="mt-1 font-mono text-xs text-ink-3">PDF or DOCX</span>
              </label>
              {atsFile && (
                <button
                  type="button"
                  onClick={() => setAtsFile(null)}
                  className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-3 hover:bg-raised hover:text-danger"
                  aria-label="Remove file"
                >
                  <XCircleIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {isTokenExhausted && (
            <p className="rounded-control bg-warning-soft px-3 py-2 text-sm text-ink">
              You have no AI tokens left.{' '}
              <Link to="/payment" className="font-medium text-accent underline-offset-4 hover:underline">Buy tokens</Link>
              {' '}to keep using AI.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
};

export default ATSScoreModal;
