import React, { useState, useEffect, useRef, useCallback, useId } from 'react';
import { useNavigate, useLocation, Link, useBlocker } from 'react-router-dom';
import { resumeAPI, apiHelpers, uploadAPI } from '../services/api';
import { toast } from 'react-toastify';
import { validators, sanitizePhoneInput } from '../models/dataModels';
import {
  validateResumeEntries,
  prepareResumePayload,
  normalizeImportedResume,
  toEditorHtml,
  mapServerErrors,
  stepForErrorKey,
  describeErrorKey,
  gpaError,
  isBlankRow,
  isDateOrderValid
} from '../utils/resumeValidation';
import { useFormScroll, useScrollToTop } from '../hooks/useAutoScroll';
import { useAuth } from '../contexts/AuthContext';
import CustomCKEditorComponent from './customCkeditor.js';
import { ensureHtmlContent } from '../utils/htmlUtils';
import LoadingScreen from './annimations/LoadingScreen';
import AILoader from './annimations/AILoader';
import CustomDatePicker from './DatePicker';
import CustomDropdown from './CustomDropdown';
import ImportReviewPanel from './ImportReviewPanel';
import { Button, Modal, controlClass } from './ui';

import {
  PlusIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  BoltIcon,
  BookmarkIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowLeftIcon,
  CheckIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';


// Utility functions
const isValidDate = (date) => date instanceof Date && !Number.isNaN(date.getTime());

const formatDateForInput = (dateString) => {
  if (!dateString || dateString === 'null' || dateString === 'undefined') return '';
  if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }

  const date = new Date(dateString);
  if (!isValidDate(date)) {
    console.warn('Invalid date passed to formatDateForInput:', dateString);
    return '';
  }

  return date.toISOString().split('T')[0];
};

// Reusable components
const FormField = ({
  label,
  type = "text",
  value,
  onChange,
  onBlur,
  required = false,
  placeholder = "",
  error = null,
  readOnly = false,
  className = "",
  ...props
}) => {
  const id = useId();
  const errorId = `${id}-error`;

  if (type === 'checkbox') {
    return (
      <div className="form-field flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          checked={value}
          onChange={onChange}
          onBlur={onBlur}
          readOnly={readOnly}
          className="h-4 w-4 rounded border-line-strong text-accent focus:ring-accent/40"
        />
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label} {required && <span className="text-danger">*</span>}
        </label>
      </div>
    );
  }

  return (
    <div className="form-field">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${controlClass} h-11 ${readOnly ? 'cursor-not-allowed bg-raised text-ink-2' : ''} ${className}`}
        placeholder={placeholder}
        {...props}
      />
      {error && <p id={errorId} className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
};

const TextAreaField = ({
  label,
  value,
  onChange,
  rows = 3,
  placeholder = "",
  className = "",
  originalResumeData = null,
  aiField = "general"
}) => (
  <div>
    <p className="mb-1.5 block text-sm font-medium text-ink">
      {label}
    </p>
    <CustomCKEditorComponent
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      showAIButton={true}
      className={className}
      originalText={originalResumeData}
      aiField={aiField}
    />
  </div>
);

const EmptyState = ({ icon, message }) => (
  <div className="rounded-card border border-dashed border-line-strong px-4 py-10 text-center text-ink-2">
    <svg className="mx-auto mb-3 h-10 w-10 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      {icon}
    </svg>
    <p className="text-sm">{message}</p>
  </div>
);


const ErrorBanner = ({ message }) => (
  <div className="mt-4 rounded-control border border-danger/30 bg-danger-soft p-4" role="alert">
    <div className="flex items-center gap-2">
      <ExclamationTriangleIcon className="h-5 w-5 text-danger" aria-hidden="true" />
      <p className="text-sm font-medium text-ink">{message}</p>
    </div>
  </div>
);

// Local storage utility
const saveToLocalStorage = (formData, currentStep, isEditMode) => {
  if (isEditMode) return;

  try {
    const dataToSave = {
      formData,
      currentStep,
      timestamp: new Date().toISOString()
    };
    localStorage.setItem('resume_form_data', JSON.stringify(dataToSave));
  } catch (error) {
    console.error('Error saving form data:', error);
  }
};

function getProfilePicture(user) {
  return user.profilePicture?.type === 'avatar' ? user.profilePicture.avatarUrl : user.profilePicture?.type === 'uploaded' ? user.profilePicture.uploadedPhoto.url : ''
}

const STEP_TITLES = [
  'Basic information',
  'Personal details',
  'Work experience',
  'Education',
  'Skills',
  'Projects',
  'Achievements',
  'Certifications and languages'
];
// Short names for the step rail.
const STEP_LABELS = ['Basics', 'Personal', 'Experience', 'Education', 'Skills', 'Projects', 'Achievements', 'Certificates'];

function ResumeForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [validationErrors, setValidationErrors] = useState({});
  // Show the per-step error list after a save attempt fails
  const [showErrorSummary, setShowErrorSummary] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingResumeId, setEditingResumeId] = useState(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const { user } = useAuth();

  const hasInitializedRef = useRef(false);

  const [formData, setFormData] = useState({
    title: '',
    personalInfo: {
      fullName: '',
      email: '',
      phone: '',
      address: '',
      website: '',
      linkedin: '',
      github: '',
      isAddPhoto: false,
      profilePicture: ''
    },
    summary: '',
    workExperience: [],
    isFresher: false, // Toggle for fresher status
    education: [],
    skills: [],
    projects: [],
    achievements: [],
    certifications: [],
    languages: [],
    extractedText: '' // Store extracted text from uploaded resume
  });

  const [technologiesInput, setTechnologiesInput] = useState({});
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  // eslint-disable-next-line no-unused-vars
  const [dragCounter, setDragCounter] = useState(0);
  const [tokenBalance, setTokenBalance] = useState(0);
  const [isTokenExhausted, setIsTokenExhausted] = useState(false);
  const fileInputRef = useRef(null);
  const [originalResumeData, setOriginalResumeData] = useState(null);

  const totalSteps = 8;

  const fieldOrder = [
    'title', 'fullName', 'email', 'phone', 'address',
    'workExperience_0_jobTitle', 'workExperience_0_company', 'workExperience_0_startDate',
    'education_0_degree', 'education_0_institution', 'education_0_endDate'
  ];

  const { scrollToFirstError } = useFormScroll(validationErrors, fieldOrder);
  const { scrollToTop } = useScrollToTop();

  const [isDirty, setIsDirty] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(false);

  useEffect(() => {
    if (isInitialLoad) {
      setIsDirty(true);
    }
  }, [formData, isInitialLoad]);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      ((!isEditMode && currentStep > 2 && isDirty) || (isEditMode && isDirty)) &&
      currentLocation.pathname !== nextLocation.pathname &&
      !nextLocation.pathname.startsWith('/resume-preview') &&
      !nextLocation.pathname.startsWith('/template-selection')
  );

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if ((!isEditMode && currentStep > 2 && isDirty) || (isEditMode && isDirty)) {
        event.preventDefault();
        event.returnValue = ''; // Needed for some browsers
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty, currentStep, isEditMode]);

  // Get initial token balance
  useEffect(() => {
    if(!user.isOwnApiKey) {
      const balance = apiHelpers.getTokenBalance();
      setTokenBalance(balance);
      setIsTokenExhausted( balance <= 0);
    }
  }, [user.isOwnApiKey]);

  // Listen for token balance updates
  useEffect(() => {
    const handleTokenBalanceUpdate = (event) => {
      if(!user.isOwnApiKey) {
      const { balance } = event.detail;
      setTokenBalance(balance);
      setIsTokenExhausted(balance <= 0);
    };
  }

    window.addEventListener('tokenBalanceUpdated', handleTokenBalanceUpdate);
    return () => window.removeEventListener('tokenBalanceUpdated', handleTokenBalanceUpdate);
  }, [user.isOwnApiKey]);





  // Resume upload functions
  const validateResumeFile = (file) => {
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const maxSize = 10 * 1024 * 1024; // 10MB
    const name = (file.name || '').toLowerCase();

    // Some browsers report .docx without a type, so the extension counts too.
    if (!allowedTypes.includes(file.type) && !name.endsWith('.pdf') && !name.endsWith('.docx')) {
      toast.error(name.endsWith('.doc')
        ? 'Old Word (.doc) files are not supported. Save the file as .docx or PDF and try again.'
        : 'Please upload a PDF or Word (.docx) file');
      return false;
    }

    if (file.size > maxSize) {
      toast.error('File size must be less than 10MB');
      return false;
    }

    return true;
  };

  const handleResumeUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!validateResumeFile(file)) {
      event.target.value = '';
      return;
    }

    // Check if tokens are exhausted
    if (!user.isOwnApiKey && (isTokenExhausted || tokenBalance <= 0)) {
      toast.error('You have no AI tokens left. Buy tokens to keep using AI.');
      event.target.value = '';
      return;
    }

    try {
      setUploadingResume(true);
      setUploadedFileName(file.name);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'resume');

      const response = await uploadAPI.uploadResume(formData);
      if (!response.success) throw new Error(response.error || 'Failed to upload resume');
      applyImportedResume(response.data);
      toast.success('Resume imported. Review each step before saving.');
    } catch (error) {
      console.error('Resume upload error:', error);
      const fallback = error?.response?.data?.data;
      if (fallback?.parsedData) {
        // The AI step failed (the token was refunded) but the server still read the file.
        applyImportedResume(fallback);
        toast.warning(`${apiHelpers.formatError(error)} We filled in what we could; the rest is listed under the summary.`);
      } else {
        if (error?.response?.status === 403 && error?.response?.data?.limitReached) setIsTokenExhausted(true);
        toast.error(apiHelpers.formatError(error));
        setUploadedFileName('');
      }
    } finally {
      setUploadingResume(false);
      event.target.value = '';
    }
  };

  // Name and email come from the profile. Point out when the file has different
  // ones. (The phone belongs to the resume: the file's phone is used as-is.)
  const profileDifferences = (imported) => {
    const profile = apiHelpers.getCurrentUserData() || {};
    const profileName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
    const checks = [
      ['name', imported?.fullName, profileName],
      ['email', imported?.email, profile.email]
    ];
    return checks
      .filter(([, fromFile, fromProfile]) =>
        fromFile && String(fromFile).trim().toLowerCase() !== String(fromProfile || '').trim().toLowerCase())
      .map(([label, fromFile]) => `Your file lists the ${label} "${fromFile}". Name and email come from your profile; update them on your profile page if needed.`);
  };

  /** Fill the form from an import response: { parsedData, importReport, originalText }. */
  const applyImportedResume = (data) => {
    const parsed = normalizeImportedResume(data?.parsedData) || {};
    const report = data?.importReport || {};
    const { fullName, email, phone, ...links } = parsed.personalInfo || {};
    const importReport = {
      ...report,
      warnings: [...(report.warnings || []), ...profileDifferences({ fullName, email })]
    };
    const has = (list) => Array.isArray(list) && list.length > 0;
    setFormData(prev => ({
      ...prev,
      title: prev.title?.trim() ? prev.title : (parsed.title || prev.title),
      extractedText: data?.originalText || '',
      parsedData: null,
      importReport,
      // The file's phone goes on the resume (it stays editable); without one, keep what was there.
      personalInfo: { ...prev.personalInfo, ...links, phone: (phone && String(phone).trim()) || prev.personalInfo.phone },
      summary: parsed.summary || prev.summary,
      workExperience: has(parsed.workExperience) ? parsed.workExperience : prev.workExperience,
      isFresher: has(parsed.workExperience) ? false : prev.isFresher,
      education: has(parsed.education) ? parsed.education : prev.education,
      skills: has(parsed.skills) ? parsed.skills : prev.skills,
      projects: has(parsed.projects) ? parsed.projects : prev.projects,
      achievements: has(parsed.achievements) ? parsed.achievements : prev.achievements,
      certifications: has(parsed.certifications) ? parsed.certifications : prev.certifications,
      languages: has(parsed.languages) ? parsed.languages : prev.languages
    }));
    // The Technologies box edits its own text state; without this it showed
    // empty and leaving it cleared the imported list.
    if (has(parsed.projects)) {
      const techState = {};
      parsed.projects.forEach((project, index) => { techState[index] = (project.technologies || []).join(', '); });
      setTechnologiesInput(techState);
    }
    // Name and email come from the profile; an imported phone is kept.
    loadProfileData();
    setIsInitialLoad(true);
  };

  /** Move one leftover imported section into Achievements. */
  const addImportedSectionAsAchievement = (sectionIndex) => {
    setFormData(prev => {
      const sections = prev.importReport?.additionalSections || [];
      const section = sections[sectionIndex];
      if (!section) return prev;
      return {
        ...prev,
        achievements: [
          ...prev.achievements,
          { title: section.title.slice(0, 200), issuer: '', date: '', description: toEditorHtml('', section.items) }
        ],
        importReport: { ...prev.importReport, additionalSections: sections.filter((_, i) => i !== sectionIndex) }
      };
    });
    toast.success('Added to Achievements (step 7).');
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const removeUploadedFile = () => {
    setUploadedFileName('');
    setIsDragOver(false);
    setDragCounter(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Drag and drop handlers
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(prev => prev + 1);
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(prev => {
      const newCount = Math.max(0, prev - 1);
      if (newCount === 0) {
        setIsDragOver(false);
      }
      return newCount;
    });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    setDragCounter(0);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];

      if (validateResumeFile(file)) {
        // Check if tokens are exhausted before processing
        if (!user.isOwnApiKey && (isTokenExhausted || tokenBalance <= 0)) {
          toast.error('You have no AI tokens left. Buy tokens to keep using AI.');
          return;
        }

        // Create a synthetic event to reuse existing handleResumeUpload logic
        const syntheticEvent = {
          target: {
            files: [file],
            value: ''
          }
        };
        handleResumeUpload(syntheticEvent);
      }
    }
  };

  // Helper functions
  const loadProfileData = () => {
    try {
      const userData = apiHelpers.getCurrentUserData();
      if (userData) {
        const fullName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
        const email = userData.email || '';
        const phone = userData.phone || '';

        // Phone belongs to the resume: keep one already entered or imported,
        // otherwise start from the profile's (if any).
        setFormData(prev => ({
          ...prev,
          personalInfo: {
            ...prev.personalInfo,
            fullName, email,
            phone: prev.personalInfo?.phone || phone
          }
        }));
        setIsDirty(false)
        setIsInitialLoad(false)

        return { fullName, email, phone };
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
    }
    return { fullName: '', email: '', phone: '' };
  };

  const validateProfileData = () => {
    const errors = {};
    const userData = apiHelpers.getCurrentUserData();

    if (!userData) {
      errors.fullName = 'Update your profile to populate full name';
      errors.email = 'Update your profile to populate email';
      return errors;
    }

    const fullName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
    const email = userData.email || '';

    if (!fullName) errors.fullName = 'Update your profile to populate full name';
    if (!email) errors.email = 'Update your profile to populate email';

    return errors;
  };

  /** The resume's phone: required, entered on the form. */
  const validatePhone = (phone) => {
    const value = String(phone || '').trim();
    if (!value) return 'Phone number is required';
    if (!validators.phone(value)) return 'Enter a valid phone number, e.g. +91 98765 43210';
    return null;
  };

  // Process form data loaded from localStorage to ensure HTML content is properly handled
  const processLoadedFormData = (data) => {
    return {
      ...data,
      summary: ensureHtmlContent(data.summary || ''),
      workExperience: (data.workExperience || []).map(exp => ({
        ...exp,
        description: ensureHtmlContent(exp.description || '')
      })),
      isFresher: data.isFresher || false,
      education: (data.education || []).map(edu => ({
        ...edu,
        description: ensureHtmlContent(edu.description || '')
      })),
      projects: (data.projects || []).map(proj => ({
        ...proj,
        description: ensureHtmlContent(proj.description || '')
      })),
      achievements: (data.achievements || []).map(ach => ({
        ...ach,
        description: ensureHtmlContent(ach.description || '')
      }))
    };
  };

  const validateForm = useCallback((isDraft = false) => {
    // 1. Every rule the server enforces (shared with backend/utils/resumeValidation.js).
    //    Blank rows are ignored here because they are stripped before submit.
    const errors = validateResumeEntries(formData);

    // 2. Name and email come from the profile and are read-only here, so point
    //    the user at their profile when one is missing. Phone is entered here.
    Object.assign(errors, validateProfileData());
    const phoneError = validatePhone(formData.personalInfo.phone);
    if (phoneError) errors.phone = phoneError;

    // 3. Completeness rules for a finished resume. These are stricter than the
    //    server on purpose (the server accepts partial drafts).
    formData.education.forEach((edu, index) => {
      if (!isBlankRow('education', edu) && !validators.required(String(edu.gpa ?? '').trim())) {
        errors[`education_${index}_gpa`] = errors[`education_${index}_gpa`] || 'GPA is required';
      }
    });

    if (!isDraft) {
      if (!formData.personalInfo.address || formData.personalInfo.address.trim() === '') {
        errors.address = 'Address is required';
      }

      if (!formData.isFresher) {
        const hasValidWorkExperience = formData.workExperience.some(exp =>
          exp.jobTitle?.trim() && exp.company?.trim() && exp.startDate
        );
        if (!hasValidWorkExperience) {
          errors.workExperience = 'At least one work experience entry is required (Job Title, Company, and Start Date)';
        }
      }

      const hasValidEducation = formData.education.some(edu =>
        edu.degree?.trim() && edu.institution?.trim() && (edu.endDate || edu.isCurrentlyStudying) && String(edu.gpa ?? '').trim()
      );
      if (!hasValidEducation) {
        errors.education = 'At least one education entry is required (Degree, Institution, End Date or "Currently studying", and GPA)';
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
    // validateProfileData reads the cached profile, not component state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData]);

  // Show a set of field errors: jump to the step holding the first one, show a
  // toast that names the field, and scroll to it.
  const showValidationErrors = (errors, fallbackMessage) => {
    const keys = Object.keys(errors);
    setValidationErrors(errors);
    setShowErrorSummary(true);
    if (keys.length === 0) {
      toast.error(fallbackMessage || 'Please fix the highlighted fields');
      return;
    }
    const firstKey = keys.reduce((best, key) => (stepForErrorKey(key) < stepForErrorKey(best) ? key : best), keys[0]);
    const targetStep = stepForErrorKey(firstKey);
    const where = describeErrorKey(firstKey);
    const more = keys.length > 1 ? ` (and ${keys.length - 1} more)` : '';
    const prefix = where ? where + ': ' : '';
    toast.error(prefix + errors[firstKey] + more);
    if (targetStep !== currentStep) {
      setCurrentStep(targetStep);
      saveToLocalStorage(formData, targetStep, isEditMode);
    }
    setTimeout(() => {
      scrollToFirstError();
    }, 150);
  };

  // Turn a failed save into field-level errors when the server sent them.
  const handleSaveError = (error, indexMap, fallbackMessage) => {
    const data = error?.response?.data;
    const serverErrors = data?.errors || (Array.isArray(data?.details) ? data.details : null);
    if (error?.response?.status === 400 && Array.isArray(serverErrors) && serverErrors.length > 0) {
      showValidationErrors(mapServerErrors(serverErrors, indexMap), data?.error);
      return;
    }
    toast.error(apiHelpers.formatError(error) || fallbackMessage);
  };

  // Event handlers
  const handleInputChange = (section, field, value, index = null) => {
    setFormData(prev => {
      const newFormData = (() => {
        if (section === 'root') {
          return { ...prev, [field]: value };
        } else if (index !== null) {
          const newArray = [...prev[section]];
          newArray[index] = { ...newArray[index], [field]: value };
          return { ...prev, [section]: newArray };
        } else {
          if (field === 'isAddPhoto') {
            const profilePicture = getProfilePicture(user);
            handleInputChange('personalInfo', 'profilePicture', profilePicture)
            console.log('profilePicture', profilePicture)
          }
          return {
            ...prev,
            [section]: { ...prev[section], [field]: value }
          };
        }
      })();

      // Save to localStorage
      setTimeout(() => saveToLocalStorage(newFormData, currentStep, isEditMode), 0);

      return newFormData;
    });

    // Clear validation errors
    setValidationErrors(prev => {
      const newErrors = { ...prev };

      if (section === 'root') {
        delete newErrors[field];
      } else if (index !== null) {
        const errorKey = `${section}_${index}_${field}`;
        delete newErrors[errorKey];
        if (field === 'startDate' || field === 'endDate') {
          delete newErrors[`${section}_${index}_dateRange`];
        }
      } else {
        delete newErrors[field];
      }

      return newErrors;
    });
    setIsInitialLoad(true)
  };

  const handleInputBlur = (section, field, index = null) => {
    const errors = {};

    if (section === 'root') {
      if (field === 'title') {
        if (!validators.required(formData.title)) {
          errors.title = 'Resume title is required';
        } else {
          // Clear title error if it's now valid
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors.title;
            return newErrors;
          });
          return; // Early return to avoid setting errors
        }
      }
    } else if (section === 'personalInfo') {
      if (field === 'phone') {
        const phoneError = validatePhone(formData.personalInfo.phone);
        if (phoneError) {
          errors.phone = phoneError;
        } else {
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors.phone;
            return newErrors;
          });
          return;
        }
      }
      // Name and email come from the profile and are read-only
      if ((field === 'fullName' || field === 'email') && currentStep >= 2) {
        const profileErrors = validateProfileData();
        if (profileErrors[field]) {
          errors[field] = profileErrors[field];
        } else if (field === 'email' && formData.personalInfo.email && !validators.email(formData.personalInfo.email)) {
          errors.email = 'Please provide a valid email';
        } else {
          // Clear the error if field is now valid
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[field];
            return newErrors;
          });
          return; // Early return to avoid setting errors
        }
      }
      if (field === 'address') {
        if (!validators.required(formData.personalInfo.address)) {
          errors.address = 'Address is required';
        } else {
          // Clear address error if it's now valid
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors.address;
            return newErrors;
          });
          return; // Early return to avoid setting errors
        }
      }
    } else if (index !== null) {
      if (section === 'workExperience') {
        // Skip validation if user is a fresher
        if (!formData.isFresher) {
          const exp = formData.workExperience[index];
          if (field === 'jobTitle' && !validators.required(exp.jobTitle)) {
            errors[`workExperience_${index}_jobTitle`] = 'Job title is required';
          }
          if (field === 'company' && !validators.required(exp.company)) {
            errors[`workExperience_${index}_company`] = 'Company name is required';
          }
          if (field === 'startDate' && !validators.required(exp.startDate)) {
            errors[`workExperience_${index}_startDate`] = 'Start date is required';
          }
          if ((field === 'startDate' || field === 'endDate') && exp.startDate && exp.endDate && !exp.isCurrentJob) {
            if (!isDateOrderValid(exp.startDate, exp.endDate)) {
              errors[`workExperience_${index}_dateRange`] = 'End date cannot be before start date';
            }
          }
        }
      } else if (section === 'education') {
        const edu = formData.education[index];
        if (field === 'degree' && !validators.required(edu.degree)) {
          errors[`education_${index}_degree`] = 'Degree is required';
        } else if (field === 'degree') {
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[`education_${index}_degree`];
            return newErrors;
          });
        }

        if (field === 'institution' && !validators.required(edu.institution)) {
          errors[`education_${index}_institution`] = 'Institution is required';
        } else if (field === 'institution') {
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[`education_${index}_institution`];
            return newErrors;
          });
        }

        if (field === 'endDate') {
          if (!edu.isCurrentlyStudying && !validators.required(edu.endDate)) {
            errors[`education_${index}_endDate`] = 'End date is required';
          } else if (!edu.isCurrentlyStudying && !isDateOrderValid(edu.startDate, edu.endDate)) {
            errors[`education_${index}_dateRange`] = 'End date cannot be before start date';
          } else {
            setValidationErrors(prev => {
              const newErrors = { ...prev };
              delete newErrors[`education_${index}_endDate`];
              delete newErrors[`education_${index}_dateRange`];
              return newErrors;
            });
          }
        }

        if (field === 'gpa' && !validators.required(edu.gpa)) {
          errors[`education_${index}_gpa`] = 'GPA is required';
        } else if (field === 'gpa' && edu.gpa) {
          // Same range as the server: 0-100 covers both CGPA (e.g. 8.5) and percentages (e.g. 85)
          const gpaMessage = gpaError(edu.gpa);
          if (gpaMessage) {
            errors[`education_${index}_gpa`] = gpaMessage;
          }
        }
        if ((field === 'startDate' || field === 'endDate') && edu.startDate && edu.endDate && !edu.isCurrentlyStudying) {
          if (!isDateOrderValid(edu.startDate, edu.endDate)) {
            errors[`education_${index}_dateRange`] = 'End date cannot be before start date';
          }
        }
      } else if (section === 'certifications') {
        const cert = formData.certifications[index];
        const hasStartedCertification = cert.name || cert.issuer || cert.date || cert.expiryDate || cert.credentialId || cert.url;

        if (hasStartedCertification) {
          if (field === 'name' && !validators.required(cert.name)) {
            errors[`certifications_${index}_name`] = 'Certification name is required';
          }
          if (field === 'issuer' && !validators.required(cert.issuer)) {
            errors[`certifications_${index}_issuer`] = 'Issuer is required';
          }
        }
      }
    }

    setValidationErrors(prev => ({ ...prev, ...errors }));
  };

  const addArrayItem = (section, defaultItem) => {
    setFormData(prev => {
      const newFormData = {
        ...prev,
        [section]: [...prev[section], defaultItem]
      };

      if (section === 'projects') {
        const newIndex = prev[section].length;
        setTechnologiesInput(prevTech => ({
          ...prevTech,
          [newIndex]: ''
        }));
      }

      setTimeout(() => saveToLocalStorage(newFormData, currentStep, isEditMode), 0);
      return newFormData;
    });
    setIsInitialLoad(true);

    // Scroll to the newly added item for work experience, education, projects, and skills
    if (['workExperience', 'education', 'projects', 'skills', 'achievements', 'certifications'].includes(section)) {
      setTimeout(() => {
        const elements = document.querySelectorAll(`[data-section="${section}"]`);
        if (elements.length > 0) {
          const lastElement = elements[elements.length - 1];
          lastElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
  };

  const removeArrayItem = (section, index) => {
    setFormData(prev => {
      const newFormData = {
        ...prev,
        [section]: prev[section].filter((_, i) => i !== index)
      };

      if (section === 'projects') {
        setTechnologiesInput(prevTech => {
          const newTech = { ...prevTech };
          delete newTech[index];

          const reindexedTech = {};
          Object.keys(newTech).forEach(key => {
            const numKey = parseInt(key);
            if (numKey > index) {
              reindexedTech[numKey - 1] = newTech[key];
            } else {
              reindexedTech[key] = newTech[key];
            }
          });

          return reindexedTech;
        });
      }

      setTimeout(() => saveToLocalStorage(newFormData, currentStep, isEditMode), 0);
      return newFormData;
    });
    setIsInitialLoad(true);
  };

  const moveArrayItem = (section, index, direction) => {
    setFormData(prev => {
      const newArray = [...prev[section]];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;

      if (targetIndex < 0 || targetIndex >= newArray.length) return prev;

      // Swap items
      [newArray[index], newArray[targetIndex]] = [newArray[targetIndex], newArray[index]];

      const newFormData = {
        ...prev,
        [section]: newArray
      };

      // Handle technologies input reindexing for projects
      if (section === 'projects') {
        setTechnologiesInput(prevTech => {
          const newTech = { ...prevTech };
          const currentTech = newTech[index];
          const targetTech = newTech[targetIndex];

          newTech[index] = targetTech;
          newTech[targetIndex] = currentTech;

          return newTech;
        });
      }

      setTimeout(() => saveToLocalStorage(newFormData, currentStep, isEditMode), 0);
      return newFormData;
    });
    setIsInitialLoad(true);
  };

  // Function to move skills within a category
  const moveSkillItem = (categoryIndex, skillIndex, direction) => {
    setFormData(prev => {
      const newSkills = [...prev.skills];
      const category = { ...newSkills[categoryIndex] };
      const items = [...category.items];
      const targetIndex = direction === 'up' ? skillIndex - 1 : skillIndex + 1;

      if (targetIndex < 0 || targetIndex >= items.length) return prev;

      // Swap skills
      [items[skillIndex], items[targetIndex]] = [items[targetIndex], items[skillIndex]];

      category.items = items;
      newSkills[categoryIndex] = category;

      const newFormData = {
        ...prev,
        skills: newSkills
      };

      setTimeout(() => saveToLocalStorage(newFormData, currentStep, isEditMode), 0);
      return newFormData;
    });
    setIsInitialLoad(true);
  };

  // Detect edit mode and load existing resume data
  useEffect(() => {
    // Prevent duplicate calls during React StrictMode in development
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const checkEditMode = async () => {
      const state = location.state;
      if (state && state.editMode && state.resumeId) {
        setIsEditMode(true);
        setEditingResumeId(state.resumeId);
        setLoading(true);

        try {
          const response = await resumeAPI.getResumeById(state.resumeId);
          if (response.success && response.data.resume) {
            const resumeData = response.data.resume;

            // Map data with proper date handling
            const mappedFormData = {
              title: resumeData.title || '',
              personalInfo: {
                fullName: resumeData.personalInfo?.fullName || '',
                email: resumeData.personalInfo?.email || '',
                phone: resumeData.personalInfo?.phone || '',
                address: resumeData.personalInfo?.address || '',
                website: resumeData.personalInfo?.website || '',
                linkedin: resumeData.personalInfo?.linkedin || '',
                github: resumeData.personalInfo?.github || '',
                isAddPhoto: resumeData.personalInfo?.isAddPhoto || false,
                profilePicture: resumeData.personalInfo?.isAddPhoto ? getProfilePicture(user) : ''
              },
              summary: ensureHtmlContent(resumeData.summary || ''),
              workExperience: (resumeData.workExperience || []).map(exp => ({
                jobTitle: exp.jobTitle || '',
                company: exp.company || '',
                location: exp.location || '',
                startDate: formatDateForInput(exp.startDate),
                endDate: formatDateForInput(exp.endDate),
                isCurrentJob: exp.isCurrentJob || false,
                description: ensureHtmlContent(exp.description || ''),
                achievements: exp.achievements || []
              })),
              isFresher: resumeData.isFresher || false,
              education: (resumeData.education || []).map(edu => ({
                degree: edu.degree || '',
                institution: edu.institution || '',
                location: edu.location || '',
                startDate: formatDateForInput(edu.startDate),
                endDate: formatDateForInput(edu.endDate),
                isCurrentlyStudying: edu.isCurrentlyStudying || false,
                gpa: edu.gpa || '',
                description: ensureHtmlContent(edu.description || '')
              })),
              skills: (resumeData.skills || []).map(skill => ({
                category: skill.category || '',
                items: (skill.items || []).map(item => ({
                  name: item.name || '',
                  level: item.level || 'intermediate'
                }))
              })),
              projects: (resumeData.projects || []).map(proj => ({
                name: proj.name || '',
                description: ensureHtmlContent(proj.description || ''),
                technologies: proj.technologies || [],
                url: proj.url || '',
                githubUrl: proj.githubUrl || '',
                startDate: formatDateForInput(proj.startDate),
                endDate: formatDateForInput(proj.endDate)
              })),
              achievements: (resumeData.achievements || []).map(ach => ({
                title: ach.title || '',
                description: ensureHtmlContent(ach.description || ''),
                date: formatDateForInput(ach.date),
                issuer: ach.issuer || ''
              })),
              certifications: (resumeData.certifications || []).map(cert => ({
                name: cert.name || '',
                issuer: cert.issuer || '',
                date: formatDateForInput(cert.date),
                expiryDate: formatDateForInput(cert.expiryDate),
                credentialId: cert.credentialId || '',
                url: cert.url || ''
              })),
              languages: (resumeData.languages || []).map(lang => ({
                name: lang.name || '',
                proficiency: lang.proficiency || ''
              }))
            };

            // Always load profile data to update name, email, phone fields
            loadProfileData();

            setFormData(mappedFormData);
            setOriginalResumeData(mappedFormData);
            setIsDirty(false); // Reset isDirty after loading data
            setIsInitialLoad(false);

            // Check for AI-enhanced data from localStorage
            if (state.fromAIEnhancement) {
              try {
                const aiEnhancedData = localStorage.getItem('ai_enhanced_resume_data');
                if (aiEnhancedData) {
                  const parsedAIData = JSON.parse(aiEnhancedData);

                  // Apply AI-enhanced data to the form
                  setFormData(prev => {
                    const updatedData = { ...prev };

                    // Update summary if provided
                    if (parsedAIData.summary) {
                      updatedData.summary = ensureHtmlContent(parsedAIData.summary);
                    }

                    // Update work experience if provided
                    if (parsedAIData.workExperience && Array.isArray(parsedAIData.workExperience)) {
                      updatedData.workExperience = updatedData.workExperience.map((exp, index) => {
                        const aiExp = parsedAIData.workExperience[index];
                        if (aiExp) {
                          return {
                            ...exp,
                            description: ensureHtmlContent(aiExp.description || exp.description)
                          };
                        }
                        return exp;
                      });
                    }

                    // Handle legacy experience format (for adjust-tone)
                    if (parsedAIData.experience && Array.isArray(parsedAIData.experience)) {
                      updatedData.workExperience = updatedData.workExperience.map((exp, index) => {
                        const aiExp = parsedAIData.experience[index];
                        if (aiExp) {
                          return {
                            ...exp,
                            description: ensureHtmlContent(aiExp.description || exp.description)
                          };
                        }
                        return exp;
                      });
                    }

                    // Update projects if provided
                    if (parsedAIData.projects && Array.isArray(parsedAIData.projects)) {
                      updatedData.projects = updatedData.projects.map((proj, index) => {
                        const aiProj = parsedAIData.projects[index];
                        if (aiProj) {
                          return {
                            ...proj,
                            description: ensureHtmlContent(aiProj.description || proj.description)
                          };
                        }
                        return proj;
                      });
                    }

                    // Education and achievement descriptions (adjust tone). The server
                    // returns every row in its original position.
                    ['education', 'achievements'].forEach((section) => {
                      if (!Array.isArray(parsedAIData[section])) return;
                      updatedData[section] = updatedData[section].map((row, index) => {
                        const aiRow = parsedAIData[section][index];
                        return aiRow?.description ? { ...row, description: ensureHtmlContent(aiRow.description) } : row;
                      });
                    });

                    // Skills (enhance keywords): the server returns the existing skills
                    // plus the suggested ones, never fewer.
                    if (parsedAIData.skills && Array.isArray(parsedAIData.skills)) {
                      updatedData.skills = normalizeImportedResume({ skills: parsedAIData.skills }).skills;
                    }

                    return updatedData;
                  });

                  // Show success message based on enhancement type
                  const enhancementType = parsedAIData._enhancementType;
                  if (enhancementType === 'adjust-tone') {
                    toast.success('Tone adjusted. Review the changes, then save.');
                  } else if (enhancementType === 'enhance-keywords') {
                    toast.success('Keywords added. Review the changes, then save.');
                  }
                  setIsInitialLoad(true);

                  // Clear the AI enhanced data from localStorage
                  localStorage.removeItem('ai_enhanced_resume_data');
                }
              } catch (error) {
                console.error('Error applying AI-enhanced data:', error);
                toast.error('Failed to apply AI enhancements. Please try again.');
              }
            }

            // Initialize technologies input state for edit mode
            const techInputState = {};
            (mappedFormData.projects || []).forEach((proj, index) => {
              techInputState[index] = proj.technologies?.join(', ') || '';
            });
            setTechnologiesInput(techInputState);

            toast.success('Resume loaded');
          } else {
            throw new Error('Resume not found');
          }
        } catch (error) {
          const errorMessage = apiHelpers.formatError(error);
          toast.error(errorMessage);
          navigate('/dashboard');
        } finally {
          setLoading(false);
        }
      } else {
        // Not in edit mode, check if we should load from localStorage
        // Only load if there's no explicit state indicating a fresh start
        const state = location.state;
        const shouldLoadFromStorage = !state || !state.freshStart;

        if (shouldLoadFromStorage) {
          const savedData = localStorage.getItem('resume_form_data');
          if (savedData) {
            try {
              const parsedData = JSON.parse(savedData);
              const processedFormData = processLoadedFormData(parsedData.formData || {});
              setFormData(prev => ({ ...prev, ...processedFormData }));
              setCurrentStep(parsedData.currentStep || 1);
              toast.info('Your previous form data has been restored.');
              setIsInitialLoad(false);
            } catch (error) {
              console.error('Error loading saved form data:', error);
              localStorage.removeItem('resume_form_data');
            }
          }
        } else {
          // Fresh start - ensure form is completely reset
          setFormData({
            title: '',
            personalInfo: {
              fullName: '',
              email: '',
              phone: '',
              address: '',
              website: '',
              linkedin: '',
              github: ''
            },
            summary: '',
            workExperience: [],
            isFresher: false,
            education: [],
            skills: [],
            projects: [],
            achievements: [],
            certifications: [],
            languages: []
          });
          setCurrentStep(1);
          setValidationErrors({});
          setTechnologiesInput({});
          setIsInitialLoad(false);
        }

        // Load profile data for read-only fields
        loadProfileData();
      }
    };

    checkEditMode();
  }, [location.state, navigate, user]); // Added navigate to dependencies to fix eslint warning

  // Hide the error summary once every error is fixed
  useEffect(() => {
    if (Object.keys(validationErrors).length === 0) setShowErrorSummary(false);
  }, [validationErrors]);

  // Clear validation errors when moving to step 1 (only step-1 fields are relevant)
  useEffect(() => {
    if (currentStep === 1) {
      setValidationErrors(prev => {
        const newErrors = {};
        Object.keys(prev).forEach(key => {
          if (stepForErrorKey(key) === 1) newErrors[key] = prev[key];
        });
        return newErrors;
      });
    }
  }, [currentStep]);

  // Validate profile data when user data changes (name and email are read-only)
  useEffect(() => {
    if (user && currentStep >= 2) {
      const profileErrors = validateProfileData();
      if (Object.keys(profileErrors).length > 0) {
        setValidationErrors(prev => ({ ...prev, ...profileErrors }));
      } else {
        // Clear profile-related errors if profile data is available
        setValidationErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors.fullName;
          delete newErrors.email;
          return newErrors;
        });
      }
    }
  }, [user, currentStep]);

  // Build the request body: strips blank rows, normalizes dates/enums and keeps
  // a map from payload rows back to form rows for server error messages.
  const cleanFormDataForBackend = (data) => prepareResumePayload(data);

  // saveDraft is memoized for the navigation blocker; reach the latest error
  // helpers through a ref so it doesn't re-create on every render.
  const errorUiRef = useRef({});
  errorUiRef.current = { showValidationErrors, handleSaveError };

  // Manual save functionality
  const saveDraft = useCallback(async () => {
    let indexMap;
    try {
      // Drafts only need what the server needs; partial rows must still be valid.
      const validation = validateForm(true);
      if (!validation.isValid) {
        errorUiRef.current.showValidationErrors(validation.errors);
        return;
      }

      // Strip blank rows and normalize before sending
      const prepared = cleanFormDataForBackend(formData);
      indexMap = prepared.indexMap;
      const response = await resumeAPI.autoSaveDraft(prepared.payload, editingResumeId);

      if (response.success) {
        // Update the editing resume ID if this is a new draft
        if (!editingResumeId && response.data.resumeId) {
          setEditingResumeId(response.data.resumeId);
        }
        setLastSaved(new Date());
        setIsDirty(false); // Reset isDirty after successful draft save
        setShowErrorSummary(false);
        toast.success('Draft saved');
      }
    } catch (error) {
      console.error('Save failed:', error);
      errorUiRef.current.handleSaveError(error, indexMap, 'Failed to save draft. Please try again.');
    }
  }, [editingResumeId, formData, validateForm]);

  // Leaving with unsaved changes: the prompt is a Modal (see the render).
  const [leaving, setLeaving] = useState(false);

  const handleSubmit = async () => {
    let indexMap;
    try {
      setLoading(true);

      // Validate every step (not just the current one) before submitting
      const validation = validateForm();
      if (!validation.isValid) {
        showValidationErrors(validation.errors);
        setLoading(false);
        return;
      }

      // Clear validation errors if form is valid
      setValidationErrors({});
      setShowErrorSummary(false);

      let response;
      let resumeId = editingResumeId;

      // Strip blank rows and normalize before sending
      const prepared = cleanFormDataForBackend(formData);
      indexMap = prepared.indexMap;

      if (isEditMode && editingResumeId) {
        // Update existing resume
        response = await resumeAPI.updateResume(editingResumeId, prepared.payload);
      } else {
        // Create new resume
        response = await resumeAPI.saveFormData(prepared.payload);
        resumeId = response.data.resumeId;
      }

      if (response.success) {
        setIsDirty(false); // Reset isDirty after successful submission
        // Mark resume as completed
        try {
          await resumeAPI.markAsCompleted(resumeId);
        } catch (error) {
          console.error('Failed to mark resume as completed:', error);


          // Continue anyway as the main save was successful for other errors
        }

        // Clear localStorage after successful submission (only when not in edit mode)
        if (!isEditMode) {
          localStorage.removeItem('resume_form_data');
        }

        if (isEditMode) {
          toast.success('Resume saved');
          navigate(`/resume-preview/${editingResumeId}`);
        } else {
          toast.success('Resume saved');
          navigate(`/template-selection/${response.data.resumeId}`);
        }
      } else {
        throw new Error(response.error || 'Failed to save resume details');
      }
    } catch (error) {
      handleSaveError(error, indexMap, 'Failed to save resume. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep < totalSteps) {
      // Validate current step before proceeding
      const validation = validateCurrentStep();
      if (!validation.isValid) {
        setValidationErrors(validation.errors);
        toast.error('Please fix the validation errors before continuing');

        // Scroll to first error after a short delay
        setTimeout(() => {
          scrollToFirstError();
        }, 100);
        return;
      }

      // Clear validation errors if step is valid
      setValidationErrors({});

      const newStep = currentStep + 1;
      setCurrentStep(newStep);
      saveToLocalStorage(formData, newStep, isEditMode);

      // Scroll to top when moving to next step
      scrollToTop();
    } else {
      handleSubmit();
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      const newStep = currentStep - 1;
      setCurrentStep(newStep);
      saveToLocalStorage(formData, newStep, isEditMode);
    }
  };

  // Jump from the step rail (back to an earlier step, or any step when editing).
  const goToStep = (step) => {
    if (step === currentStep) return;
    setValidationErrors({});
    setCurrentStep(step);
    saveToLocalStorage(formData, step, isEditMode);
    scrollToTop();
  };

  const clearFormData = () => {
    setShowClearModal(true);
  };

  const confirmClearFormData = () => {
    localStorage.removeItem('resume_form_data');
    setFormData({
      title: '',
      personalInfo: {
        fullName: '',
        email: '',
        phone: '',
        address: '',
        website: '',
        linkedin: '',
        github: '',
        isAddPhoto: false,
        profilePicture: ''
      },
      summary: '',
      workExperience: [],
      isFresher: false,
      education: [],
      skills: [],
      projects: [],
      achievements: [],
      certifications: [],
      languages: []
    });
    setCurrentStep(1);
    setShowClearModal(false);
    setIsDirty(false); // Reset isDirty state
    setIsInitialLoad(true);
    toast.success('Form cleared');
  };

  // After a failed save, list this step's problems at the top (some fields, like
  // technologies or URLs, have no inline error slot) and say which other steps
  // still need attention.
  const renderErrorSummary = () => {
    const keys = Object.keys(validationErrors);
    if (!showErrorSummary || keys.length === 0) return null;
    const here = keys.filter(key => stepForErrorKey(key) === currentStep);
    const otherSteps = [...new Set(keys.map(stepForErrorKey).filter(step => step !== currentStep))].sort((a, b) => a - b);
    if (here.length === 0 && otherSteps.length === 0) return null;
    return (
      <div className="mb-6 p-4 bg-danger-soft border border-danger/30 rounded-lg" role="alert">
        <div className="flex items-start gap-2">
          <ExclamationTriangleIcon className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
          <div className="text-sm text-danger">
            {here.length > 0 && (
              <>
                <p className="font-medium mb-1">Please fix the following before saving:</p>
                <ul className="list-disc ml-5 space-y-0.5">
                  {here.map(key => {
                    const where = describeErrorKey(key);
                    return <li key={key}>{where ? `${where}: ` : ''}{validationErrors[key]}</li>;
                  })}
                </ul>
              </>
            )}
            {otherSteps.length > 0 && (
              <p className={here.length > 0 ? 'mt-2' : ''}>
                Also check: {otherSteps.map(step => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setCurrentStep(step)}
                    className="underline font-medium mr-2 hover:text-danger"
                  >
                    Step {step}
                  </button>
                ))}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Red border for inputs that have a validation error
  const errorBorderClass = (key) => (validationErrors[key] ? 'border-danger focus:border-danger' : 'border-line-strong');

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return renderBasicInfo();
      case 2:
        return renderPersonalInfo();
      case 3:
        return renderWorkExperience();
      case 4:
        return renderEducation();
      case 5:
        return renderSkills();
      case 6:
        return renderProjects();
      case 7:
        return renderAchievements();
      case 8:
        return renderCertificationsAndLanguages();
      default:
        return null;
    }
  };

  const renderBasicInfo = () => (
    <>
      {/* Resume Upload Section - Compact */}
      <div className="bg-raised border border-line rounded-lg p-4 mb-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 bg-night rounded-control flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-highlight" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-ink text-sm flex items-center gap-2">
              Import an existing resume
            </h4>
            <p className="text-xs text-ink-3 ">
              Upload a PDF or Word file and we fill in the fields for you
            </p>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          onChange={handleResumeUpload}
          className="hidden"
        />

        {/* Upload button or file info */}
        {!uploadedFileName ? (
          <div className="space-y-3">

            <div
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className={`w-full px-3 py-4 border-2 border-dashed rounded-lg transition-all duration-200 flex items-center justify-center gap-2 text-center ${!isTokenExhausted
                ? 'cursor-pointer'
                : 'cursor-not-allowed opacity-50'
                } ${isDragOver && !isTokenExhausted
                  ? 'border-accent bg-accent-soft text-accent'
                  : isTokenExhausted
                    ? 'border-danger bg-danger-soft text-danger'
                    : 'border-accent/40 hover:border-accent hover:bg-accent-soft text-accent'
                }`}
              onClick={!isTokenExhausted ? triggerFileUpload : undefined}
              title={isTokenExhausted ? 'No AI tokens left. Buy tokens to continue.' : ''}
            >
              {uploadingResume ? (
                <>
                  <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin"></div>
                  <span className="font-medium text-sm">Working…</span>
                </>
              ) : isTokenExhausted ? (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <span className="font-medium text-sm">No tokens left</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <span className="font-medium text-sm">
                    {isDragOver ? 'Drop resume here' : 'Choose a file or drag it here'}
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between p-2 bg-success-soft border border-success/30 rounded-lg">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs font-medium text-success truncate">{uploadedFileName}</span>
            </div>
            <button
              onClick={removeUploadedFile}
              className="text-success hover:text-success transition-colors p-1"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <p className="text-xs text-ink-3 text-center mt-2">
          PDF or DOCX (max 10MB)
        </p>

        {/* Token exhaustion message */}
        {isTokenExhausted && (
          <div className="mt-2 text-center">
            <span className="text-xs text-danger">
              You have no AI tokens left.
              <Link to="/payment" className="text-accent hover:text-accent-hover underline ml-1">
                Buy tokens
              </Link> to keep using AI.
            </span>
          </div>
        )}
      </div>

      {/* Basic Information Section */}
      <div className="space-y-6 mb-4 sm:mb-6">
        <h3 className="text-xl font-semibold text-ink ">Basic information</h3>
        <FormField
          label="Resume Title"
          type="text"
          value={formData.title}
          onChange={(e) => {
            handleInputChange('root', 'title', e.target.value);
            // Clear title validation error when user starts typing
            if (validationErrors.title && e.target.value.trim() !== '') {
              setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.title;
                return newErrors;
              });
            }
          }}
          onBlur={() => handleInputBlur('root', 'title')}
          required
          placeholder="e.g., Senior Software Engineer Resume"
          error={validationErrors.title}
        />
        <TextAreaField
          label="Profile Summary"
          value={formData.summary}
          onChange={(value) => handleInputChange('root', 'summary', value)}
          rows={4}
          placeholder="Write a brief summary of your professional background and key achievements..."
          originalResumeData={originalResumeData?.summary}
          aiField="summary"
        />

        {/* What the import could not place, so nothing from the file is lost unseen */}
        {(formData.importReport || formData.extractedText) && (
          <ImportReviewPanel
            report={formData.importReport}
            extractedText={formData.extractedText}
            onAddAsAchievement={addImportedSectionAsAchievement}
            onDismiss={() => setFormData(prev => ({ ...prev, extractedText: '', parsedData: null, importReport: null }))}
          />
        )}

      </div>
    </>
  );

  const renderPersonalInfo = () => (
    <div className="space-y-6 mb-4 sm:mb-6">
      <h3 className="text-xl font-semibold text-ink ">Personal information</h3>

      {/* Profile Data Notice */}
      <div className="p-4 bg-accent-soft border border-accent/30 rounded-lg">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <h3 className="text-sm font-medium text-ink mb-1">Profile data</h3>
            <p className="text-sm text-accent">
              Your <strong>Full Name</strong> and <strong>Email</strong> come from your <a href="/profile" className="underline hover:text-accent-hover">profile</a>.
              Add the <strong>phone number</strong> you want on this resume below.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          label="Full Name"
          type="text"
          value={formData.personalInfo.fullName}
          required
          readOnly={true}
          placeholder="John Doe"
          error={validationErrors.fullName}
        />
        <FormField
          label="Email"
          type="email"
          value={formData.personalInfo.email}
          required
          readOnly={true}
          placeholder="john.doe@email.com"
          maxLength={254}
          error={validationErrors.email}
        />
        <FormField
          label="Phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={formData.personalInfo.phone}
          onChange={(e) => handleInputChange('personalInfo', 'phone', sanitizePhoneInput(e.target.value))}
          onBlur={() => handleInputBlur('personalInfo', 'phone')}
          required
          placeholder="+91 98765 43210"
          error={validationErrors.phone}
        />
        <FormField
          label="Address"
          type="text"
          value={formData.personalInfo.address}
          onChange={(e) => handleInputChange('personalInfo', 'address', e.target.value)}
          onBlur={() => handleInputBlur('personalInfo', 'address')}
          required
          placeholder="City, State, Country"
          error={validationErrors.address}
        />
        <FormField
          label="Website"
          type="url"
          value={formData.personalInfo.website}
          onChange={(e) => handleInputChange('personalInfo', 'website', e.target.value)}
          placeholder="https://yourwebsite.com"
        />
        <FormField
          label="LinkedIn"
          type="url"
          value={formData.personalInfo.linkedin}
          onChange={(e) => handleInputChange('personalInfo', 'linkedin', e.target.value)}
          placeholder="https://linkedin.com/in/johndoe"
        />
        <FormField
          label="GitHub"
          type="url"
          value={formData.personalInfo.github}
          onChange={(e) => handleInputChange('personalInfo', 'github', e.target.value)}
          placeholder="https://github.com/johndoe"
        />
        <FormField
          label="Add Photo(From Profile)"
          type="checkbox"
          value={formData.personalInfo.isAddPhoto}
          onChange={(e) => handleInputChange('personalInfo', 'isAddPhoto', e.target.checked)}
        />
      </div>
    </div>
  );

  const renderWorkExperience = () => (
    <div className="space-y-6 mb-4 sm:mb-6">
      {/* Header Section - Mobile Responsive */}
      <div className="space-y-4">
        <div className="flex justify-between items-center gap-4">
          <h3 className="text-xl font-semibold text-ink ">Work experience</h3>

          {/* Add Experience Button - Right aligned */}
          {!formData.isFresher && (
            <button
              onClick={() => addArrayItem('workExperience', {
                jobTitle: '',
                company: '',
                location: '',
                startDate: '',
                endDate: '',
                isCurrentJob: false,
                description: '',
                achievements: []
              })}
              className="px-4 py-2 rounded-lg transition-colors flex items-center gap-2 border border-line-strong bg-surface text-ink text-sm font-medium shadow-card hover:bg-raised"
            >
              <PlusIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Add </span>experience
            </button>
          )}
        </div>

        {/* Fresher Checkbox */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isFresher"
            checked={formData.isFresher}
            onChange={(e) => {
              handleInputChange('root', 'isFresher', e.target.checked);
              // Clear work experience when toggling to fresher
              if (e.target.checked) {
                handleInputChange('root', 'workExperience', []);
              }
            }}
            className="w-4 h-4 text-accent bg-raised border-line-strong rounded focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 focus:ring-2"
          />
          <label htmlFor="isFresher" className="text-sm font-medium text-ink">
            I'm a fresher (no work experience)
          </label>
        </div>
      </div>

      {!formData.isFresher && formData.workExperience.map((job, index) => (
        <div key={index} data-section="workExperience" className="border border-line  rounded-card p-4 sm:p-6 space-y-4 bg-canvas">
          <div className="flex justify-between items-start gap-2">
            <h4 className="font-medium text-ink text-sm sm:text-base">Experience #{index + 1}</h4>
            <div className="flex items-center gap-1">
              <button
                onClick={() => moveArrayItem('workExperience', index, 'up')}
                disabled={index === 0}
                className={`p-1 rounded-md transition-colors ${index === 0 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Up"
              >
                <ChevronUpIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveArrayItem('workExperience', index, 'down')}
                disabled={index === formData.workExperience.length - 1}
                className={`p-1 rounded-md transition-colors ${index === formData.workExperience.length - 1 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Down"
              >
                <ChevronDownIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => removeArrayItem('workExperience', index)}
                className="text-danger hover:text-danger p-1"
                aria-label="Delete experience"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Job Title {!formData.isFresher && '*'}
              </label>
              <input
                type="text"
                required={!formData.isFresher}
                value={job.jobTitle}
                onChange={(e) => handleInputChange('workExperience', 'jobTitle', e.target.value, index)}
                onBlur={() => handleInputBlur('workExperience', 'jobTitle', index)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`workExperience_${index}_jobTitle`]
                  ? 'border-danger focus:border-danger'
                  : 'border-line-strong'
                  }`}
                placeholder="Software Engineer"
              />
              {validationErrors[`workExperience_${index}_jobTitle`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`workExperience_${index}_jobTitle`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Company {!formData.isFresher && '*'}
              </label>
              <input
                type="text"
                required={!formData.isFresher}
                value={job.company}
                onChange={(e) => handleInputChange('workExperience', 'company', e.target.value, index)}
                onBlur={() => handleInputBlur('workExperience', 'company', index)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`workExperience_${index}_company`]
                  ? 'border-danger focus:border-danger'
                  : 'border-line-strong'
                  }`}
                placeholder="Tech Company Inc."
              />
              {validationErrors[`workExperience_${index}_company`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`workExperience_${index}_company`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Location
              </label>
              <input
                type="text"
                value={job.location}
                onChange={(e) => handleInputChange('workExperience', 'location', e.target.value, index)}
                className="w-full px-4 py-3 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                placeholder="San Francisco, CA"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Start Date {!formData.isFresher && '*'}
              </label>
              <CustomDatePicker
                required={!formData.isFresher}
                value={job.startDate}
                onChange={(value) => handleInputChange('workExperience', 'startDate', value, index)}
                onBlur={() => handleInputBlur('workExperience', 'startDate', index)}
                hasError={!!validationErrors[`workExperience_${index}_startDate`]}
                placeholder="Select start date"
              />
              {validationErrors[`workExperience_${index}_startDate`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`workExperience_${index}_startDate`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                End Date
              </label>
              <CustomDatePicker
                value={job.endDate}
                disabled={job.isCurrentJob}
                onChange={(value) => handleInputChange('workExperience', 'endDate', value, index)}
                onBlur={() => handleInputBlur('workExperience', 'endDate', index)}
                hasError={!!validationErrors[`workExperience_${index}_dateRange`]}
                placeholder="Select end date"
              />
              {validationErrors[`workExperience_${index}_dateRange`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`workExperience_${index}_dateRange`]}</p>
              )}
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={job.isCurrentJob}
                onChange={(e) => {
                  handleInputChange('workExperience', 'isCurrentJob', e.target.checked, index);
                  if (e.target.checked) {
                    handleInputChange('workExperience', 'endDate', '', index);
                  }
                }}
                className="mr-2"
              />
              <label className="text-sm text-ink">Currently working here</label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink  mb-2">
              Job Description
            </label>
            <CustomCKEditorComponent
              value={job.description}
              onChange={(value) => handleInputChange('workExperience', 'description', value, index)}
              placeholder="Describe your role and responsibilities..."
              showAIButton={true}
              originalText={originalResumeData?.workExperience[index]?.description}
              aiField="workExperience"
            />
          </div>
        </div>
      ))}

      {formData.isFresher ? (
        <div className="text-center py-8 bg-raised rounded-card border border-line">
          <div className="flex items-center justify-center mb-4">
            <svg className="w-12 h-12 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h4 className="text-lg font-medium text-ink mb-2">Fresher Status</h4>
          <p className="text-accent">You've indicated that you're a fresher with no work experience. You can proceed to the next step.</p>
        </div>
      ) : formData.workExperience.length === 0 && (
        <EmptyState
          icon={<svg className="w-12 h-12 mx-auto mb-4 text-ink-3/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>}
          message="No work experience added yet. Select Add experience to get started."
        />
      )}

      {validationErrors.workExperience && (
        <ErrorBanner message={validationErrors.workExperience} />
      )}
    </div>
  );

  const renderEducation = () => (
    <div className="space-y-6 mb-4 sm:mb-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold text-ink ">Education</h3>
        <button
          onClick={() => addArrayItem('education', {
            degree: '',
            institution: '',
            location: '',
            startDate: '',
            endDate: '',
            isCurrentlyStudying: false,
            gpa: '',
            description: ''
          })}
          className="border border-line-strong bg-surface text-ink text-sm font-medium shadow-card px-4 py-2 rounded-lg hover:bg-raised transition-colors flex items-center gap-2"
        >
          <PlusIcon className="w-4 h-4" />
          Add education
        </button>
      </div>

      {formData.education.map((edu, index) => (
        <div key={index} data-section="education" className="border border-line  rounded-card p-6 space-y-4 bg-canvas">
          <div className="flex justify-between items-start">
            <h4 className="font-medium text-ink">Education #{index + 1}</h4>
            <div className="flex items-center gap-1">
              <button
                onClick={() => moveArrayItem('education', index, 'up')}
                disabled={index === 0}
                className={`p-1 rounded-md transition-colors ${index === 0 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Up"
              >
                <ChevronUpIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveArrayItem('education', index, 'down')}
                disabled={index === formData.education.length - 1}
                className={`p-1 rounded-md transition-colors ${index === formData.education.length - 1 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Down"
              >
                <ChevronDownIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => removeArrayItem('education', index)}
                className="text-danger hover:text-danger p-1"
                aria-label="Delete education"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Degree *
              </label>
              <input
                type="text"
                required
                value={edu.degree}
                onChange={(e) => handleInputChange('education', 'degree', e.target.value, index)}
                onBlur={() => handleInputBlur('education', 'degree', index)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`education_${index}_degree`]
                  ? 'border-danger focus:border-danger'
                  : 'border-line-strong'
                  }`}
                placeholder="Bachelor of Science in Computer Science"
              />
              {validationErrors[`education_${index}_degree`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`education_${index}_degree`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Institution *
              </label>
              <input
                type="text"
                required
                value={edu.institution}
                onChange={(e) => handleInputChange('education', 'institution', e.target.value, index)}
                onBlur={() => handleInputBlur('education', 'institution', index)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`education_${index}_institution`]
                  ? 'border-danger focus:border-danger'
                  : 'border-line-strong'
                  }`}
                placeholder="University of California"
              />
              {validationErrors[`education_${index}_institution`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`education_${index}_institution`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Location
              </label>
              <input
                type="text"
                value={edu.location}
                onChange={(e) => handleInputChange('education', 'location', e.target.value, index)}
                className="w-full px-4 py-3 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                placeholder="Berkeley, CA"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                GPA <span className="text-danger">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                required
                value={edu.gpa}
                onChange={(e) => {
                  // Limit to 2 decimal places
                  const value = e.target.value;
                  if (value.includes('.') && value.split('.')[1]?.length > 2) {
                    return; // Don't update if more than 2 decimal places
                  }
                  handleInputChange('education', 'gpa', value, index);
                }}
                onBlur={() => handleInputBlur('education', 'gpa', index)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`education_${index}_gpa`]
                  ? 'border-danger focus:border-danger'
                  : 'border-line-strong'
                  }`}
                placeholder="8.50 or 85"
              />
              {validationErrors[`education_${index}_gpa`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`education_${index}_gpa`]}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Start Date
              </label>
              <CustomDatePicker
                value={edu.startDate}
                onChange={(value) => handleInputChange('education', 'startDate', value, index)}
                onBlur={() => handleInputBlur('education', 'startDate', index)}
                placeholder="Select start date"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                End Date *
              </label>
              <CustomDatePicker
                value={edu.endDate}
                disabled={edu.isCurrentlyStudying}
                onChange={(value) => handleInputChange('education', 'endDate', value, index)}
                onBlur={() => handleInputBlur('education', 'endDate', index)}

                hasError={!!(validationErrors[`education_${index}_endDate`] || validationErrors[`education_${index}_dateRange`])}
                placeholder="Select end date"
              />
              {(validationErrors[`education_${index}_endDate`] || validationErrors[`education_${index}_dateRange`]) && (
                <p className="text-danger text-sm mt-1">{validationErrors[`education_${index}_dateRange`] || validationErrors[`education_${index}_endDate`]}</p>
              )}
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              checked={edu.isCurrentlyStudying}
              onChange={(e) => {
                handleInputChange('education', 'isCurrentlyStudying', e.target.checked, index);
                if (e.target.checked) {
                  handleInputChange('education', 'endDate', '', index);
                }
              }}
              className="mr-2"
            />
            <label className="text-sm text-ink">Currently studying here</label>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink  mb-2">
              Description
            </label>
            <CustomCKEditorComponent
              value={edu.description}
              onChange={(value) => handleInputChange('education', 'description', value, index)}
              placeholder="Relevant coursework, honors, activities..."
              showAIButton={true}
              originalText={originalResumeData?.education[index]?.description}
              aiField="education"
            />
          </div>
        </div>
      ))}

      {formData.education.length === 0 && (
        <EmptyState
          icon={<svg className="w-12 h-12 mx-auto mb-4 text-ink-3/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
          </svg>}
          message="No education added yet. Select Add education to get started."
        />
      )}

      {validationErrors.education && (
        <ErrorBanner message={validationErrors.education} />
      )}
    </div>
  );

  const renderSkills = () => (
    <div className="space-y-6 mb-4 sm:mb-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold text-ink ">Skills</h3>
        <button
          onClick={() => addArrayItem('skills', {
            category: '',
            items: []
          })}
          className="border border-line-strong bg-surface text-ink text-sm font-medium shadow-card px-4 py-2 rounded-lg hover:bg-raised transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add skill category
        </button>
      </div>

      {/* Quick Add Skills - Comma Separated */}
      <div className="bg-raised border border-line rounded-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BoltIcon className="w-5 h-5 text-accent" />
          <h4 className="font-medium text-ink">Quick add skills</h4>
        </div>
        <div>
          <label className="block text-sm font-medium text-accent mb-2">
            Add multiple skills at once (comma-separated)
          </label>
          <input
            type="text"
            placeholder="React, Node.js, MongoDB, JavaScript, Python, AWS"
            className="w-full px-4 py-3 border border-accent/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 focus:border-accent text-ink  bg-surface "
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.target.value.trim()) {
                e.preventDefault();
                const skillsToAdd = e.target.value.split(',').map(skill => skill.trim()).filter(skill => skill);

                if (skillsToAdd.length > 0) {
                  // Find or create a "General" category
                  let generalCategoryIndex = formData.skills.findIndex(cat => cat.category.toLowerCase() === 'general' || cat.category.toLowerCase() === 'technical skills');

                  if (generalCategoryIndex === -1) {
                    // Create a new "Technical Skills" category
                    const newCategory = {
                      category: 'Technical Skills',
                      items: skillsToAdd.map(skill => ({ name: skill, level: 'intermediate' }))
                    };
                    setFormData(prev => ({ ...prev, skills: [...prev.skills, newCategory] }));
                  } else {
                    // Add to existing category
                    const newSkills = [...formData.skills];
                    skillsToAdd.forEach(skill => {
                      // Check if skill already exists
                      const existingSkill = newSkills[generalCategoryIndex].items.find(item => item.name.toLowerCase() === skill.toLowerCase());
                      if (!existingSkill) {
                        newSkills[generalCategoryIndex].items.push({ name: skill, level: 'intermediate' });
                      }
                    });
                    setFormData(prev => ({ ...prev, skills: newSkills }));
                  }

                  e.target.value = '';
                }
              }
            }}
          />
          <p className="text-xs text-accent mt-1">
            Tip: type several skills separated by commas, then press Enter to add them all.
          </p>
        </div>
      </div>

      {formData.skills.map((skillCategory, categoryIndex) => (
        <div key={categoryIndex} data-section="skills" className="border border-line  rounded-card p-6 space-y-4 bg-canvas">
          <div className="flex justify-between items-start">
            <h4 className="font-medium text-ink">Skill Category #{categoryIndex + 1}</h4>
            <div className="flex items-center gap-1">
              <button
                onClick={() => moveArrayItem('skills', categoryIndex, 'up')}
                disabled={categoryIndex === 0}
                className={`p-1 rounded-md transition-colors ${categoryIndex === 0 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Up"
              >
                <ChevronUpIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveArrayItem('skills', categoryIndex, 'down')}
                disabled={categoryIndex === formData.skills.length - 1}
                className={`p-1 rounded-md transition-colors ${categoryIndex === formData.skills.length - 1 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Down"
              >
                <ChevronDownIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => removeArrayItem('skills', categoryIndex)}
                className="text-danger hover:text-danger p-1"
                aria-label="Delete skill category"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink  mb-2">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={skillCategory.category}
              onChange={(e) => {
                const newSkills = [...formData.skills];
                newSkills[categoryIndex].category = e.target.value;
                setFormData(prev => ({ ...prev, skills: newSkills }));
                setValidationErrors(prev => {
                  const newErrors = { ...prev };
                  delete newErrors[`skills_${categoryIndex}_category`];
                  return newErrors;
                });
              }}
              className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${errorBorderClass('skills_' + categoryIndex + '_category')}`}
              placeholder="e.g., Programming Languages, Tools, Frameworks"
            />
            {validationErrors[`skills_${categoryIndex}_category`] && (
              <p className="text-danger text-sm mt-1">{validationErrors[`skills_${categoryIndex}_category`]}</p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-ink">
                Skills
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add multiple skills: React, Node.js, MongoDB"
                  className="px-3 py-1 text-sm border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target.value.trim()) {
                      e.preventDefault();
                      const skillsToAdd = e.target.value.split(',').map(skill => skill.trim()).filter(skill => skill);

                      if (skillsToAdd.length > 0) {
                        const newSkills = [...formData.skills];
                        skillsToAdd.forEach(skill => {
                          // Check if skill already exists
                          const existingSkill = newSkills[categoryIndex].items.find(item => item.name.toLowerCase() === skill.toLowerCase());
                          if (!existingSkill) {
                            newSkills[categoryIndex].items.push({ name: skill, level: 'intermediate' });
                          }
                        });
                        setFormData(prev => ({ ...prev, skills: newSkills }));
                        e.target.value = '';
                      }
                    }
                  }}
                />
                <button
                  onClick={() => {
                    const newSkills = [...formData.skills];
                    newSkills[categoryIndex].items.push({ name: '', level: 'intermediate' });
                    setFormData(prev => ({ ...prev, skills: newSkills }));
                  }}
                  className="text-accent hover:text-accent-hover text-sm flex items-center gap-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add One
                </button>
              </div>
            </div>

            {skillCategory.items.map((skill, skillIndex) => (
              <div key={skillIndex} className="flex flex-col sm:flex-row gap-2 mb-2">
                <div className="flex-1">
                  <input
                    type="text"
                    value={skill.name}
                    onChange={(e) => {
                      const newSkills = [...formData.skills];
                      newSkills[categoryIndex].items[skillIndex].name = e.target.value;
                      setFormData(prev => ({ ...prev, skills: newSkills }));

                      // Clear validation error when user starts typing
                      if (e.target.value.trim()) {
                        setValidationErrors(prev => {
                          const newErrors = { ...prev };
                          delete newErrors[`skills_${categoryIndex}_${skillIndex}_name`];
                          return newErrors;
                        });
                      }
                    }}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`skills_${categoryIndex}_${skillIndex}_name`]
                      ? 'border-danger focus:border-danger'
                      : 'border-line-strong'
                      }`}
                    placeholder="Skill name"
                  />
                  {validationErrors[`skills_${categoryIndex}_${skillIndex}_name`] && (
                    <p className="text-danger text-xs mt-1">
                      {validationErrors[`skills_${categoryIndex}_${skillIndex}_name`]}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <CustomDropdown
                    value={skill.level}
                    onChange={(value) => {
                      const newSkills = [...formData.skills];
                      newSkills[categoryIndex].items[skillIndex].level = value;
                      setFormData(prev => ({ ...prev, skills: newSkills }));
                    }}
                    options={[
                      { value: 'beginner', label: 'Beginner' },
                      { value: 'intermediate', label: 'Intermediate' },
                      { value: 'advanced', label: 'Advanced' },
                      { value: 'expert', label: 'Expert' }
                    ]}
                    placeholder="Level"
                    className="flex-1 sm:w-32"
                  />
                  <button
                    onClick={() => moveSkillItem(categoryIndex, skillIndex, 'up')}
                    disabled={skillIndex === 0}
                    className={`p-2 rounded-md transition-colors ${skillIndex === 0
                      ? 'text-ink-3/50 cursor-not-allowed'
                      : 'text-ink-2 hover:bg-raised hover:text-accent'
                      }`}
                    title="Move Up"
                  >
                    <ChevronUpIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveSkillItem(categoryIndex, skillIndex, 'down')}
                    disabled={skillIndex === skillCategory.items.length - 1}
                    className={`p-2 rounded-md transition-colors ${skillIndex === skillCategory.items.length - 1
                      ? 'text-ink-3/50 cursor-not-allowed'
                      : 'text-ink-2 hover:bg-raised hover:text-accent'
                      }`}
                    title="Move Down"
                  >
                    <ChevronDownIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      const newSkills = [...formData.skills];
                      newSkills[categoryIndex].items.splice(skillIndex, 1);
                      setFormData(prev => ({ ...prev, skills: newSkills }));

                      // Clear validation error when skill is deleted
                      setValidationErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors[`skills_${categoryIndex}_${skillIndex}_name`];
                        return newErrors;
                      });
                    }}
                    className="text-danger hover:text-danger p-2 flex-shrink-0"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {formData.skills.length === 0 && (
        <EmptyState
          icon={<svg className="w-12 h-12 mx-auto mb-4 text-ink-3/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>}
          message="No skills added yet. Use Quick add skills above or select Add skill category to get started."
        />
      )}

      {/* Show validation error if any skill names are empty */}
      {Object.keys(validationErrors).some(key => key.startsWith('skills_') && key.endsWith('_name')) && (
        <ErrorBanner message="Please fill in all skill names or remove empty skill fields before proceeding." />
      )}
    </div>
  );

  const renderProjects = () => (
    <div className="space-y-6 mb-4 sm:mb-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold text-ink ">Projects</h3>
        <button
          onClick={() => addArrayItem('projects', {
            name: '',
            description: '',
            technologies: [],
            url: '',
            githubUrl: '',
            startDate: '',
            endDate: ''
          })}
          className="border border-line-strong bg-surface text-ink text-sm font-medium shadow-card px-4 py-2 rounded-lg hover:bg-raised transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add project
        </button>
      </div>

      {formData.projects.map((project, index) => (
        <div key={index} data-section="projects" className="border border-line  rounded-card p-6 space-y-4 bg-canvas">
          <div className="flex justify-between items-start">
            <h4 className="font-medium text-ink">Project #{index + 1}</h4>
            <div className="flex items-center gap-1">
              <button
                onClick={() => moveArrayItem('projects', index, 'up')}
                disabled={index === 0}
                className={`p-1 rounded-md transition-colors ${index === 0 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Up"
              >
                <ChevronUpIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveArrayItem('projects', index, 'down')}
                disabled={index === formData.projects.length - 1}
                className={`p-1 rounded-md transition-colors ${index === formData.projects.length - 1 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Down"
              >
                <ChevronDownIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => removeArrayItem('projects', index)}
                className="text-danger hover:text-danger p-1"
                aria-label="Delete project"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Project Name *
              </label>
              <input
                type="text"
                required
                value={project.name}
                onChange={(e) => handleInputChange('projects', 'name', e.target.value, index)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`projects_${index}_name`]
                  ? 'border-danger focus:border-danger'
                  : 'border-line-strong'
                  }`}
                placeholder="E-commerce Website"
              />
              {validationErrors[`projects_${index}_name`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`projects_${index}_name`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Technologies (comma-separated)
              </label>
              <input
                type="text"
                value={technologiesInput[index] || ''}
                onChange={(e) => {
                  setTechnologiesInput(prev => ({
                    ...prev,
                    [index]: e.target.value
                  }));
                }}
                onBlur={(e) => {
                  // Process technologies when user finishes typing
                  const techs = e.target.value.split(',').map(tech => tech.trim()).filter(tech => tech);
                  handleInputChange('projects', 'technologies', techs, index);
                }}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${errorBorderClass('projects_' + index + '_technologies')}`}
                placeholder="React, Node.js, MongoDB"
              />
              {validationErrors[`projects_${index}_technologies`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`projects_${index}_technologies`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Project URL
              </label>
              <input
                type="url"
                value={project.url}
                onChange={(e) => handleInputChange('projects', 'url', e.target.value, index)}
                className="w-full px-4 py-3 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                placeholder="https://myproject.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                GitHub URL
              </label>
              <input
                type="url"
                value={project.githubUrl}
                onChange={(e) => handleInputChange('projects', 'githubUrl', e.target.value, index)}
                className="w-full px-4 py-3 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                placeholder="https://github.com/username/project"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink  mb-2">
              Description
            </label>
            <CustomCKEditorComponent
              value={project.description}
              onChange={(value) => handleInputChange('projects', 'description', value, index)}
              placeholder="Describe the project, your role, and key features..."
              showAIButton={true}
              originalText={originalResumeData?.projects[index]?.description}
              aiField="projects"
            />
          </div>
        </div>
      ))}

      {formData.projects.length === 0 && (
        <EmptyState
          icon={<svg className="w-12 h-12 mx-auto mb-4 text-ink-3/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>}
          message="No projects added yet. Select Add project to get started."
        />
      )}
    </div>
  );

  const renderAchievements = () => (
    <div className="space-y-6 mb-4 sm:mb-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold text-ink ">Achievements and awards</h3>
        <button
          onClick={() => addArrayItem('achievements', {
            title: '',
            description: '',
            date: '',
            issuer: ''
          })}
          className="border border-line-strong bg-surface text-ink text-sm font-medium shadow-card px-4 py-2 rounded-lg hover:bg-raised transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add achievement
        </button>
      </div>

      {formData.achievements.map((achievement, index) => (
        <div key={index} data-section="achievements" className="border border-line  rounded-card p-6 space-y-4 bg-canvas">
          <div className="flex justify-between items-start">
            <h4 className="font-medium text-ink">Achievement #{index + 1}</h4>
            <div className="flex items-center gap-1">
              <button
                onClick={() => moveArrayItem('achievements', index, 'up')}
                disabled={index === 0}
                className={`p-1 rounded-md transition-colors ${index === 0 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Up"
              >
                <ChevronUpIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveArrayItem('achievements', index, 'down')}
                disabled={index === formData.achievements.length - 1}
                className={`p-1 rounded-md transition-colors ${index === formData.achievements.length - 1 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                title="Move Down"
              >
                <ChevronDownIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => removeArrayItem('achievements', index)}
                className="text-danger hover:text-danger p-1"
                aria-label="Delete achievement"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Title *
              </label>
              <input
                type="text"
                required
                value={achievement.title}
                onChange={(e) => handleInputChange('achievements', 'title', e.target.value, index)}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`achievements_${index}_title`]
                  ? 'border-danger focus:border-danger'
                  : 'border-line-strong'
                  }`}
                placeholder="Employee of the Year"
              />
              {validationErrors[`achievements_${index}_title`] && (
                <p className="text-danger text-sm mt-1">{validationErrors[`achievements_${index}_title`]}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Issuer
              </label>
              <input
                type="text"
                value={achievement.issuer}
                onChange={(e) => handleInputChange('achievements', 'issuer', e.target.value, index)}
                className="w-full px-4 py-3 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                placeholder="Company Name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink  mb-2">
                Date
              </label>
              <CustomDatePicker
                value={achievement.date}
                onChange={(value) => handleInputChange('achievements', 'date', value, index)}
                placeholder="Select date"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink  mb-2">
              Description
            </label>
            <CustomCKEditorComponent
              value={achievement.description}
              onChange={(value) => handleInputChange('achievements', 'description', value, index)}
              placeholder="Describe the achievement..."
              showAIButton={true}
              originalText={originalResumeData?.achievements[index]?.description}
              aiField="achievements"
            />
          </div>
        </div>
      ))}

      {formData.achievements.length === 0 && (
        <EmptyState
          icon={<svg className="w-12 h-12 mx-auto mb-4 text-ink-3/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>}
          message="No achievements added yet. Select Add achievement to get started."
        />
      )}
    </div>
  );

  const renderCertificationsAndLanguages = () => (
    <div className="space-y-8 mb-4 sm:mb-6">
      {/* Certifications */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-semibold text-ink ">Certifications</h3>
          <button
            onClick={() => addArrayItem('certifications', {
              name: '',
              issuer: '',
              date: '',
              expiryDate: '',
              credentialId: '',
              url: ''
            })}
            className="border border-line-strong bg-surface text-ink text-sm font-medium shadow-card px-4 py-2 rounded-lg hover:bg-raised transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add certification
          </button>
        </div>

        {/* Certification Requirements Notice */}
        <div className="p-4 bg-accent-soft border border-accent/30 rounded-lg">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="text-sm font-medium text-ink mb-1">Certification requirements</h3>
              <p className="text-sm text-accent">
                If you add a certification, the <strong>Certification Name</strong> and <strong>Issuer</strong> are required fields.
                Other fields like dates, credential ID, and verification URL are optional.
              </p>
            </div>
          </div>
        </div>

        {formData.certifications.map((cert, index) => (
          <div key={index} data-section="certifications" className="border border-line  rounded-card p-6 space-y-4 bg-canvas">
            <div className="flex justify-between items-start">
              <h4 className="font-medium text-ink">Certification #{index + 1}</h4>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => moveArrayItem('certifications', index, 'up')}
                  disabled={index === 0}
                  className={`p-1 rounded-md transition-colors ${index === 0 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                  title="Move Up"
                >
                  <ChevronUpIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => moveArrayItem('certifications', index, 'down')}
                  disabled={index === formData.certifications.length - 1}
                  className={`p-1 rounded-md transition-colors ${index === formData.certifications.length - 1 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                  title="Move Down"
                >
                  <ChevronDownIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => removeArrayItem('certifications', index)}
                  className="text-danger hover:text-danger p-1"
                  aria-label="Delete certification"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-ink  mb-2">
                  Certification Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={cert.name}
                  onChange={(e) => handleInputChange('certifications', 'name', e.target.value, index)}
                  onBlur={() => handleInputBlur('certifications', 'name', index)}
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`certifications_${index}_name`]
                    ? 'border-danger focus:border-danger'
                    : 'border-line-strong'
                    }`}
                  placeholder="AWS Certified Solutions Architect"
                />
                {validationErrors[`certifications_${index}_name`] && (
                  <p className="text-danger text-sm mt-1">{validationErrors[`certifications_${index}_name`]}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-ink  mb-2">
                  Issuer <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={cert.issuer}
                  onChange={(e) => handleInputChange('certifications', 'issuer', e.target.value, index)}
                  onBlur={() => handleInputBlur('certifications', 'issuer', index)}
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface  ${validationErrors[`certifications_${index}_issuer`]
                    ? 'border-danger focus:border-danger'
                    : 'border-line-strong'
                    }`}
                  placeholder="Amazon Web Services"
                />
                {validationErrors[`certifications_${index}_issuer`] && (
                  <p className="text-danger text-sm mt-1">{validationErrors[`certifications_${index}_issuer`]}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-ink  mb-2">
                  Issue Date
                </label>
                <CustomDatePicker
                  value={cert.date}
                  onChange={(value) => handleInputChange('certifications', 'date', value, index)}
                  placeholder="Select issue date"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink  mb-2">
                  Expiry Date
                </label>
                <CustomDatePicker
                  value={cert.expiryDate}
                  onChange={(value) => handleInputChange('certifications', 'expiryDate', value, index)}
                  placeholder="Select expiry date"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink  mb-2">
                  Credential ID
                </label>
                <input
                  type="text"
                  value={cert.credentialId}
                  onChange={(e) => handleInputChange('certifications', 'credentialId', e.target.value, index)}
                  className="w-full px-4 py-3 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                  placeholder="ABC123XYZ"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink  mb-2">
                  Verification URL
                </label>
                <input
                  type="url"
                  value={cert.url}
                  onChange={(e) => handleInputChange('certifications', 'url', e.target.value, index)}
                  className="w-full px-4 py-3 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                  placeholder="https://verify.example.com"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Languages */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-semibold text-ink ">Languages</h3>
          <button
            onClick={() => addArrayItem('languages', {
              name: '',
              proficiency: 'conversational'
            })}
            className="border border-line-strong bg-surface text-ink text-sm font-medium shadow-card px-4 py-2 rounded-lg hover:bg-raised transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add language
          </button>
        </div>

        {formData.languages.map((lang, index) => (
          <div key={index} className="border border-line  rounded-card p-4 bg-canvas">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                required
                value={lang.name}
                onChange={(e) => handleInputChange('languages', 'name', e.target.value, index)}
                className="flex-1 min-w-0 px-3 py-2 border border-line-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent placeholder:text-ink-3 text-ink  bg-surface "
                placeholder="Language name"
              />
              <div className="flex gap-2 sm:ml-auto">
                <div className="flex items-center gap-1 mr-2">
                  <button
                    onClick={() => moveArrayItem('languages', index, 'up')}
                    disabled={index === 0}
                    className={`p-1 rounded-md transition-colors ${index === 0 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                    title="Move Up"
                  >
                    <ChevronUpIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveArrayItem('languages', index, 'down')}
                    disabled={index === formData.languages.length - 1}
                    className={`p-1 rounded-md transition-colors ${index === formData.languages.length - 1 ? 'text-ink-3/50 cursor-not-allowed' : 'text-ink-2 hover:bg-raised hover:text-accent'}`}
                    title="Move Down"
                  >
                    <ChevronDownIcon className="w-4 h-4" />
                  </button>
                </div>
                <CustomDropdown
                  value={lang.proficiency}
                  onChange={(value) => handleInputChange('languages', 'proficiency', value, index)}
                  options={[
                    { value: 'basic', label: 'Basic' },
                    { value: 'conversational', label: 'Conversational' },
                    { value: 'fluent', label: 'Fluent' },
                    { value: 'native', label: 'Native' }
                  ]}
                  placeholder="Proficiency"
                  className="w-full sm:w-40 min-w-32"
                />
                <button
                  onClick={() => removeArrayItem('languages', index)}
                  className="text-danger hover:text-danger p-2 flex-shrink-0"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const getStepTitle = () => STEP_TITLES[currentStep - 1];

  const validateCurrentStep = useCallback(() => {
    const allErrors = validateForm().errors;
    const errors = {};

    // Every error belongs to exactly one step (see stepForErrorKey), so nothing
    // can block Save from a step the user isn't looking at without being shown.
    Object.keys(allErrors).forEach(key => {
      if (stepForErrorKey(key) === currentStep) errors[key] = allErrors[key];
    });

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }, [currentStep, validateForm]);

  const isStepValid = useCallback(() => {
    const validation = validateCurrentStep();
    return validation.isValid;
  }, [validateCurrentStep]);





  if (loading && isEditMode) {
    return (
      <LoadingScreen
        title="Loading your resume"
        subtitle="Getting your resume ready to edit."
      />
    );
  }

  const isLastStep = currentStep === totalSteps;

  return (
    <div className="min-h-screen bg-canvas pb-28 pt-16">
      {/* Import in progress: blocks the form while the file is read */}
      <Modal
        open={uploadingResume}
        onClose={() => {}}
        dismissible={false}
        size="lg"
        title="Reading your resume"
        description="We are pulling your details into the form."
      >
        <div className="flex h-[340px] items-center justify-center">
          <AILoader
            title="Reading your resume"
            subtitle="This usually takes 10 to 30 seconds."
          />
        </div>
      </Modal>

      <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6 lg:py-8">
        {/* Top bar: back, save state, draft and clear */}
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" icon={ArrowLeftIcon} onClick={() => navigate('/dashboard')} className="-ml-2">
            Resumes
          </Button>
          <div className="flex items-center gap-1">
            {lastSaved && (
              <span className="mr-1 hidden items-center gap-1.5 font-mono text-xs text-ink-3 sm:inline-flex" aria-live="polite">
                <CheckIcon className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Saved {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <Button variant="ghost" size="sm" icon={BookmarkIcon} onClick={saveDraft} title="Save a draft now">
              <span className="hidden sm:inline">Save draft</span>
              <span className="sr-only sm:hidden">Save draft</span>
            </Button>
            <Button variant="ghost" size="sm" icon={TrashIcon} onClick={clearFormData} className="hover:text-danger" title="Clear the form">
              <span className="hidden sm:inline">Clear</span>
              <span className="sr-only sm:hidden">Clear</span>
            </Button>
          </div>
        </div>

        {/* Title */}
        <div className="mt-6">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-3">
            {isEditMode ? 'Editing resume' : 'New resume'} · Step {currentStep} of {totalSteps}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.4rem] sm:leading-[1.1]">
            {getStepTitle()}
          </h1>
        </div>

        {/* Step rail: earlier steps can be revisited; in edit mode, any step */}
        <ol className="mt-6 grid grid-cols-8 gap-1.5" aria-label="Steps">
          {STEP_LABELS.map((label, i) => {
            const step = i + 1;
            const current = step === currentStep;
            const done = step < currentStep;
            const canGo = !current && (done || isEditMode);
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={canGo ? () => goToStep(step) : undefined}
                  disabled={!canGo}
                  aria-current={current ? 'step' : undefined}
                  aria-label={`Step ${step}: ${STEP_TITLES[i]}${done ? ' (done)' : ''}`}
                  className="group block w-full text-left disabled:cursor-default"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-colors duration-150 ease-out ${
                      current ? 'bg-highlight' : done ? 'bg-ink group-hover:bg-ink-2' : 'bg-line-strong'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`mt-2 hidden truncate text-xs lg:block ${
                      current ? 'font-medium text-ink' : canGo ? 'text-ink-2 group-hover:text-ink' : 'text-ink-3'
                    }`}
                    aria-hidden="true"
                  >
                    {label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Form */}
        <div className="mt-6 rounded-panel border border-line bg-surface p-4 shadow-card sm:p-8">
          {currentStep === 1 && (
            <p className="mb-6 flex items-start gap-2 rounded-control bg-raised px-3 py-2.5 text-sm text-ink-2">
              <InformationCircleIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-ink-3" aria-hidden="true" />
              <span>
                Fields marked <span className="font-semibold text-danger">*</span> are required before you save.
                You can save a draft at any time.
              </span>
            </p>
          )}

          {renderErrorSummary()}

          {renderStepContent()}
        </div>
      </div>

      {/* Navigation */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Button variant="ghost" icon={ChevronLeftIcon} onClick={prevStep} disabled={currentStep === 1}>
            <span className="hidden sm:inline">Previous</span>
            <span className="sr-only sm:hidden">Previous step</span>
          </Button>
          <div className="flex items-center gap-2">
            {isEditMode && (
              <Button icon={BookmarkIcon} onClick={handleSubmit} disabled={loading || uploadingResume}>
                Save now
              </Button>
            )}
            <Button
              variant="brand"
              onClick={nextStep}
              disabled={!isStepValid() || loading || uploadingResume}
              loading={isLastStep && loading}
              iconRight={isLastStep ? CheckIcon : ChevronRightIcon}
            >
              {isLastStep
                ? (loading ? 'Saving' : isEditMode ? 'Update resume' : 'Save resume')
                : 'Next'}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={showClearModal}
        onClose={() => setShowClearModal(false)}
        title="Clear the form?"
        size="sm"
        footer={(
          <>
            <Button onClick={() => setShowClearModal(false)}>Cancel</Button>
            <Button variant="danger" icon={TrashIcon} onClick={confirmClearFormData}>Clear form</Button>
          </>
        )}
      >
        <p className="text-ink-2">
          Everything you have entered is removed and you go back to step 1. This cannot be undone.
        </p>
      </Modal>

      {/* Leaving with unsaved changes */}
      <Modal
        open={blocker.state === 'blocked'}
        onClose={() => { if (!leaving) blocker.reset(); }}
        dismissible={!leaving}
        title="Leave without saving?"
        size="md"
        footer={(
          <>
            <Button onClick={() => blocker.reset()} disabled={leaving}>Stay</Button>
            <Button variant="ghost" onClick={() => blocker.proceed()} disabled={leaving}>Leave without saving</Button>
            <Button
              variant="brand"
              icon={BookmarkIcon}
              loading={leaving}
              onClick={async () => {
                setLeaving(true);
                try {
                  await saveDraft();
                } finally {
                  setLeaving(false);
                  blocker.proceed();
                }
              }}
            >
              Save draft and leave
            </Button>
          </>
        )}
      >
        <p className="text-ink-2">You have changes that are not saved yet.</p>
      </Modal>
    </div>
  );
}

export default ResumeForm;
