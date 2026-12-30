import {
  mockAnnouncements,
  mockAppSettings,
  mockAssignments,
  mockContactEnquiries,
  mockCourses,
  mockDeviceBindings,
  mockFaultBrands,
  mockFaultModels,
  mockFaultPdfs,
  mockFolders,
  mockLessons,
  mockNotes,
  mockNotifications,
  mockStudents,
  mockTestimonials,
  mockWebsiteContent,
} from '@/mock';
import type {
  AdminUser,
  Announcement,
  AppNotification,
  AppSettings,
  ContactEnquiry,
  Course,
  CourseAssignment,
  CourseFolder,
  CourseNote,
  DeviceBindingView,
  FaultBrand,
  FaultModel,
  FaultPdf,
  Lesson,
  Student,
  Testimonial,
  WebsiteContent,
} from '@/types';

const STORAGE_KEY = 'pfa_lms_mock_store_v2';
const ADMIN_SESSION_KEY = 'pfa_lms_mock_admin_v2';

export interface MockDatabaseState {
  websiteContent: WebsiteContent;
  courses: Course[];
  folders: CourseFolder[];
  lessons: Lesson[];
  students: Student[];
  deviceBindings: DeviceBindingView[];
  notes: CourseNote[];
  faultBrands: FaultBrand[];
  faultModels: FaultModel[];
  faultPdfs: FaultPdf[];
  assignments: CourseAssignment[];
  enquiries: ContactEnquiry[];
  notifications: AppNotification[];
  announcements: Announcement[];
  testimonials: Testimonial[];
  settings: AppSettings;
}

function createInitialState(): MockDatabaseState {
  return {
    websiteContent: structuredClone(mockWebsiteContent),
    courses: structuredClone(mockCourses),
    folders: structuredClone(mockFolders),
    lessons: structuredClone(mockLessons),
    students: structuredClone(mockStudents),
    deviceBindings: structuredClone(mockDeviceBindings),
    notes: structuredClone(mockNotes),
    faultBrands: structuredClone(mockFaultBrands),
    faultModels: structuredClone(mockFaultModels),
    faultPdfs: structuredClone(mockFaultPdfs),
    assignments: structuredClone(mockAssignments),
    enquiries: structuredClone(mockContactEnquiries),
    notifications: structuredClone(mockNotifications),
    announcements: structuredClone(mockAnnouncements),
    testimonials: structuredClone(mockTestimonials),
    settings: structuredClone(mockAppSettings),
  };
}

let memoryState: MockDatabaseState | null = null;

export function getMockState(): MockDatabaseState {
  if (typeof window === 'undefined') {
    if (!memoryState) {
      memoryState = createInitialState();
    }
    return memoryState;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDatabaseState;
      if (!Array.isArray(parsed.testimonials)) {
        parsed.testimonials = structuredClone(mockTestimonials);
      }
      memoryState = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage read errors and fall back to memory state
  }

  if (!memoryState) {
    memoryState = createInitialState();
    saveMockState(memoryState);
  }
  return memoryState;
}

export function saveMockState(next: MockDatabaseState): void {
  memoryState = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
}

export function resetMockState(): MockDatabaseState {
  const fresh = createInitialState();
  saveMockState(fresh);
  return fresh;
}

export const DEFAULT_MOCK_ADMIN: AdminUser = {
  id: 'admin-pfa-001',
  email: 'admin@phonefixacademy.in',
  displayName: 'Phone Fix Academy Admin',
  role: 'super_admin',
  createdAt: '2026-09-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  lastLoginAt: new Date().toISOString(),
};

export function getStoredMockAdmin(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

export function setStoredMockAdmin(admin: AdminUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (admin) {
      window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(admin));
    } else {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
