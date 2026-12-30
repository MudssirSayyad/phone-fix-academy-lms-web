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
  DashboardStats,
  DeviceBindingView,
  EnquiryStatus,
  FaultBrand,
  FaultModel,
  FaultPdf,
  Lesson,
  PublicCourseSummary,
  Student,
  StudentAccountStatus,
  Testimonial,
  WebsiteContent,
} from '@/types';

export interface CreateCourseInput {
  title: string;
  category: string;
  priceLabel: string;
  isDemoCourse: boolean;
  instructorName: string;
  instructorRole: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl: string;
  status: Course['status'];
  isPublic: boolean;
  isFeatured: boolean;
  level: Course['level'];
  durationLabel: string;
  learningMode?: string;
  learningOutcomes?: string[];
  suitableAudience?: string;
}

export interface CreateFolderInput {
  courseId: string;
  title: string;
  description: string;
}

export interface CreateLessonInput {
  courseId: string;
  folderId: string;
  title: string;
  description: string;
  youtubeUrl: string;
  durationMinutes: number;
  status: Lesson['status'];
}

export interface CreateFaultBrandInput {
  name: string;
  tagline: string;
  accentColorHex: string;
}

export interface CreateFaultModelInput {
  brandId: string;
  name: string;
  seriesOrChipset: string;
  faultSummary: string;
}

export interface CreateFaultPdfInput {
  modelId: string;
  title: string;
  description: string;
  pdfUrl: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes?: number;
  pageCount: number;
  status: FaultPdf['status'];
}

export interface CreateNoteInput {
  courseId: string;
  title: string;
  description: string;
  pdfUrl: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes?: number;
  status: CourseNote['status'];
}

export interface CreateStudentInput {
  fullName: string;
  mobileNumber: string;
  email?: string;
  password?: string;
  status: StudentAccountStatus;
}

export interface UpdateStudentInput {
  fullName?: string;
  mobileNumber?: string;
  email?: string;
  status?: StudentAccountStatus;
}

export interface SubmitEnquiryInput {
  fullName: string;
  mobileNumber: string;
  email?: string;
  interestedCourse?: string;
  subject?: string;
  message: string;
  website?: string;
}

export interface CreateNotificationInput {
  title: string;
  message: string;
  type: AppNotification['type'];
  targetType: AppNotification['targetType'];
  targetStudentIds?: string[];
  targetCourseId?: string;
  createdBy: string;
}

export interface CreateAnnouncementInput {
  title: string;
  description: string;
  isPublished: boolean;
}

export interface CreateTestimonialInput {
  studentName: string;
  roleOrBatch: string;
  city: string;
  rating: number;
  quote: string;
  isPublished: boolean;
}

export interface AuthRepository {
  getCurrentAdmin(): Promise<AdminUser | null>;
  signIn(email: string, password: string): Promise<AdminUser>;
  signOut(): Promise<void>;
  updateProfile(displayName: string): Promise<AdminUser>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  onAuthStateChanged(callback: (admin: AdminUser | null) => void): () => void;
}

export interface WebsiteContentRepository {
  getWebsiteContent(): Promise<WebsiteContent>;
  updateWebsiteContent(content: WebsiteContent): Promise<WebsiteContent>;
}

export interface CourseRepository {
  getAllCourses(): Promise<Course[]>;
  getPublicCourses(): Promise<PublicCourseSummary[]>;
  getPublicCourseBySlugOrId(slugOrId: string): Promise<PublicCourseSummary | null>;
  getCourseById(id: string): Promise<Course | null>;
  createCourse(input: CreateCourseInput): Promise<Course>;
  updateCourse(id: string, input: Partial<CreateCourseInput>): Promise<Course>;
  deleteCourse(id: string): Promise<void>;
}

export interface FolderRepository {
  getFoldersByCourse(courseId: string): Promise<CourseFolder[]>;
  createFolder(input: CreateFolderInput): Promise<CourseFolder>;
  updateFolder(id: string, input: Partial<CreateFolderInput> & { sequenceOrder?: number }): Promise<CourseFolder>;
  deleteFolder(id: string): Promise<void>;
  reorderFolders(courseId: string, orderedFolderIds: string[]): Promise<CourseFolder[]>;
}

export interface LessonRepository {
  getLessonsByCourse(courseId: string): Promise<Lesson[]>;
  getLessonsByFolder(folderId: string): Promise<Lesson[]>;
  createLesson(input: CreateLessonInput): Promise<Lesson>;
  updateLesson(id: string, input: Partial<CreateLessonInput> & { sequenceOrder?: number }): Promise<Lesson>;
  deleteLesson(id: string): Promise<void>;
  reorderLessons(courseId: string, orderedLessonIds: string[], folderId?: string): Promise<Lesson[]>;
}

export interface FaultFindingRepository {
  getAllBrands(): Promise<FaultBrand[]>;
  createBrand(input: CreateFaultBrandInput): Promise<FaultBrand>;
  updateBrand(id: string, input: Partial<CreateFaultBrandInput>): Promise<FaultBrand>;
  deleteBrand(id: string): Promise<void>;
  getModelsByBrand(brandId: string): Promise<FaultModel[]>;
  createModel(input: CreateFaultModelInput): Promise<FaultModel>;
  updateModel(id: string, input: Partial<CreateFaultModelInput>): Promise<FaultModel>;
  deleteModel(id: string): Promise<void>;
  getPdfsByModel(modelId: string): Promise<FaultPdf[]>;
  createPdf(input: CreateFaultPdfInput): Promise<FaultPdf>;
  updatePdf(id: string, input: Partial<CreateFaultPdfInput>): Promise<FaultPdf>;
  deletePdf(id: string): Promise<void>;
}

export interface NoteRepository {
  getAllNotes(): Promise<CourseNote[]>;
  getNotesByCourse(courseId: string): Promise<CourseNote[]>;
  createNote(input: CreateNoteInput): Promise<CourseNote>;
  updateNote(id: string, input: Partial<CreateNoteInput>): Promise<CourseNote>;
  deleteNote(id: string): Promise<void>;
}

export interface StudentRepository {
  getAllStudents(): Promise<Student[]>;
  getStudentById(id: string): Promise<Student | null>;
  createStudent(input: CreateStudentInput): Promise<Student>;
  updateStudent(id: string, input: UpdateStudentInput): Promise<Student>;
  setStudentStatus(id: string, status: StudentAccountStatus): Promise<Student>;
  resetStudentPassword(
    id: string
  ): Promise<{
    studentId: string;
    studentName: string;
    mobileNumber: string;
    defaultPassword: string;
    expiresAt?: string;
    mustChangePassword?: boolean;
  }>;
}

export interface DeviceRepository {
  getAllDeviceBindings(): Promise<DeviceBindingView[]>;
  activateDevice(studentId: string): Promise<DeviceBindingView>;
  deactivateDevice(studentId: string): Promise<DeviceBindingView>;
  reactivateOnNewDevice(studentId: string, deviceInfo?: { deviceName?: string; deviceModel?: string; deviceOs?: string }): Promise<DeviceBindingView>;
  resetDeviceBinding(studentId: string): Promise<void>;
}

export interface AssignmentRepository {
  getAllAssignments(): Promise<CourseAssignment[]>;
  getAssignmentsByStudent(studentId: string): Promise<CourseAssignment[]>;
  getAssignmentsByCourse(courseId: string): Promise<CourseAssignment[]>;
  assignCourses(studentId: string, courseIds: string[], assignedBy: string): Promise<CourseAssignment[]>;
  removeAssignment(studentId: string, courseId: string): Promise<void>;
}

export interface EnquiryRepository {
  getAllEnquiries(): Promise<ContactEnquiry[]>;
  submitPublicEnquiry(input: SubmitEnquiryInput): Promise<ContactEnquiry>;
  updateEnquiry(id: string, input: { status?: EnquiryStatus; adminNotes?: string }): Promise<ContactEnquiry>;
  deleteEnquiry(id: string): Promise<void>;
}

export interface NotificationRepository {
  getAllNotifications(): Promise<AppNotification[]>;
  sendNotification(input: CreateNotificationInput): Promise<AppNotification>;
}

export interface AnnouncementRepository {
  getAllAnnouncements(): Promise<Announcement[]>;
  createAnnouncement(input: CreateAnnouncementInput): Promise<Announcement>;
  updateAnnouncement(id: string, input: Partial<CreateAnnouncementInput>): Promise<Announcement>;
  deleteAnnouncement(id: string): Promise<void>;
}

export interface TestimonialRepository {
  getAllTestimonials(): Promise<Testimonial[]>;
  getPublishedTestimonials(): Promise<Testimonial[]>;
  createTestimonial(input: CreateTestimonialInput): Promise<Testimonial>;
  updateTestimonial(id: string, input: Partial<CreateTestimonialInput>): Promise<Testimonial>;
  deleteTestimonial(id: string): Promise<void>;
}

export interface SettingsRepository {
  getSettings(): Promise<AppSettings>;
  updateSettings(settings: AppSettings): Promise<AppSettings>;
}

export interface DashboardRepository {
  getDashboardStats(): Promise<DashboardStats>;
}

export interface StorageRepository {
  uploadImage(file: File, folder: 'logos' | 'website' | 'course-thumbnails'): Promise<{ url: string; storagePath: string }>;
  uploadCoursePdf(file: File, courseId: string): Promise<{ url: string; storagePath: string; fileName: string; fileSizeBytes: number }>;
  uploadFaultPdf(file: File, modelId: string): Promise<{ url: string; storagePath: string; fileName: string; fileSizeBytes: number }>;
}

export interface LmsRepositories {
  auth: AuthRepository;
  websiteContent: WebsiteContentRepository;
  courses: CourseRepository;
  folders: FolderRepository;
  lessons: LessonRepository;
  notes: NoteRepository;
  faultFindings: FaultFindingRepository;
  students: StudentRepository;
  devices: DeviceRepository;
  assignments: AssignmentRepository;
  enquiries: EnquiryRepository;
  notifications: NotificationRepository;
  announcements: AnnouncementRepository;
  testimonials: TestimonialRepository;
  settings: SettingsRepository;
  dashboard: DashboardRepository;
  storage: StorageRepository;
}
