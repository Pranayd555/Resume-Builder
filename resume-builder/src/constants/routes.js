// Route constants for better maintainability and organization

// Public routes (accessible to everyone)
export const PUBLIC_ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/register',
  ADMIN_LOGIN: '/admin-login',
  REGISTER: '/register',
  PRIVACY_POLICY: '/privacy-policy',
  TERMS_CONDITIONS: '/terms-conditions',
  CANCELLATION_REFUNDS: '/cancellation-refunds',
  SHIPPING: '/shipping',
  CONTACT_US: '/contact-us',
  BYOK:'/byok',
  UNAUTHORIZED: '/unauthorized',
  AUTH_CALLBACK: '/auth/callback',
  ERROR: '/error',
  NETWORK_TIMEOUT: '/network-timeout'
};

// User routes (require authentication)
export const USER_ROUTES = {
  DASHBOARD: '/dashboard',
  RESUMES: '/resumes',
  RESUME_FORM: '/resume-form',
  TEMPLATE_SELECTION: '/template-selection',
  RESUME_PREVIEW: '/resume-preview',
  FEEDBACK: '/feedback',
  PAYMENT: '/payment',
  PROFILE: '/profile',
  ANALYTICS: '/analytics',
  CREATE_TEMPLATE: '/create-template'
};

// Admin routes (require admin role)
export const ADMIN_ROUTES = {
  DASHBOARD: '/admin/dashboard',
  PROFILE: '/admin/profile',
  USERS: '/admin/users',
  FEEDBACK: '/admin/feedback',
  CONTACTS: '/admin/contacts',
  TOKENS: '/admin/tokens',
  PAYMENTS: '/admin/payments',
  RESUMES: '/admin/resumes',
  TEMPLATES: '/admin/templates',
  ANALYTICS: '/admin/analytics',
  EMAIL_TEST: '/admin/email-test',
  SETTINGS: '/admin/settings'
};

