import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import LoadingScreen from './annimations/LoadingScreen';
import {
  PlusIcon,
  DocumentTextIcon,
  PencilIcon,
  DocumentDuplicateIcon,
  ArrowDownTrayIcon,
  TrashIcon,
  EllipsisVerticalIcon,
  ChatBubbleLeftRightIcon,
  ExclamationTriangleIcon,
  ChartBarIcon,
  ArrowsRightLeftIcon,
  ReceiptRefundIcon,
  ShieldCheckIcon,
  ClipboardDocumentListIcon,
  CalendarIcon,
  EyeIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { resumeAPI, analyticsAPI, apiHelpers } from '../services/api';
import { createResumeModel } from '../models/dataModels';
import { toast } from 'react-toastify';
import ATSScoreModal from './ATSScoreModal';
import EmailVerification from './EmailVerification';
import { useAuth } from '../contexts/AuthContext';
import { PUBLIC_ROUTES } from '../constants/routes';
import { Badge, Button, Modal, Spinner } from './ui';
import NightBackdrop from './public/NightBackdrop';

const MAX_RESUMES = 3;

const formatDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

// A plain notice above the resume list (out of tokens, verify email, limit reached).
const Notice = ({ title, children, action, onDismiss }) => (
  <div className="relative mb-6 flex flex-col gap-4 rounded-card border border-warning/30 bg-warning-soft p-4 pr-12 sm:flex-row sm:items-center sm:justify-between sm:p-5 sm:pr-14">
    <div className="flex items-start gap-3">
      <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning" aria-hidden="true" />
      <div>
        <p className="font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-sm text-ink-2">{children}</p>
      </div>
    </div>
    {action && <div className="pl-8 sm:pl-0">{action}</div>}
    {onDismiss && (
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-3 hover:bg-raised hover:text-ink"
      >
        <XMarkIcon className="h-4 w-4" aria-hidden="true" />
      </button>
    )}
  </div>
);

// ATS score on a resume card: the real score if the resume was checked, otherwise a plain prompt.
const ATSScoreDisplay = ({ resume }) => {
  const score = resume.atsAnalysis?.overall_score;
  const hasScore = typeof score === 'number';

  const tone = !hasScore ? 'text-ink-3'
    : score >= 80 ? 'text-success'
      : score >= 60 ? 'text-accent'
        : score >= 40 ? 'text-warning'
          : 'text-danger';
  const label = !hasScore ? 'Not checked yet'
    : score >= 80 ? 'Strong match'
      : score >= 60 ? 'Good match'
        : score >= 40 ? 'Fair match'
          : 'Needs work';

  const circumference = 2 * Math.PI * 20;
  const offset = circumference - ((hasScore ? score : 0) / 100) * circumference;

  return (
    <div className="mt-5 flex items-center gap-3 rounded-control bg-raised/60 px-3 py-2.5">
      <div className="relative h-11 w-11 flex-shrink-0" aria-hidden="true">
        <svg className="h-11 w-11 -rotate-90" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r="20" fill="none" stroke="currentColor" strokeWidth="3" className="text-line-strong" />
          {hasScore && (
            <circle cx="22" cy="22" r="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
              className={tone} strokeDasharray={circumference} strokeDashoffset={offset} />
          )}
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center font-mono text-xs font-medium ${tone}`}>
          {hasScore ? score : '–'}
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">ATS score</p>
        <p className={`text-sm font-medium ${hasScore ? tone : 'text-ink-2'}`}>{hasScore ? `${score}/100 · ${label}` : label}</p>
      </div>
    </div>
  );
};

function ResumeList() {
  const navigate = useNavigate();
  const { user, updateUser, canUseAI, balance } = useAuth();
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [atsModalOpen, setAtsModalOpen] = useState(false);
  const [selectedResumeForAts, setSelectedResumeForAts] = useState(null);
  const [error, setError] = useState(null);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  // Out-of-tokens banner (never for BYOK users). Balance comes from AuthContext.
  const [showBanner, setShowBanner] = useState(true);
  const isTokenExhausted = !canUseAI;

  // Email verification state
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');

  // Email verification handlers
  const handleEmailVerificationSuccess = () => {
    setShowEmailVerification(false);
    setVerificationEmail('');
    toast.success('Email verified');
    // Update user data to reflect verified status
    if (user) {
      const updatedUser = { ...user, isEmailVerified: true };
      updateUser(updatedUser);
      apiHelpers.setCurrentUserData(updatedUser);
    }
  };

  const handleSkipEmailVerification = () => {
    setShowEmailVerification(false);
    setVerificationEmail('');
    toast.info('Email verification skipped. You can verify it later from your profile.');
  };

  // Check if email verification is required
  const isEmailVerificationRequired = () => {
    const userData = apiHelpers.getCurrentUserData();
    return userData && !userData.isEmailVerified;
  };

  // Sync user data from AuthContext to localStorage on component mount
  useEffect(() => {
    if (user) {
      apiHelpers.setCurrentUserData(user);
    }
  }, [user]);

  // Add refs to track state and prevent infinite loops
  const userRef = useRef(user);
  const updateUserRef = useRef(updateUser);

  // Update refs when values change
  useEffect(() => {
    userRef.current = user;
    updateUserRef.current = updateUser;
  }, [user, updateUser]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  // const [filters, setFilters] = useState({
  //   status: '',
  //   search: ''
  // });

  // Track if we're already fetching to prevent duplicate calls
  const isFetchingRef = useRef(false);
  // Ref for status dropdown to handle click outside
  const statusDropdownRef = useRef(null);
  // Ref to track dropdown button positions
  const dropdownButtonRefs = useRef({});
  // Track downloading resumes to show loaders
  const [downloadingResumes, setDownloadingResumes] = useState(new Set());
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [resumeToDelete, setResumeToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Check if user can create new resume - limit to 3 resumes
  const canCreateNewResume = () => {
    return resumes.length < MAX_RESUMES;
  };

  // No subscription limits for free plan

  // Handle click outside to close status dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if click is inside any dropdown or button
      const isInsideDropdown = event.target.closest('[data-dropdown]') ||
        event.target.closest('button[data-dropdown-button]') ||
        (statusDropdownRef.current && statusDropdownRef.current.contains(event.target));

      if (!isInsideDropdown) {
        if (showStatusDropdown) setShowStatusDropdown(false);
        if (openDropdownId) setOpenDropdownId(null);
      }
    };

    const handleEscapeKey = (event) => {
      if (event.key === 'Escape') {
        if (showStatusDropdown) setShowStatusDropdown(false);
        if (openDropdownId) setOpenDropdownId(null);
      }
    };

    const handleScroll = () => {
      if (showStatusDropdown) {
        setShowStatusDropdown(false);
      }
      if (openDropdownId) {
        setOpenDropdownId(null);
      }
    };

    if (showStatusDropdown || openDropdownId) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleEscapeKey);
      window.addEventListener('scroll', handleScroll, { passive: true });
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [showStatusDropdown, openDropdownId]);

  // const statusOptions = [
  //   { 
  //     value: '', 
  //     label: 'All Status', 
  //     icon: <Bars3Icon className="w-4 h-4" />,
  //     color: 'text-gray-600'
  //   },
  //   { 
  //     value: 'active', 
  //     label: 'Active', 
  //     icon: <CheckCircleIcon className="w-4 h-4" />,
  //     color: 'text-green-600'
  //   },
  //   { 
  //     value: 'published', 
  //     label: 'Published', 
  //     icon: <CheckCircleIcon className="w-4 h-4" />,
  //     color: 'text-blue-600'
  //   },
  //   { 
  //     value: 'draft', 
  //     label: 'Draft', 
  //     icon: <ClockIcon className="w-4 h-4" />,
  //     color: 'text-yellow-600'
  //   }
  // ];

  // const getSelectedOption = () => {
  //   return statusOptions.find(option => option.value === filters.status) || statusOptions[0];
  // };

  // const handleStatusSelect = (value) => {
  //   handleFilterChange('status', value);
  //   setShowStatusDropdown(false);
  // };

  const fetchResumes = useCallback(async () => {
    // Prevent duplicate calls
    if (isFetchingRef.current) {
      return;
    }

    try {
      isFetchingRef.current = true;
      setLoading(true);
      setError(null);

      const params = {
        page: pagination.page,
        limit: pagination.limit,
        // ...filters
      };

      const response = await resumeAPI.getResumes(params);

      if (response.success) {
        const resumeModels = response.data.resumes.map(resume => createResumeModel(resume));
        setResumes(resumeModels);
        setPagination(prev => ({
          ...prev,
          total: resumeModels.length,
          pages: response.data.pagination.pages
        }));
      } else {
        throw new Error(response.error || 'Failed to fetch resumes');
      }
    } catch (err) {
      const errorMessage = apiHelpers.formatError(err);
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [pagination.page, pagination.limit]);

  // Load resumes on component mount
  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  // Check for email verification requirement from registration
  useEffect(() => {
    const locationState = window.history.state?.usr;
    if (locationState?.requiresEmailVerification && locationState?.email) {
      setVerificationEmail(locationState.email);
      setShowEmailVerification(true);
      // Clear the state to prevent showing modal on refresh
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Update subscription info when resumes change (for reactive UI updates)
  useEffect(() => {
    // This effect ensures the UI updates when resume count changes
    // The subscription info is now managed by state
  }, [resumes.length]);


  // Handle error navigation - must be at top level to avoid hook rules violation
  useEffect(() => {
    if (error && resumes.length === 0) {
      navigate('/error', {
        state: {
          errorMessage: error,
          from: 'dashboard'
        }
      });
    }
  }, [error, resumes.length, navigate]);

  const handleCreateNew = () => {
    const userData = apiHelpers.getCurrentUserData();
    if (!userData) {
      toast.error('Please login to create a new resume');
      return;
    } else if (!userData.firstName || !userData.lastName || !userData.email) {
      toast.error('Please complete your profile before creating a new resume', {
        onClick: () => navigate('/profile'),
        closeButton: true,
        autoClose: 5000
      });
      return;
    } else if (!userData.isEmailVerified) {
      toast.error('Please verify your email address before creating a new resume', {
        onClick: () => navigate('/profile'),
        closeButton: true,
        autoClose: 5000
      });
      return;
    } else if (resumes.length >= 3) {
      toast.error('You have reached the maximum limit of 3 resumes. Please delete an existing resume to create a new one.', {
        closeButton: true,
        autoClose: 8000
      });
      return;
    }

    // Clear any existing form data from localStorage to ensure fresh form
    localStorage.removeItem('resume_form_data');
    // Navigate to resume form with fresh start state
    navigate('/resume-form', {
      state: { freshStart: true },
      replace: true
    });
  };

  // A published resume opens in the preview; a draft cannot be previewed yet,
  // so it opens in the editor.
  const handleResumeClick = (resumeId, resumeStatus) => {
    if (resumeStatus === 'draft') {
      handleEditResume(resumeId);
      return;
    }
    navigate(`/resume-preview/${resumeId}`);
  };

  const handleMenuClick = (e, resumeId) => {
    e.stopPropagation();
    // Store the button position for dropdown positioning
    dropdownButtonRefs.current[resumeId] = e.currentTarget;
    setOpenDropdownId(openDropdownId === resumeId ? null : resumeId);
  };

  const handleEditResume = (resumeId) => {
    navigate('/resume-form', { state: { resumeId, editMode: true } });
    setOpenDropdownId(null);
  };

  const handleDuplicateResume = async (resumeId) => {
    // Check resume limit before duplication
    if (resumes.length >= 3) {
      toast.error('You have reached the maximum limit of 3 resumes. Please delete an existing resume to duplicate this one.', {
        closeButton: true,
        autoClose: 8000
      });
      setOpenDropdownId(null);
      return;
    }

    try {
      const response = await resumeAPI.duplicateResume(resumeId);
      if (response.success) {
        toast.success('Resume duplicated');
        fetchResumes(); // Refresh the list
      } else {
        throw new Error(response.error || 'Failed to duplicate resume');
      }
    } catch (err) {
      const errorMessage = apiHelpers.formatError(err);
      toast.error(errorMessage);
    }
    setOpenDropdownId(null);
  };

  const handleDeleteResume = async (resumeId) => {
    const resume = resumes.find(r => r.id === resumeId);
    setResumeToDelete(resume);
    setShowDeleteModal(true);
    setOpenDropdownId(null);
  };

  const handleOpenAtsModal = (resumeId) => {
    const resume = resumes.find(r => r.id === resumeId);
    setSelectedResumeForAts(resume);
    setAtsModalOpen(true);
    setOpenDropdownId(null);
  };

  const handleCloseAtsModal = () => {
    setAtsModalOpen(false);
    setSelectedResumeForAts(null);
  };

  const handleAtsSuccess = () => {
    // Refresh the resumes list to get updated ATS data
    fetchResumes();
    // Navigate to resume preview page
    if (selectedResumeForAts) {
      navigate(`/resume-preview/${selectedResumeForAts.id}`);
    }
  };

  const confirmDeleteResume = async () => {
    if (!resumeToDelete) return;

    setIsDeleting(true);

    try {
      const response = await resumeAPI.deleteResume(resumeToDelete.id);
      if (response.success) {
        toast.success('Resume deleted');

        // Fetch updated resumes
        try {
          await fetchResumes();
        } catch (fetchError) {
          console.error('Failed to fetch resumes after delete:', fetchError);
          toast.error('Resume deleted but failed to refresh the list. Please refresh the page.');
        }

        // Close modal and reset state
        setShowDeleteModal(false);
        setResumeToDelete(null);
      } else {
        throw new Error(response.error || 'Failed to delete resume');
      }
    } catch (err) {
      const errorMessage = apiHelpers.formatError(err);
      toast.error(errorMessage);
      // Keep modal open on delete failure
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFeedback = () => {
    navigate('/feedback');
  };


  const handleDownload = async (resumeId) => {
    // Find the resume to check its status
    const resume = resumes.find(r => r.id === resumeId);
    if (!resume) {
      toast.error('Resume not found');
      return;
    }

    // Check if resume is in draft status
    if (resume.status === 'draft') {
      toast.error('Cannot download draft resumes. Please publish the resume first.');
      setOpenDropdownId(null);
      return;
    }

    // Add resume to downloading set to show loader
    setDownloadingResumes(prev => new Set(prev).add(resumeId));

    try {
      // Track download analytics

      const response = await resumeAPI.downloadPDF(resumeId);

      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `resume-${resumeId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      try {
        const downloadAnalytics = await analyticsAPI.trackResumeDownload(resumeId, 'pdf');
        resume.analytics.downloads = downloadAnalytics.data.downloads;
        resume.analytics.lastDownloaded = downloadAnalytics.data.lastDownloaded;
      } catch (analyticsError) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('Failed to track download:', analyticsError);
        }
      }

      toast.success('Resume downloaded');
    } catch (err) {
      const errorMessage = apiHelpers.formatError(err);

      toast.error(errorMessage);
    } finally {
      // Remove resume from downloading set
      setDownloadingResumes(prev => {
        const newSet = new Set(prev);
        newSet.delete(resumeId);
        return newSet;
      });
    }
    setOpenDropdownId(null);
  };



  // const handleToggleActive = async (resumeId, currentStatus) => {
  //   try {
  //     const response = await resumeAPI.toggleActive(resumeId);
  //     if (response.success) {
  //       toast.success(response.data.message);
  //       fetchResumes(); // Refresh the list
  //     } else {
  //       throw new Error(response.error || 'Failed to toggle resume status');
  //     }
  //   } catch (err) {
  //     const errorMessage = apiHelpers.formatError(err);
  //     toast.error(errorMessage);
  //   }
  //   setOpenDropdownId(null);
  // };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({
      ...prev,
      page: newPage
    }));
  };

  // const handleFilterChange = (key, value) => {
  //   setFilters(prev => ({
  //     ...prev,
  //     [key]: value
  //   }));
  //   setPagination(prev => ({
  //     ...prev,
  //     page: 1 // Reset to first page when filters change
  //   }));
  // };

  // const handleSearch = (e) => {
  //   e.preventDefault();
  //   fetchResumes();
  // };

  const getStatusDisplayText = (resume) => {
    if (resume.status === 'published') {
      return resume.isActive ? 'Active' : 'Published';
    }
    return resume.status.charAt(0).toUpperCase() + resume.status.slice(1);
  };

  // Loading state
  if (loading) {
    return (
      <LoadingScreen
        title="Loading your resumes"
        subtitle="Getting your drafts and published resumes."
      />
    );
  }

  // Error state - show loading while redirecting
  if (error && resumes.length === 0) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center bg-canvas">
        <div className="text-center max-w-md px-4">
          <Spinner className="mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-ink mb-1">Something went wrong</h2>
          <p className="text-ink-2">Taking you to the error page.</p>
        </div>
      </div>
    );
  }

  const publishedCount = resumes.filter((r) => r.status === 'published').length;
  const draftCount = resumes.filter((r) => r.status === 'draft').length;
  const stats = [
    { label: 'Resumes', value: resumes.length, suffix: ` / ${MAX_RESUMES}` },
    { label: 'Published', value: publishedCount },
    { label: 'Drafts', value: draftCount },
    user?.isOwnApiKey
      ? { label: 'AI', value: 'Own key' }
      : { label: 'AI tokens', value: balance?.total ?? 0 }
  ];
  const verifyFirst = isEmailVerificationRequired();
  const helpLinks = [
    ...(resumes.length > 0 ? [{ label: 'Share feedback', text: 'Tell us what to improve', icon: ChatBubbleLeftRightIcon, onClick: handleFeedback }] : []),
    { label: 'Cancellation and refunds', text: 'How refunds work', icon: ReceiptRefundIcon, onClick: () => navigate(PUBLIC_ROUTES.CANCELLATION_REFUNDS) },
    { label: 'Terms and conditions', text: 'Rules for using the service', icon: ClipboardDocumentListIcon, onClick: () => navigate(PUBLIC_ROUTES.TERMS_CONDITIONS) },
    { label: 'Privacy policy', text: 'How we handle your data', icon: ShieldCheckIcon, onClick: () => navigate(PUBLIC_ROUTES.PRIVACY_POLICY) }
  ];
  const menuItem = 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors duration-150 ease-out';
  const menuEnabled = `${menuItem} text-ink hover:bg-raised`;
  const menuDisabled = `${menuItem} text-ink-3 cursor-not-allowed`;

  return (
    <div className="min-h-screen bg-canvas pt-16">
      {/* Night band: greeting, title, main action and the numbers */}
      <section className="relative overflow-hidden bg-night text-night-ink" aria-labelledby="dashboard-title">
        <NightBackdrop />
        <div className="relative mx-auto max-w-page px-4 pb-8 pt-9 sm:px-6 lg:pb-10 lg:pt-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-night-ink-2">
                {user?.firstName ? `Welcome back, ${user.firstName}` : 'Dashboard'}
              </p>
              <h1 id="dashboard-title" className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-[2.6rem] sm:leading-[1.05]">
                My resumes
              </h1>
              <p className="mt-2 max-w-xl text-night-ink-2">
                Edit a resume, check it against a job description and download the PDF.
              </p>
            </div>
            {canCreateNewResume() && (
              <Button
                variant="highlight"
                size="lg"
                icon={PlusIcon}
                onClick={handleCreateNew}
                disabled={verifyFirst}
                title={verifyFirst ? 'Verify your email to create a resume' : undefined}
                className="self-start sm:self-auto"
              >
                {verifyFirst ? 'Verify email first' : 'New resume'}
              </Button>
            )}
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-night-line bg-night-line sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-night-2 px-4 py-3.5">
                <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-night-ink-2">{s.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">
                  {s.value}
                  {s.suffix && <span className="text-base font-normal text-night-ink-2">{s.suffix}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10">
        {isTokenExhausted && showBanner && (
          <Notice
            title="You have 0 AI tokens left"
            onDismiss={() => setShowBanner(false)}
            action={(
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="brand" to="/payment">Buy tokens</Button>
                <Button size="sm" to="/profile">Add my own key</Button>
              </div>
            )}
          >
            Buy a token pack, or add your own Gemini API key in your profile to keep using AI. With your own key, your provider bills you, not us.
          </Notice>
        )}

        {verifyFirst && (
          <Notice
            title="Verify your email"
            action={<Button size="sm" variant="brand" onClick={() => navigate('/profile')}>Verify email</Button>}
          >
            Verify your email address to create and manage resumes.
          </Notice>
        )}

        {!canCreateNewResume() && (
          <Notice title={`You have used all ${MAX_RESUMES} resumes`}>
            Delete a resume to create a new one.
          </Notice>
        )}

        {resumes.length > 0 ? (
          <>
            <h2 className="sr-only">Your resumes</h2>
            <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {resumes.map((resume) => {
                const isDraft = resume.status === 'draft';
                const isPublished = resume.status === 'published';
                const downloading = downloadingResumes.has(resume.id);
                const menuOpen = openDropdownId === resume.id;
                return (
                  <li
                    key={resume.id}
                    data-resume-id={resume.id}
                    className="group relative flex flex-col rounded-card border border-line bg-surface shadow-card transition-colors duration-150 ease-out hover:border-line-strong"
                  >
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <Badge tone={isPublished ? 'success' : isDraft ? 'warning' : 'neutral'}>
                          {getStatusDisplayText(resume)}
                        </Badge>
                        <button
                          type="button"
                          onClick={(e) => handleMenuClick(e, resume.id)}
                          className="relative z-10 -mr-1.5 -mt-1.5 inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-3 transition-colors duration-150 ease-out hover:bg-raised hover:text-ink"
                          aria-label={`More actions for ${resume.title}`}
                          aria-haspopup="menu"
                          aria-expanded={menuOpen}
                          data-dropdown-button
                        >
                          <EllipsisVerticalIcon className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>

                      <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight text-ink">
                        {/* Stretched over the card: the whole card opens the resume. */}
                        <button
                          type="button"
                          onClick={() => handleResumeClick(resume.id, resume.status)}
                          className="line-clamp-2 text-left after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent"
                        >
                          {resume.title}
                        </button>
                      </h3>
                      <p className="mt-1 font-mono text-xs text-ink-3">{resume.template?.name || 'Default template'}</p>

                      <ATSScoreDisplay resume={resume} />

                      <dl className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-5 text-xs text-ink-3">
                        <div className="flex items-center gap-1.5">
                          <dt><CalendarIcon className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Updated</span></dt>
                          <dd className="tabular-nums">{formatDate(resume.updatedAt)}</dd>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <dt><EyeIcon className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Views</span></dt>
                          <dd className="tabular-nums">{resume.analytics?.views || 0}</dd>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <dt><ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Downloads</span></dt>
                          <dd className="tabular-nums">{resume.analytics?.downloads || 0}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className={`relative z-10 grid gap-1 border-t border-line p-2 ${isPublished ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      <Button size="sm" variant="ghost" icon={PencilIcon} onClick={() => handleEditResume(resume.id)}>
                        Edit
                      </Button>
                      {isPublished && (
                        <Button size="sm" variant="ghost" icon={ChartBarIcon} onClick={() => handleOpenAtsModal(resume.id)}>
                          ATS check
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={ArrowDownTrayIcon}
                        loading={downloading}
                        disabled={isDraft}
                        onClick={() => handleDownload(resume.id)}
                        title={isDraft ? 'Publish the resume to download it' : 'Download PDF'}
                      >
                        PDF
                      </Button>
                    </div>

                    {menuOpen && createPortal(
                      <div
                        role="menu"
                        aria-label={`Actions for ${resume.title}`}
                        className="fixed z-[90] w-52 overflow-hidden rounded-card border border-line bg-surface py-1 shadow-pop"
                        data-dropdown="resume"
                        style={{
                          top: dropdownButtonRefs.current[resume.id] ? dropdownButtonRefs.current[resume.id].getBoundingClientRect().bottom + 6 : 0,
                          right: dropdownButtonRefs.current[resume.id] ? window.innerWidth - dropdownButtonRefs.current[resume.id].getBoundingClientRect().right : 0
                        }}
                      >
                        <button type="button" role="menuitem" className={menuEnabled} onClick={(e) => { e.stopPropagation(); handleEditResume(resume.id); }}>
                          <PencilIcon className="h-4 w-4 text-ink-3" aria-hidden="true" /> Edit resume
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isDraft}
                          className={isDraft ? menuDisabled : menuEnabled}
                          onClick={(e) => { e.stopPropagation(); navigate(`/template-selection/${resume.id}`); }}
                        >
                          <ArrowsRightLeftIcon className="h-4 w-4 text-ink-3" aria-hidden="true" /> Change template
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isDraft || !canCreateNewResume()}
                          className={isDraft || !canCreateNewResume() ? menuDisabled : menuEnabled}
                          onClick={(e) => { e.stopPropagation(); handleDuplicateResume(resume.id); }}
                          title={!canCreateNewResume() ? `You can have up to ${MAX_RESUMES} resumes. Delete one to duplicate this one.` : ''}
                        >
                          <DocumentDuplicateIcon className="h-4 w-4 text-ink-3" aria-hidden="true" />
                          {!canCreateNewResume() ? 'Duplicate (limit reached)' : 'Duplicate'}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isDraft || downloading}
                          className={isDraft || downloading ? menuDisabled : menuEnabled}
                          onClick={(e) => { e.stopPropagation(); handleDownload(resume.id); }}
                          title={isDraft ? 'Publish the resume to download it' : 'Download PDF'}
                        >
                          {downloading ? <Spinner size="sm" /> : <ArrowDownTrayIcon className="h-4 w-4 text-ink-3" aria-hidden="true" />}
                          {downloading ? 'Downloading' : 'Download PDF'}
                        </button>
                        <button type="button" role="menuitem" className={menuEnabled} onClick={(e) => { e.stopPropagation(); handleOpenAtsModal(resume.id); }}>
                          <ChartBarIcon className="h-4 w-4 text-ink-3" aria-hidden="true" /> ATS check
                        </button>
                        <div className="my-1 border-t border-line" role="separator" />
                        <button
                          type="button"
                          role="menuitem"
                          className={`${menuItem} text-danger hover:bg-danger-soft`}
                          onClick={(e) => { e.stopPropagation(); handleDeleteResume(resume.id); }}
                        >
                          <TrashIcon className="h-4 w-4" aria-hidden="true" /> Delete
                        </button>
                      </div>,
                      document.body
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="rounded-panel border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
            <DocumentTextIcon className="mx-auto h-8 w-8 text-ink-3" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-ink">Create your first resume</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">
              Start from scratch, or import an existing PDF or Word resume in the editor. Pick a template and download a PDF when you're done.
            </p>
            {canCreateNewResume() && (
              <Button variant="brand" icon={PlusIcon} className="mt-6" onClick={handleCreateNew} disabled={verifyFirst}>
                {verifyFirst ? 'Verify your email to start' : 'Create your first resume'}
              </Button>
            )}
          </div>
        )}

        {pagination.pages > 1 && (
          <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-2">
            <Button size="sm" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Previous</Button>
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
              <Button
                key={page}
                size="sm"
                variant={page === pagination.page ? 'brand' : 'secondary'}
                aria-current={page === pagination.page ? 'page' : undefined}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </Button>
            ))}
            <Button size="sm" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === pagination.pages}>Next</Button>
          </nav>
        )}

        <section aria-labelledby="help-title" className="mt-12 border-t border-line pt-8">
          <h2 id="help-title" className="font-mono text-xs uppercase tracking-[0.14em] text-ink-3">Help and policies</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {helpLinks.map(({ label, text, icon: Icon, onClick }) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={onClick}
                  className="flex h-full w-full items-start gap-3 rounded-card border border-line bg-surface p-4 text-left transition-colors duration-150 ease-out hover:border-line-strong hover:bg-raised"
                >
                  <Icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-ink-3" aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-medium text-ink">{label}</span>
                    <span className="mt-0.5 block text-xs text-ink-2">{text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Modal
        open={showDeleteModal && !!resumeToDelete}
        onClose={() => {
          if (!isDeleting) {
            setShowDeleteModal(false);
            setResumeToDelete(null);
          }
        }}
        title="Delete this resume?"
        size="sm"
        footer={(
          <>
            <Button
              onClick={() => { setShowDeleteModal(false); setResumeToDelete(null); }}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button variant="danger" icon={TrashIcon} loading={isDeleting} onClick={confirmDeleteResume}>
              {isDeleting ? 'Deleting' : 'Delete resume'}
            </Button>
          </>
        )}
      >
        <p className="text-ink-2">
          <span className="font-medium text-ink">{resumeToDelete?.title}</span> will be deleted, with its views,
          downloads and ATS results. This cannot be undone.
        </p>
      </Modal>

      {/* ATS Score Modal */}
      <ATSScoreModal
        isOpen={atsModalOpen}
        onClose={handleCloseAtsModal}
        resumeId={selectedResumeForAts?.id}
        onSuccess={handleAtsSuccess}
      />

      {/* Email Verification Modal */}
      <EmailVerification
        isOpen={showEmailVerification}
        onClose={handleSkipEmailVerification}
        email={verificationEmail}
        onVerificationSuccess={handleEmailVerificationSuccess}
        onSkip={handleSkipEmailVerification}
        type="registration"
        showSkip={true}
      />
    </div>
  );
}

export default ResumeList;
