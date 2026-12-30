import type { DataSourceMode } from '@/types';

export const firebaseClientConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '',
};

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    firebaseClientConfig.apiKey &&
      firebaseClientConfig.authDomain &&
      firebaseClientConfig.projectId &&
      firebaseClientConfig.appId
  );
}

export function getDataSourceMode(): DataSourceMode {
  const configuredMode = process.env.NEXT_PUBLIC_DATA_SOURCE;
  if (configuredMode === 'firebase' && isFirebaseClientConfigured()) {
    return 'firebase';
  }
  return 'mock';
}

export function shouldUseCloudFunctions(): boolean {
  return process.env.NEXT_PUBLIC_USE_CLOUD_FUNCTIONS === 'true';
}

export const FIRESTORE_COLLECTIONS = {
  ADMINS: 'admins',
  STUDENTS: 'students',
  STUDENT_AUTH: 'studentAuth',
  COURSES: 'courses',
  COURSE_FOLDERS: 'courseFolders',
  LESSONS: 'lessons',
  COURSE_NOTES: 'courseNotes',
  FAULT_BRANDS: 'faultBrands',
  FAULT_MODELS: 'faultModels',
  FAULT_PDFS: 'faultPdfs',
  COURSE_ASSIGNMENTS: 'courseAssignments',
  DEVICE_BINDINGS: 'deviceBindings',
  CONTACT_ENQUIRIES: 'contactEnquiries',
  NOTIFICATIONS: 'notifications',
  ANNOUNCEMENTS: 'announcements',
  TESTIMONIALS: 'testimonials',
  WEBSITE_CONTENT: 'websiteContent',
  APP_SETTINGS: 'appSettings',
} as const;
