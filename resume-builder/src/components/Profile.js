import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authAPI, uploadAPI, apiHelpers } from '../services/api';
import { toast } from 'react-toastify';
import { useAutoScroll, useScrollToTop } from '../hooks/useAutoScroll';
import EmailVerification from './EmailVerification';
import { DEFAULT_GEMINI_MODEL } from '../constants/ai';
import { validators, sanitizePhoneInput } from '../models/dataModels';
import {
  UserCircleIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  CameraIcon,
  PhotoIcon,
  ExclamationTriangleIcon,
  TrashIcon,
  LockClosedIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline';
import { Badge, Button, Field, Input, Modal, PageHeader, Spinner, Textarea, cx } from './ui';

// Sections listed in the side nav on large screens.
const SECTIONS = [
  { id: 'profile-details', label: 'Personal details' },
  { id: 'profile-ai', label: 'AI tokens and key' },
  { id: 'profile-security', label: 'Password' },
  { id: 'profile-delete', label: 'Delete account' }
];

// One card on the profile page: a titled header and a body.
function ProfileSection({ id, title, description, tone = 'default', children }) {
  const titleId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={cx(
        'scroll-mt-24 rounded-panel border bg-surface shadow-card',
        tone === 'danger' ? 'border-danger/40' : 'border-line'
      )}
    >
      <div className={cx('border-b px-5 py-4 sm:px-6', tone === 'danger' ? 'border-danger/20' : 'border-line')}>
        <h2 id={titleId} className={cx('text-lg font-semibold', tone === 'danger' ? 'text-danger' : 'text-ink')}>
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-ink-2">{description}</p>}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

// A read-only label and value, used when the profile is not being edited.
function DetailRow({ label, className, children }) {
  return (
    <div className={className}>
      <dt className="text-sm text-ink-3">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-ink break-words">{children}</dd>
    </div>
  );
}

const notAdded = <span className="font-normal text-ink-3">Not added</span>;

function Profile() {
  const navigate = useNavigate();
  const { user, updateUser: updateAuthUser, logout, getEmailStatus, balance, refreshBalance } = useAuth();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    location: '',
    geminiApiKey: '',
    geminiModel: '',
    bio: '',
    profilePicture: ''
  });
  const [originalProfile, setOriginalProfile] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailVerificationStatus, setEmailVerificationStatus] = useState(null);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Validation state
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // State for scroll functionality
  const [justSaved, setJustSaved] = useState(false);

  // Validation functions
  const validateField = (name, value) => {
    switch (name) {
      case 'firstName':
        if (!value.trim()) return 'First name is required';
        if (value.trim().length < 2) return 'First name must be at least 2 characters';
        if (value.trim().length > 50) return 'First name must be less than 50 characters';
        if (!/^[a-zA-Z\s'-]+$/.test(value.trim())) return 'First name can only contain letters, spaces, hyphens, and apostrophes';
        return '';

      case 'lastName':
        if (!value.trim()) return 'Last name is required';
        if (value.trim().length < 2) return 'Last name must be at least 2 characters';
        if (value.trim().length > 50) return 'Last name must be less than 50 characters';
        if (!/^[a-zA-Z\s'-]+$/.test(value.trim())) return 'Last name can only contain letters, spaces, hyphens, and apostrophes';
        return '';

      case 'email':
        if (!value.trim()) return 'Email is required';
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value.trim())) return 'Please enter a valid email address';
        return '';

      case 'phone':
        {
          // Optional on the profile: each resume asks for its own phone.
          // Checked only when filled in, with the same rule as the resume form.
          if (!value.trim()) return '';
          if (!validators.phone(value)) return 'Please enter a valid phone number, e.g. +91 98765 43210';
          return '';
        }

      case 'geminiApiKey':
        {
          if (value.trim() && !value.trim().includes('*')) {
            const apiKeyRegex = /^AIza[0-9A-Za-z-_]{20,}$/;
            if (!apiKeyRegex.test(value.trim())) { return 'Please enter a valid API key' };
            return '';
          }
          return '';
        }
      case 'geminiModel':
        {
          if (!value?.trim()) return '';
          if (value.trim().length > 100) return 'Model name must be less than 100 characters';
          // Allow common Gemini model naming patterns (letters, numbers, dot, dash, underscore)
          if (!/^[a-zA-Z0-9._-]+$/.test(value.trim())) return 'Model name can only contain letters, numbers, ".", "_", and "-"';
          return '';
        }
      default:
        return '';
    }
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(profile).forEach(key => {
      if (key !== 'profilePicture' && key !== 'profilePictureOriginal' && key !== 'profilePictureAvatar') {
        const error = validateField(key, profile[key]);
        if (error) newErrors[key] = error;
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Auto-scroll hooks (declared after all state variables)
  const { ref: profilePhotoRef } = useAutoScroll(false, {
    block: 'center',
    delay: 100,
    offset: -50 // Scroll slightly above the profile photo
  });

  const { ref: profileFormRef } = useAutoScroll(false); // Can be triggered manually
  const { scrollToTop } = useScrollToTop(justSaved);

  // Show the latest token balance on this page
  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  // Scroll to top when edit mode is activated
  useEffect(() => {
    if (isEditing) {
      const timer = setTimeout(() => {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [isEditing]);

  // Manual scroll for avatar selector (targets the same profile photo section)
  useEffect(() => {
    if (showAvatarSelector && profilePhotoRef.current) {
      const timer = setTimeout(() => {
        profilePhotoRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest'
        });
      }, 200); // Longer delay for modal animation

      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAvatarSelector]);

  // Professional avatar options
  const professionalAvatars = [
    {
      id: 'avatar-1',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
      name: 'Professional Male 1'
    },
    {
      id: 'avatar-2',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135823.png',
      name: 'Professional Female 1'
    },
    {
      id: 'avatar-3',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135768.png',
      name: 'Professional Male 2'
    },
    {
      id: 'avatar-4',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135789.png',
      name: 'Professional Female 2'
    },
    {
      id: 'avatar-5',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135724.png',
      name: 'Professional Male 3'
    },
    {
      id: 'avatar-6',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135810.png',
      name: 'Professional Female 3'
    },
    {
      id: 'avatar-7',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135743.png',
      name: 'Professional Male 4'
    },
    {
      id: 'avatar-8',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135838.png',
      name: 'Professional Female 4'
    },
    {
      id: 'avatar-9',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135707.png',
      name: 'Business Executive'
    },
    {
      id: 'avatar-10',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135795.png',
      name: 'Professional Manager'
    },
    {
      id: 'avatar-11',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135729.png',
      name: 'Creative Professional'
    },
    {
      id: 'avatar-12',
      url: 'https://cdn-icons-png.flaticon.com/512/3135/3135844.png',
      name: 'Modern Professional'
    }
  ];

  // Check email verification status
  const checkEmailVerificationStatus = useCallback(async () => {
    try {
      const response = await getEmailStatus();
      if (response.success) {
        setEmailVerificationStatus(response.data);
      }
    } catch (error) {
      console.error('Failed to check email verification status:', error);
    }
  }, [getEmailStatus]);

  // Load user data on component mount and when user data changes
  useEffect(() => {
    if (user) {
      // Handle the new profile picture structure
      let profilePictureUrl = '';
      let profilePictureOriginalUrl = '';
      let profilePictureAvatarUrl = '';

      if (user.profilePicture) {
        if (user.profilePicture.type === 'avatar' && user.profilePicture.avatarUrl) {
          // User has selected an avatar
          profilePictureUrl = user.profilePicture.avatarUrl;
          profilePictureOriginalUrl = user.profilePicture.avatarUrl;
          profilePictureAvatarUrl = user.profilePicture.avatarUrl;
        } else if (user.profilePicture.type === 'uploaded' && user.profilePicture.uploadedPhoto) {
          // User has uploaded a photo
          profilePictureUrl = apiHelpers.normalizeUrl(user.profilePicture.uploadedPhoto.thumbnailUrl || user.profilePicture.uploadedPhoto.url);
          profilePictureOriginalUrl = apiHelpers.normalizeUrl(user.profilePicture.uploadedPhoto.url);
          profilePictureAvatarUrl = apiHelpers.normalizeUrl(user.profilePicture.uploadedPhoto.avatarUrl);
        }
      }

      // Legacy support for old structure (temporary)
      if (!profilePictureUrl && user.profilePicture) {
        if (typeof user.profilePicture === 'string') {
          profilePictureUrl = apiHelpers.normalizeUrl(user.profilePicture);
          profilePictureOriginalUrl = apiHelpers.normalizeUrl(user.profilePicture);
        } else if (user.profilePicture.url || user.profilePicture.thumbnailUrl) {
          profilePictureUrl = apiHelpers.normalizeUrl(user.profilePicture.thumbnailUrl || user.profilePicture.url);
          profilePictureOriginalUrl = apiHelpers.normalizeUrl(user.profilePicture.url);
          profilePictureAvatarUrl = apiHelpers.normalizeUrl(user.profilePicture.avatarUrl);
        }
      }

      const userProfile = {
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        location: user.location || '',
        geminiApiKey: user.geminiApiKey || '',
        geminiModel: user.geminiModel || '',
        bio: user.bio || '',
        profilePicture: profilePictureUrl,
        profilePictureOriginal: profilePictureOriginalUrl,
        profilePictureAvatar: profilePictureAvatarUrl,
      };

      // Only update if the profile data has actually changed to avoid unnecessary re-renders
      setProfile(prevProfile => {
        const hasChanged = JSON.stringify(prevProfile) !== JSON.stringify(userProfile);
        return hasChanged ? userProfile : prevProfile;
      });

      setOriginalProfile(prevOriginal => {
        const hasChanged = JSON.stringify(prevOriginal) !== JSON.stringify(userProfile);
        return hasChanged ? userProfile : prevOriginal;
      });

      // Check email verification status
      checkEmailVerificationStatus();
    }
  }, [user, user?.profilePicture, checkEmailVerificationStatus]);

  const handleInputChange = (field, value) => {
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));

    // Validate field on change if it has been touched
    if (touched[field]) {
      const error = validateField(field, value);
      setErrors(prev => ({
        ...prev,
        [field]: error
      }));
    }
  };

  const handleFieldBlur = (field) => {
    setTouched(prev => ({
      ...prev,
      [field]: true
    }));

    const error = validateField(field, profile[field]);
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));
  };

  const handlePasswordChange = (field, value) => {
    setPasswordData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    // Mark all fields as touched and validate
    const allTouched = {};
    Object.keys(profile).forEach(key => {
      if (key !== 'profilePicture' && key !== 'profilePictureOriginal' && key !== 'profilePictureAvatar') {
        allTouched[key] = true;
      }
    });
    setTouched(allTouched);

    // Validate form
    if (!validateForm()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    try {
      setLoading(true);
      const response = await authAPI.updateProfile(profile);

      if (response.success) {
        updateAuthUser(response.data.user);
        setOriginalProfile(profile);
        setIsEditing(false);

        // Clear errors and touched state
        setErrors({});
        setTouched({});

        // Trigger scroll to top after successful save
        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 500); // Reset after animation

        if (response.data.requiresEmailVerification) {
          setNewEmail(profile.email);
          setShowEmailVerification(true);
          toast.info('Profile saved. Check your new email for a verification code.');
        } else {
          toast.success('Profile saved');
        }
      } else {
        throw new Error(response.error || 'Failed to update profile');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setProfile(originalProfile);
    setIsEditing(false);

    // Clear validation state
    setErrors({});
    setTouched({});

    // Scroll to top when canceling edit
    setTimeout(() => {
      scrollToTop();
    }, 100);
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  const validateAndProcessFile = (file) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return false;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return false;
    }

    return true;
  };

  const uploadProfilePicture = async (file) => {
    if (!validateAndProcessFile(file)) return;

    try {
      setUploading(true);
      const response = await uploadAPI.uploadProfilePicture(file);

      if (response.success) {
        // Construct the updated user object manually with the fresh data from the upload response
        const updatedUser = {
          ...user,
          profilePicture: {
            type: 'uploaded',
            uploadedPhoto: {
              url: response.data.url,
              thumbnailUrl: response.data.thumbnailUrl,
              avatarUrl: response.data.avatarUrl || ''
            }
          }
        };

        // Update the AuthContext with the updated user data
        updateAuthUser(updatedUser);

        // Update local profile state with the new profile picture data (normalized)
        const updatedProfile = {
          ...profile,
          profilePicture: apiHelpers.normalizeUrl(response.data.thumbnailUrl || response.data.url),
          profilePictureOriginal: apiHelpers.normalizeUrl(response.data.url),
          profilePictureAvatar: apiHelpers.normalizeUrl(response.data.avatarUrl || '')
        };
        setProfile(updatedProfile);
        setOriginalProfile(updatedProfile);

        toast.success('Profile photo updated');
      } else {
        throw new Error(response.error || 'Failed to upload profile picture');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleProfilePictureChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    await uploadProfilePicture(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      uploadProfilePicture(files[0]);
    }
  };

  const handleRemoveProfilePicture = async () => {
    try {
      setUploading(true);

      // Clear the profile picture from the backend
      const profileData = {
        profilePicture: '',
        profilePictureType: 'uploaded' // Default type when removing
      };

      const profileResponse = await authAPI.updateProfile(profileData);

      if (profileResponse.success) {
        // Update the AuthContext to remove the profile picture
        updateAuthUser(profileResponse.data.user);

        // Clear profile picture from local state
        const updatedProfile = {
          ...profile,
          profilePicture: '',
          profilePictureOriginal: '',
          profilePictureAvatar: ''
        };
        setProfile(updatedProfile);
        setOriginalProfile(updatedProfile);

        toast.success('Profile photo removed');
      } else {
        throw new Error(profileResponse.error || 'Failed to remove profile picture');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleAvatarSelection = async (avatarUrl) => {
    try {
      setSavingAvatar(true);

      // Save the avatar to the backend with the new structure
      const profileData = {
        profilePicture: avatarUrl,
        profilePictureType: 'avatar'
      };

      const response = await authAPI.updateProfile(profileData);

      if (response.success) {
        // Update the AuthContext with the new avatar
        updateAuthUser(response.data.user);

        // Update local profile state with the new avatar data
        const updatedProfile = {
          ...profile,
          profilePicture: apiHelpers.normalizeUrl(avatarUrl),
          profilePictureOriginal: apiHelpers.normalizeUrl(avatarUrl),
          profilePictureAvatar: apiHelpers.normalizeUrl(avatarUrl)
        };
        setProfile(updatedProfile);
        setOriginalProfile(updatedProfile);

        setShowAvatarSelector(false);
        toast.success('Avatar updated');
      } else {
        throw new Error(response.error || 'Failed to save avatar');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      if (passwordData.newPassword !== passwordData.confirmPassword) {
        toast.error('New passwords do not match');
        return;
      }

      if (passwordData.newPassword.length < 8) {
        toast.error('Password must be at least 8 characters long');
        return;
      }

      setLoading(true);
      const response = await authAPI.changePassword(passwordData);

      if (response.success) {
        setShowPasswordModal(false);
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        toast.success('Password changed');
      } else {
        throw new Error(response.error || 'Failed to change password');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setLoading(true);
      const response = await authAPI.deleteAccount();

      if (response.success) {
        await logout();
        toast.success('Account deleted successfully');
        navigate('/');
      } else {
        throw new Error(response.error || 'Failed to delete account');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailVerificationSuccess = () => {
    setShowEmailVerification(false);
    setNewEmail('');
    toast.success('Email verified');

    // Update user data in localStorage and AuthContext
    const updatedUser = { ...user, isEmailVerified: true };
    updateAuthUser(updatedUser);
    apiHelpers.setCurrentUserData(updatedUser);

    // Refresh email verification status
    checkEmailVerificationStatus();
  };

  const handleSkipEmailVerification = () => {
    setShowEmailVerification(false);
    setNewEmail('');
    toast.info('Email verification skipped. You can verify it later from your profile.');
  };


  // Handle verify email button click
  const handleVerifyEmail = async () => {
    try {
      // Show the modal immediately since user already has the email
      setNewEmail(user.email);
      setShowEmailVerification(true);

      // Optionally send a new OTP if needed
      const response = await authAPI.resendOtp();
      if (response.success) {
        toast.success('We sent a new code to your email');
      }
    } catch (error) {
      console.error('Failed to show email verification modal:', error);
    }
  };

  const deleteApiKey = async () => {
    try {
      setUploading(true);

      // Clear the profile picture from the backend
      const profileData = {
        geminiApiKey: null
      };

      const profileResponse = await authAPI.updateProfile(profileData);

      if (profileResponse.success) {
        // Update the AuthContext to remove the profile picture
        const user = profileResponse.data.user;
        updateAuthUser(user);

        // Clear profile picture from local state
        // const updatedProfile = {
        //   ...profile,
        //   geminiApiKey: ''
        //   isOwn
        // };
        setProfile(user);
        setOriginalProfile(user);

        toast.success('API key removed');
      } else {
        throw new Error(profileResponse.error || 'Failed to remove api key');
      }
    } catch (error) {
      const errorMessage = apiHelpers.formatError(error);
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  }

  const photoClickable = isEditing || !profile.profilePicture;
  const fullName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();

  const closePasswordModal = () => {
    setShowPasswordModal(false);
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  // Photo, its fallback initials and the upload / drop states
  const avatarInner = (
    <>
      {profile.profilePicture ? (
        <>
          <img
            src={profile.profilePicture}
            alt="Profile"
            className="h-full w-full rounded-full object-cover"
            onError={(e) => {
              e.target.style.display = 'none';
              const fallback = e.target.nextElementSibling;
              if (fallback) fallback.style.display = 'flex';
            }}
          />
          <span className="hidden h-full w-full items-center justify-center rounded-full bg-accent-soft text-2xl font-semibold text-accent">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </span>
        </>
      ) : (
        <span className="flex flex-col items-center px-3 text-center text-ink-3">
          <UserCircleIcon className="h-12 w-12" aria-hidden="true" />
          {photoClickable && (
            <span className="mt-1 text-xs leading-tight">
              Upload or
              <br />
              drop a photo
            </span>
          )}
        </span>
      )}
      {dragOver && (
        <span className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-accent-soft/95 text-accent">
          <PhotoIcon className="h-6 w-6" aria-hidden="true" />
          <span className="mt-1 text-xs font-medium">Drop photo here</span>
        </span>
      )}
      {uploading && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-full bg-night/70 text-night-ink">
          <Spinner />
          <span className="text-xs font-medium">Uploading</span>
        </span>
      )}
    </>
  );

  const avatarFrame = cx(
    'relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-raised',
    'transition-colors duration-150 ease-out',
    dragOver ? 'border-accent' : 'border-line'
  );

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className={cx('mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10', isEditing && 'pb-28 lg:pb-28')}>
        <Button variant="ghost" size="sm" icon={ArrowLeftIcon} onClick={handleBack} className="-ml-2 mb-5">
          Resumes
        </Button>

        <PageHeader
          eyebrow="Account"
          title="Profile"
          description="Your details, AI settings and account security."
          actions={!isEditing && (
            <Button icon={PencilIcon} onClick={() => setIsEditing(true)}>
              Edit profile
            </Button>
          )}
        />

        <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
          {/* Section nav (large screens) */}
          <nav aria-label="Profile sections" className="hidden lg:block">
            <ul className="sticky top-24 space-y-1">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={cx(
                      'block rounded-control px-3 py-2 text-sm transition-colors duration-150 ease-out hover:bg-raised',
                      s.id === 'profile-delete' ? 'text-danger' : 'text-ink-2 hover:text-ink'
                    )}
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-6">
            {/* Personal details */}
            <ProfileSection
              id="profile-details"
              title="Personal details"
              description="Used to fill in new resumes. Each resume keeps its own copy."
            >
              {/* Photo */}
              <div ref={profilePhotoRef} className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
                  {photoClickable ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={cx(avatarFrame, 'cursor-pointer hover:border-line-strong')}
                      aria-label={profile.profilePicture ? 'Change profile photo' : 'Upload a profile photo'}
                    >
                      {avatarInner}
                    </button>
                  ) : (
                    <div className={avatarFrame}>{avatarInner}</div>
                  )}
                </div>

                <div className="min-w-0 text-center sm:text-left">
                  {fullName && <p className="text-base font-semibold text-ink">{fullName}</p>}
                  {profile.email && <p className="text-sm text-ink-2 break-all">{profile.email}</p>}

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleProfilePictureChange}
                    accept="image/*"
                    className="hidden"
                  />

                  {(photoClickable || isEditing) && (
                    <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                      {photoClickable && (
                        <Button
                          size="sm"
                          icon={CameraIcon}
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading || savingAvatar}
                          loading={uploading}
                        >
                          {uploading ? 'Uploading' : profile.profilePicture ? 'Change photo' : 'Upload photo'}
                        </Button>
                      )}

                      {isEditing && (
                        <Button
                          size="sm"
                          icon={UserCircleIcon}
                          onClick={() => setShowAvatarSelector(true)}
                          disabled={uploading || savingAvatar}
                        >
                          Choose avatar
                        </Button>
                      )}

                      {isEditing && (profile.firstName || profile.lastName) && (
                        <Button
                          size="sm"
                          icon={UserCircleIcon}
                          onClick={() => {
                            const name = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
                            const colors = ['3B82F6', 'EC4899', '10B981', 'F59E0B', '8B5CF6', 'EF4444', '06B6D4', '84CC16'];
                            const randomColor = colors[Math.floor(Math.random() * colors.length)];
                            const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${randomColor}&color=ffffff&size=400&rounded=true&font-size=0.4`;
                            handleAvatarSelection(avatarUrl);
                          }}
                          disabled={uploading || savingAvatar}
                          loading={savingAvatar && !showAvatarSelector}
                        >
                          Use my initials
                        </Button>
                      )}

                      {profile.profilePicture && isEditing && (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={TrashIcon}
                          onClick={handleRemoveProfilePicture}
                          disabled={uploading || savingAvatar}
                          className="text-danger hover:text-danger"
                        >
                          Remove photo
                        </Button>
                      )}
                    </div>
                  )}

                  {photoClickable && (
                    <p className="mt-2 text-xs text-ink-3">JPG or PNG, up to 5 MB. You can also drop a file on the photo.</p>
                  )}
                </div>
              </div>

              {/* Fields */}
              <div ref={profileFormRef} className="mt-6 border-t border-line pt-6">
                {isEditing ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <Field label="First name" required error={errors.firstName}>
                      <Input
                        type="text"
                        autoComplete="given-name"
                        value={profile.firstName}
                        onChange={(e) => handleInputChange('firstName', e.target.value)}
                        onBlur={() => handleFieldBlur('firstName')}
                        placeholder="Your first name"
                      />
                    </Field>
                    <Field label="Last name" required error={errors.lastName}>
                      <Input
                        type="text"
                        autoComplete="family-name"
                        value={profile.lastName}
                        onChange={(e) => handleInputChange('lastName', e.target.value)}
                        onBlur={() => handleFieldBlur('lastName')}
                        placeholder="Your last name"
                      />
                    </Field>
                    <Field
                      label="Email"
                      required
                      error={errors.email}
                      hint="If you change it, we may ask you to verify the new address."
                      className="sm:col-span-2"
                    >
                      <Input
                        type="email"
                        autoComplete="email"
                        value={profile.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        onBlur={() => handleFieldBlur('email')}
                        placeholder="you@example.com"
                      />
                    </Field>
                    <Field label="Phone" optional error={errors.phone}>
                      <Input
                        type="tel"
                        value={profile.phone}
                        inputMode="tel"
                        autoComplete="tel"
                        onChange={(e) => handleInputChange('phone', sanitizePhoneInput(e.target.value))}
                        onBlur={() => handleFieldBlur('phone')}
                        placeholder="+91 98765 43210"
                      />
                    </Field>
                    <Field label="Location" optional>
                      <Input
                        type="text"
                        value={profile.location}
                        onChange={(e) => handleInputChange('location', e.target.value)}
                        placeholder="City, state"
                      />
                    </Field>
                    <Field label="Bio" optional className="sm:col-span-2">
                      <Textarea
                        value={profile.bio}
                        onChange={(e) => handleInputChange('bio', e.target.value)}
                        rows={3}
                        placeholder="A line or two about yourself"
                      />
                    </Field>
                  </div>
                ) : (
                  <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <DetailRow label="First name">{profile.firstName || notAdded}</DetailRow>
                    <DetailRow label="Last name">{profile.lastName || notAdded}</DetailRow>
                    <DetailRow label="Email" className="sm:col-span-2">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="break-all">{profile.email}</span>
                        {emailVerificationStatus && (
                          emailVerificationStatus.isEmailVerified ? (
                            <Badge tone="success">
                              <CheckIcon className="h-3 w-3" aria-hidden="true" />
                              Verified
                            </Badge>
                          ) : (
                            <>
                              <Badge tone="warning">
                                <ExclamationTriangleIcon className="h-3 w-3" aria-hidden="true" />
                                Not verified
                              </Badge>
                              <Button variant="link" className="text-sm" onClick={handleVerifyEmail}>
                                Verify email
                              </Button>
                            </>
                          )
                        )}
                      </span>
                    </DetailRow>
                    <DetailRow label="Phone">{profile.phone || notAdded}</DetailRow>
                    <DetailRow label="Location">{profile.location || notAdded}</DetailRow>
                    <DetailRow label="Bio" className="sm:col-span-2">
                      {profile.bio ? <span className="whitespace-pre-line font-normal leading-relaxed">{profile.bio}</span> : notAdded}
                    </DetailRow>
                  </dl>
                )}
              </div>
            </ProfileSection>

            {/* AI tokens, own key and model */}
            <ProfileSection
              id="profile-ai"
              title="AI tokens and key"
              description="1 token = 1 AI action. With your own Gemini API key, AI actions run on that key instead."
            >
              <section aria-labelledby="profile-ai-tokens-heading" className="rounded-card border border-line bg-raised p-4">
                <h3 id="profile-ai-tokens-heading" className="font-mono text-xs uppercase tracking-[0.14em] text-ink-3">
                  AI tokens
                </h3>
                <div className="mt-2 text-ink" data-testid="profile-token-balance">
                  {user.isOwnApiKey ? (
                    <>
                      <span className="block text-sm font-medium">Not used: AI actions run on your own Gemini API key</span>
                      <span className="mt-1 block text-sm tabular-nums text-ink-2">
                        {`Balance kept for later: ${balance.total} (${balance.purchased} purchased + ${balance.bonus} bonus)`}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="block text-2xl font-semibold tabular-nums">{`${balance.total} ${balance.total === 1 ? 'token' : 'tokens'}`}</span>
                      <span className="mt-1 block text-sm tabular-nums text-ink-2">
                        {`${balance.purchased} purchased + ${balance.bonus} bonus`}
                      </span>
                    </>
                  )}
                </div>
              </section>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {isEditing && !user.isOwnApiKey ? (
                  <Field label="Gemini API key" optional error={errors.geminiApiKey} className="sm:col-span-2">
                    <Input
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={profile.geminiApiKey}
                      onChange={(e) => handleInputChange('geminiApiKey', e.target.value)}
                      placeholder="AIza..."
                    />
                  </Field>
                ) : (
                  <dl className="sm:col-span-2">
                    <DetailRow label="Gemini API key">
                      {profile.geminiApiKey ? (
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="break-all font-normal">{profile.geminiApiKey}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={TrashIcon}
                            onClick={deleteApiKey}
                            disabled={uploading}
                            className="text-danger hover:text-danger"
                          >
                            Remove key
                          </Button>
                        </span>
                      ) : (
                        <span className="flex flex-col items-start gap-1">
                          {notAdded}
                          <Button variant="link" to="/byok" className="text-sm font-normal">
                            How to get a Gemini API key
                          </Button>
                        </span>
                      )}
                    </DetailRow>
                  </dl>
                )}

                {isEditing ? (
                  <Field
                    label="Gemini model"
                    optional
                    error={errors.geminiModel}
                    hint={`Leave empty to use ${DEFAULT_GEMINI_MODEL}.`}
                    className="sm:col-span-2"
                  >
                    <Input
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={profile.geminiModel}
                      onChange={(e) => handleInputChange('geminiModel', e.target.value)}
                      onBlur={() => handleFieldBlur('geminiModel')}
                      placeholder={`Example: ${DEFAULT_GEMINI_MODEL}`}
                    />
                  </Field>
                ) : (
                  <dl className="sm:col-span-2">
                    <DetailRow label="Gemini model">
                      {profile.geminiModel ? (
                        <span className="break-all">{profile.geminiModel}</span>
                      ) : (
                        <span className="font-normal text-ink-3">Default ({DEFAULT_GEMINI_MODEL})</span>
                      )}
                    </DetailRow>
                  </dl>
                )}
              </div>
            </ProfileSection>

            {/* Password */}
            <ProfileSection id="profile-security" title="Password" description="Change the password you use to sign in.">
              <Button icon={LockClosedIcon} onClick={() => setShowPasswordModal(true)}>
                Change password
              </Button>
            </ProfileSection>

            {/* Danger zone */}
            <ProfileSection
              id="profile-delete"
              tone="danger"
              title="Delete account"
              description="Permanently removes your profile, all your resumes and all uploaded files. This cannot be undone."
            >
              <Button variant="danger" icon={TrashIcon} onClick={() => setShowDeleteModal(true)}>
                Delete account
              </Button>
            </ProfileSection>
          </div>
        </div>
      </div>

      {/* Save / cancel bar while editing */}
      {isEditing && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas">
          <div className="mx-auto flex max-w-page items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="hidden text-sm text-ink-2 sm:block">Editing your profile. Changes are not saved yet.</p>
            <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
              <Button icon={XMarkIcon} onClick={handleCancel} disabled={loading}>
                Cancel
              </Button>
              <Button variant="brand" icon={CheckIcon} onClick={handleSave} loading={loading}>
                {loading ? 'Saving' : 'Save changes'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Change password */}
      <Modal
        open={showPasswordModal}
        onClose={closePasswordModal}
        dismissible={!loading}
        title="Change password"
        size="sm"
        footer={(
          <>
            <Button onClick={closePasswordModal} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant="brand"
              icon={CheckIcon}
              onClick={handleChangePassword}
              loading={loading}
              disabled={!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
            >
              {loading ? 'Changing' : 'Change password'}
            </Button>
          </>
        )}
      >
        <div className="space-y-4">
          <Field label="Current password">
            <Input
              type="password"
              autoComplete="current-password"
              value={passwordData.currentPassword}
              onChange={(e) => handlePasswordChange('currentPassword', e.target.value)}
            />
          </Field>
          <Field label="New password" hint="At least 8 characters.">
            <Input
              type="password"
              autoComplete="new-password"
              value={passwordData.newPassword}
              onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
            />
          </Field>
          <Field label="Confirm new password">
            <Input
              type="password"
              autoComplete="new-password"
              value={passwordData.confirmPassword}
              onChange={(e) => handlePasswordChange('confirmPassword', e.target.value)}
            />
          </Field>
        </div>
      </Modal>

      {/* Delete account */}
      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        dismissible={!loading}
        title="Delete your account?"
        size="sm"
        footer={(
          <>
            <Button onClick={() => setShowDeleteModal(false)} disabled={loading}>
              Cancel
            </Button>
            <Button variant="danger" icon={TrashIcon} onClick={handleDeleteAccount} loading={loading}>
              {loading ? 'Deleting' : 'Delete account'}
            </Button>
          </>
        )}
      >
        <p className="text-sm text-ink-2">
          This cannot be undone. It permanently removes all your data, including:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-2">
          <li>Your profile information</li>
          <li>All your resumes</li>
          <li>All uploaded files</li>
        </ul>
      </Modal>

      {/* Choose an avatar */}
      <Modal
        open={showAvatarSelector}
        onClose={() => setShowAvatarSelector(false)}
        dismissible={!savingAvatar}
        title="Choose an avatar"
        description="Pick an illustration to use instead of a photo."
        size="lg"
        footer={(
          <>
            <p className="flex items-center gap-2 text-xs text-ink-3 sm:mr-auto">
              {savingAvatar ? (
                <>
                  <Spinner size="sm" />
                  Saving avatar
                </>
              ) : (
                'Avatars from Flaticon'
              )}
            </p>
            <Button onClick={() => setShowAvatarSelector(false)} disabled={savingAvatar}>
              Cancel
            </Button>
          </>
        )}
      >
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {professionalAvatars.map((avatar) => {
            const selected = profile.profilePicture === avatar.url;
            return (
              <li key={avatar.id}>
                <button
                  type="button"
                  onClick={() => handleAvatarSelection(avatar.url)}
                  disabled={savingAvatar}
                  aria-label={`Use avatar: ${avatar.name}`}
                  aria-pressed={selected}
                  className={cx(
                    'relative block aspect-square w-full overflow-hidden rounded-card border p-3',
                    'transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50',
                    selected ? 'border-accent bg-accent-soft' : 'border-line bg-canvas hover:border-line-strong hover:bg-raised'
                  )}
                >
                  <img
                    src={avatar.url}
                    alt=""
                    className="h-full w-full object-contain"
                    onError={(e) => {
                      // Fall back to initials if the image fails
                      e.target.style.display = 'none';
                      const fallback = e.target.nextElementSibling;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                  <span
                    className="h-full w-full items-center justify-center rounded-control bg-accent-soft text-lg font-semibold text-accent"
                    style={{ display: 'none' }}
                  >
                    {avatar.name.split(' ').map(n => n[0]).join('')}
                  </span>
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-fg">
                      <CheckIcon className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </Modal>

      {/* Email verification */}
      <EmailVerification
        isOpen={showEmailVerification}
        onClose={handleSkipEmailVerification}
        email={newEmail}
        onVerificationSuccess={handleEmailVerificationSuccess}
        onSkip={handleSkipEmailVerification}
        type={newEmail === user?.email ? "profile-verification" : "email-change"}
        showSkip={true}
      />
    </div>
  );
}

export default Profile;
