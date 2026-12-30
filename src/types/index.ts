export type DataSourceMode = 'mock' | 'firebase';

export type AdminRole = 'super_admin' | 'admin';

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export type StudentAccountStatus = 'active' | 'inactive';
export type DeviceActivationStatus = 'activated' | 'deactivated' | 'unbound';

export interface StudentCourseProgress {
  courseId: string;
  completedLessonIds: string[];
  totalLessons: number;
  percentage: number;
  lastUnlockedOrder: number;
  updatedAt: string;
}

/**
 * Sanitized student representation for the Admin UI.
 * Never includes passwords, password hashes, or internal device identifiers.
 */
export interface Student {
  id: string;
  fullName: string;
  mobileNumber: string;
  email?: string;
  status: StudentAccountStatus;
  registrationDate: string;
  lastActiveDate?: string;
  assignedCourseIds: string[];
  courseProgress: Record<string, StudentCourseProgress>;
  deviceStatus: DeviceActivationStatus;
  activeDeviceName?: string;
  activeDeviceModel?: string;
  activeDeviceOs?: string;
  updatedAt: string;
}

/**
 * Admin-facing device view model.
 * Internal deviceId / installationId / deviceFingerprint are strictly excluded.
 */
export interface DeviceBindingView {
  id: string;
  studentId: string;
  studentName: string;
  studentMobile: string;
  deviceName: string;
  deviceModel?: string;
  deviceOs?: string;
  status: 'active' | 'deactivated' | 'reset_required';
  boundAt: string;
  lastActiveDate: string;
  reactivationCount: number;
}

export type CourseStatus = 'draft' | 'published' | 'inactive';

export interface Course {
  id: string;
  title: string;
  slug: string;
  category: string;
  priceLabel: string;
  isDemoCourse: boolean;
  instructorName: string;
  instructorRole: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl: string;
  status: CourseStatus;
  isPublic: boolean;
  isFeatured: boolean;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationLabel: string;
  learningMode?: string;
  learningOutcomes?: string[];
  suitableAudience?: string;
  folderCount?: number;
  lessonCount: number;
  enrolledCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseFolder {
  id: string;
  courseId: string;
  title: string;
  description: string;
  sequenceOrder: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Public-safe course summary (never includes private lesson YouTube links).
 */
export interface PublicCourseSummary {
  id: string;
  title: string;
  slug: string;
  category: string;
  priceLabel: string;
  isDemoCourse: boolean;
  instructorName: string;
  instructorRole: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationLabel: string;
  learningMode?: string;
  learningOutcomes?: string[];
  suitableAudience?: string;
  lessonCount: number;
  isFeatured: boolean;
  folders: {
    id: string;
    title: string;
    description: string;
    sequenceOrder: number;
    lessons: { title: string; durationMinutes: number; sequenceOrder: number }[];
  }[];
  lessonTitles: { title: string; durationMinutes: number; sequenceOrder: number }[];
}

export type LessonStatus = 'enabled' | 'disabled';

export interface Lesson {
  id: string;
  courseId: string;
  folderId: string;
  title: string;
  description: string;
  youtubeUrl: string;
  sequenceOrder: number;
  durationMinutes: number;
  status: LessonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FaultBrand {
  id: string;
  name: string;
  tagline: string;
  accentColorHex: string;
  modelCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface FaultModel {
  id: string;
  brandId: string;
  name: string;
  seriesOrChipset: string;
  faultSummary: string;
  pdfCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface FaultPdf {
  id: string;
  modelId: string;
  title: string;
  description: string;
  pdfUrl: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes?: number;
  pageCount: number;
  status: NoteStatus;
  createdAt: string;
  updatedAt: string;
}

export type NoteStatus = 'enabled' | 'disabled';

export interface CourseNote {
  id: string;
  courseId: string;
  title: string;
  description: string;
  pdfUrl: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes?: number;
  status: NoteStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CourseAssignment {
  id: string;
  studentId: string;
  courseId: string;
  assignedAt: string;
  assignedBy: string;
  status: 'active' | 'revoked';
  completedLessonIds: string[];
  lastUnlockedOrder: number;
}

export type EnquiryStatus = 'New' | 'In Progress' | 'Resolved';

export interface ContactEnquiry {
  id: string;
  fullName: string;
  mobileNumber: string;
  email?: string;
  interestedCourse?: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  adminNotes?: string;
  submittedAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'new_course'
  | 'course_assigned'
  | 'notes_uploaded'
  | 'announcement'
  | 'general_update';

export type NotificationTargetType =
  | 'all_students'
  | 'selected_students'
  | 'course_students';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  targetType: NotificationTargetType;
  targetStudentIds?: string[];
  targetCourseId?: string;
  sentCount: number;
  status: 'sent' | 'queued' | 'failed';
  createdAt: string;
  createdBy: string;
}

export interface Announcement {
  id: string;
  title: string;
  description: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  studentName: string;
  roleOrBatch: string;
  city: string;
  rating: number;
  quote: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryItem {
  id: string;
  url: string;
  caption: string;
  altText: string;
  order: number;
  enabled: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  order: number;
  enabled: boolean;
}

export interface LearningAreaItem {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  icon?: string;
}

export interface AppScreenshotItem {
  id: string;
  url: string;
  caption: string;
  altText: string;
}

export interface WebsiteContent {
  company: {
    name: string;
    logoUrl: string;
    tagline: string;
    shortDescription: string;
    fullDescription: string;
    mission: string;
    vision: string;
    highlights: string[];
    promotionalImages: { url: string; caption: string }[];
  };
  home: {
    heroLabel?: string;
    heroHeading: string;
    heroDescription: string;
    heroImageUrl: string;
    heroHighlights?: string[];
    promoVideoUrl: string;
    promoVideoHeading?: string;
    promoVideoDescription?: string;
    promoVideoEnabled?: boolean;
    ctaText: string;
    ctaLink: string;
    learningAreas?: LearningAreaItem[];
    whyChooseUs: { title: string; description: string; icon: string }[];
    features: { title: string; description: string }[];
    appSectionTitle: string;
    appSectionDescription: string;
    studentAppEnabled?: boolean;
    studentAppHighlights?: string[];
    studentAppScreenshots?: AppScreenshotItem[];
    playStoreUrl: string;
  };
  about: {
    heading?: string;
    description: string;
    aboutImageUrl?: string;
    mission: string;
    vision: string;
    highlights: string[];
    whatWeOffer: { title: string; description: string }[];
    whyStudentsChooseUs: string[];
    images: { url: string; caption: string }[];
  };
  gallery?: GalleryItem[];
  faqs?: FaqItem[];
  contact: {
    mobileNumber: string;
    email: string;
    address: string;
    businessHours?: string;
    googleMapsUrl: string;
  };
  social: {
    youtubeUrl: string;
    instagramUrl: string;
    facebookUrl?: string;
    telegramUrl?: string;
    whatsappUrl?: string;
  };
  footer: {
    description: string;
    copyrightText: string;
  };
  legal?: {
    privacyPolicyContent?: string;
    termsContent?: string;
  };
  updatedAt: string;
}

export interface AppSettings {
  maintenanceMode: boolean;
  allowNewStudentRegistrations: boolean;
  enforceSingleDeviceBinding: boolean;
  sequentialLessonUnlocking: boolean;
  supportPhone: string;
  supportEmail: string;
  appLatestVersion: string;
  playStoreUrl: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  totalCourses: number;
  publishedCourses: number;
  totalAssignments: number;
  totalEnquiries: number;
  newEnquiries: number;
  totalFaultBrands: number;
  totalFaultModels: number;
  totalFaultPdfs: number;
  recentStudents: Student[];
  recentEnquiries: ContactEnquiry[];
  monthlyRegistrations: { month: string; students: number }[];
  courseEnrollments: { courseTitle: string; students: number }[];
}
