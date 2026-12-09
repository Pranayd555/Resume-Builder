import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { resumeAPI, analyticsAPI } from '../services/api';
import TemplateStylingControls from './TemplateStylingControls';
import PDFViewer from './PDFViewer';
import { AdjustmentsHorizontalIcon, ArrowLeftIcon, ArrowsRightLeftIcon, DocumentArrowDownIcon, DocumentTextIcon, PencilSquareIcon, ChartBarIcon } from '@heroicons/react/24/outline';
import ATSScoreModal from './ATSScoreModal';
import ATSSummary from './ATSSummary';
import { Button, Modal, Spinner } from './ui';


function ResumePreviewEnhanced() {
  const { resumeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState('');
  const [showStylingControls, setShowStylingControls] = useState(false);
  const [showMobileStylingPopup, setShowMobileStylingPopup] = useState(false);
  const [hasTemplate, setHasTemplate] = useState(false);
  
  // ATS Score modal state
  const [showATSModal, setShowATSModal] = useState(false);
  const [isNewATSAnalysis, setIsNewATSAnalysis] = useState(false);
  
  // Template styling state
  const [defaultTemplateStyling, setDefaultTemplateStyling] = useState(null);
  
  // PDF preview state
  const [pdfData, setPdfData] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  // Load PDF preview
  const loadPDFPreview = useCallback(async () => {
    try {
      setPdfLoading(true);
      // Add cache-busting parameter to force fresh PDF generation
      const timestamp = Date.now();
      const response = await resumeAPI.downloadPDF(resumeId, timestamp);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPdfData({ blob, url });
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || 'Failed to load PDF preview';
      toast.error(errorMessage);
    } finally {
      setPdfLoading(false);
    }
  }, [resumeId]);

  // Download PDF using cached data
  const handleDownloadPDF = useCallback(async () => {
    try {
      setDownloading(true);
      setDownloadFormat('pdf');
      
      // Track download analytics
      try {
        await analyticsAPI.trackResumeDownload(resumeId, 'pdf');
      } catch (analyticsError) {
        console.warn('Failed to track download:', analyticsError);
      }
      
      if (pdfData) {
        // Use cached PDF data
        const link = document.createElement('a');
        link.href = pdfData.url;
        link.download = `${resume?.title || 'resume'}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Fallback to API call if no cached data
        const response = await resumeAPI.downloadPDF(resumeId);
        const blob = new Blob([response.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${resume?.title || 'resume'}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
      
      toast.success('PDF downloaded');
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || 'Download failed';
      toast.error(errorMessage);
    } finally {
      setDownloading(false);
      setDownloadFormat('');
    }
  }, [resumeId, resume?.title, pdfData]);

  // Edit function
  const handleEdit = useCallback(() => {
    navigate('/resume-form', { state: { resumeId, editMode: true } });
  }, [resumeId, navigate]);

  // Back to list function
  const handleBackToList = useCallback(() => {
    navigate('/dashboard');
  }, [navigate]);

  // Styling update function with debounced PDF reload
  const handleStylingUpdate = useCallback(async (updatedResume) => {
    try {
      setResume(updatedResume);
      
      // Reload PDF preview with updated styling
      await loadPDFPreview();
    } catch (error) {
      console.error('Error updating preview after styling change:', error);
      toast.error('Failed to update preview after styling change');
    }
  }, [loadPDFPreview]);

  // Select new template function
  const handleSelectNewTemplate = useCallback(() => {
    navigate(`/template-selection/${resumeId}`);
  }, [resumeId, navigate]);

  // Handle design settings button click
  const handleDesignSettingsClick = useCallback(() => {
    // Check if we're on mobile/small (screen width < 768px)
    if (window.innerWidth < 768) {
      setShowMobileStylingPopup(true);
    } else {
      setShowStylingControls(!showStylingControls);
    }
  }, [showStylingControls]);

  // Handle window resize to switch between modal and sidebar
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        // On medium+ screens, close modal and show sidebar if it was open
        if (showMobileStylingPopup) {
          setShowMobileStylingPopup(false);
          setShowStylingControls(true);
        }
      } else {
        // On small screens, close sidebar
        setShowStylingControls(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [showMobileStylingPopup]);

  // Close mobile styling popup
  const handleCloseMobileStylingPopup = useCallback(() => {
    setShowMobileStylingPopup(false);
    // Reset the settings button state when modal closes
    setShowStylingControls(false);
  }, []);

  // Memoized error handler for PDFViewer to prevent re-renders
  const handlePDFError = useCallback((error) => {
    console.error('PDF Viewer error:', error);
    toast.error('Failed to load PDF preview');
  }, []);

  // Fetch resume data and load PDF preview
  useEffect(() => {
    const fetchResumePreview = async () => {
      try {
        setLoading(true);
        let resumeData;
          const resumeResp = await resumeAPI.getResumeById(resumeId);
          if (resumeResp?.success !== false && resumeResp?.data) {
            resumeData = resumeResp.data.resume || resumeResp.data;
            setResume(resumeData);
            setHasTemplate(!!resumeData?.template);
          }
        // }

        if (resumeData) {
          // Store default template styling data if available
          if (resumeData.template?.styling) {
            setDefaultTemplateStyling({
              headerLevel: 'h3',
              headerFontSize: 18,
              fontSize:  14,
              lineSpacing: 1.3,
              sectionSpacing: 1
            });
          }
        }
        
        // Load PDF preview
        await loadPDFPreview();
        
        // Track resume view
        try {
          await analyticsAPI.trackResumeView(resumeId);
        } catch (analyticsError) {
          console.warn('Failed to track resume view:', analyticsError);
        }
        
      } catch (error) {
        console.error('Failed to load resume data:', error);
        toast.error('Failed to load preview');
        setTimeout(() => navigate('/dashboard'), 0);
      } finally {
        setLoading(false);
      }
    };

    if (resumeId) {
      fetchResumePreview();
    }
  }, [resumeId, navigate, loadPDFPreview, location.state]);

  // Cleanup PDF URL on unmount
  useEffect(() => {
    return () => {
      if (pdfData?.url) {
        URL.revokeObjectURL(pdfData.url);
      }
    };
  }, [pdfData]);


  if (loading) {
    return (
      <div className="min-h-screen bg-canvas pt-16">
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center" role="status">
          <Spinner size="lg" className="text-ink-3" />
          <p className="text-sm text-ink-2">Loading your resume</p>
        </div>
      </div>
    );
  }

  const category = resume?.template?.category
    ? resume.template.category.charAt(0).toUpperCase() + resume.template.category.slice(1)
    : '';
  const hasAts = Boolean(resume?.atsAnalysis) && resume.atsAnalysis.overall_score !== null;
  const hasAside = hasAts || showStylingControls;
  const settingsOpen = showStylingControls || showMobileStylingPopup;
  const isDownloadingPdf = downloading && downloadFormat === 'pdf';
  // Label shown from sm up; on phones the button shows only its icon.
  const label = (text) => (
    <>
      <span className="hidden sm:inline">{text}</span>
      <span className="sr-only sm:hidden">{text}</span>
    </>
  );

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className="mx-auto max-w-page px-4 py-5 sm:px-6 lg:py-8">
        {/* Top bar: back, then the page actions */}
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" icon={ArrowLeftIcon} onClick={handleBackToList} className="-ml-2 h-10 sm:h-8">
            Resumes
          </Button>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="sm" icon={PencilSquareIcon} onClick={handleEdit} className="h-10 sm:h-8" title="Edit details">
              {label('Edit')}
            </Button>
            {hasTemplate && (
              <Button variant="ghost" size="sm" icon={ArrowsRightLeftIcon} onClick={handleSelectNewTemplate} className="h-10 sm:h-8" title="Change template">
                {label('Change template')}
              </Button>
            )}
            <Button variant="secondary" size="sm" icon={ChartBarIcon} onClick={() => setShowATSModal(true)} className="h-10 sm:h-8" title="Check ATS score">
              {label('ATS check')}
            </Button>
            <Button
              variant="brand"
              size="sm"
              icon={DocumentArrowDownIcon}
              onClick={handleDownloadPDF}
              disabled={downloading}
              loading={isDownloadingPdf}
              className="h-10 sm:h-8"
            >
              <span className="hidden sm:inline">Download PDF</span>
              <span className="sm:hidden">PDF</span>
            </Button>
          </div>
        </div>

        {/* Title */}
        <div className="mt-6">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-3">
            Preview{resume?.template?.name ? ` · ${resume.template.name}` : ''}
          </p>
          <h1 className="mt-2 break-words text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">
            {resume?.title}
          </h1>
          <p className="mt-2 text-sm text-ink-2">
            {category ? `${category} template. ` : ''}This is exactly how your PDF will look.
          </p>
        </div>

        {/* Main content: the resume, with ATS summary and styling controls beside it */}
        <div className={`mt-6 grid grid-cols-1 gap-6 ${hasAside ? 'lg:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}>
          {/* Resume preview */}
          <section
            aria-label="Resume preview"
            className="order-2 min-w-0 overflow-hidden rounded-panel border border-line bg-surface shadow-card lg:order-1"
          >
            {pdfLoading ? (
              <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-8 text-center" role="status">
                <Spinner size="lg" className="text-ink-3" />
                <p className="text-sm text-ink-2">Preparing the PDF preview</p>
              </div>
            ) : pdfData ? (
              <PDFViewer
                pdfUrl={pdfData.url}
                showLoader={false}
                onError={handlePDFError}
                settingsButton={
                  <Button
                    variant="secondary"
                    icon={AdjustmentsHorizontalIcon}
                    onClick={handleDesignSettingsClick}
                    aria-expanded={settingsOpen}
                  >
                    {label(settingsOpen ? 'Hide settings' : 'Design settings')}
                  </Button>
                }
              />
            ) : (
              <div className="flex min-h-[40vh] flex-col items-center justify-center p-8 text-center">
                <DocumentTextIcon className="h-8 w-8 text-ink-3" aria-hidden="true" />
                <h2 className="mt-3 text-base font-semibold text-ink">No preview available</h2>
                <p className="mt-1 max-w-sm text-sm text-ink-2">We could not load the PDF preview. Refresh the page to try again.</p>
              </div>
            )}
          </section>

          {hasAside && (
            <aside
              className={`order-1 grid min-w-0 content-start gap-6 lg:order-2 ${
                hasAts && showStylingControls ? 'md:grid-cols-2 lg:grid-cols-1' : ''
              }`}
            >
              {/* ATS summary */}
              {resume && resume.atsAnalysis && (
                <ATSSummary
                  atsAnalysis={resume.atsAnalysis}
                  isNewAnalysis={isNewATSAnalysis}
                  resume={resume}
                  resumeId={resumeId}
                />
              )}

              {/* Styling controls - side panel on medium+ screens (768px+) */}
              {showStylingControls && (
                <div className="hidden md:block">
                  <TemplateStylingControls
                    resumeId={resumeId}
                    currentStyling={resume?.styling}
                    onStylingUpdate={handleStylingUpdate}
                    defaultStyling={defaultTemplateStyling}
                  />
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {/* Styling controls on small screens */}
      <Modal
        open={showMobileStylingPopup}
        onClose={handleCloseMobileStylingPopup}
        title="Template styling"
        size="md"
      >
        <TemplateStylingControls
          resumeId={resumeId}
          currentStyling={resume?.styling}
          onStylingUpdate={handleStylingUpdate}
          defaultStyling={defaultTemplateStyling}
          onClose={handleCloseMobileStylingPopup}
        />
      </Modal>

      {/* ATS Score Modal */}
      <ATSScoreModal
        isOpen={showATSModal}
        onClose={() => setShowATSModal(false)}
        resumeId={resumeId}
        onSuccess={async () => {
          console.log('ATS Score generation completed successfully');
          // Set flag to indicate new analysis
          setIsNewATSAnalysis(true);
          // Refresh resume data to show updated ATS analysis
          try {
            const resumeResp = await resumeAPI.getResumeById(resumeId);
            if (resumeResp?.success !== false && resumeResp?.data) {
              const updatedResume = resumeResp.data.resume || resumeResp.data;
              setResume(updatedResume);
            }
          } catch (error) {
            console.error('Failed to refresh resume data:', error);
          }
          // Reset the flag after a short delay
          setTimeout(() => setIsNewATSAnalysis(false), 1000);
        }}
      />
    </div>
  );
}

export default ResumePreviewEnhanced;
