import { normalizeMobileNumber, slugify } from '@/lib/utils';
import type {
  AdminUser,
  Announcement,
  AppNotification,
  ContactEnquiry,
  Course,
  CourseAssignment,
  CourseFolder,
  CourseNote,
  DashboardStats,
  DeviceBindingView,
  FaultBrand,
  FaultModel,
  FaultPdf,
  Lesson,
  PublicCourseSummary,
  Student,
  Testimonial,
} from '@/types';
import type { LmsRepositories } from './interfaces';
import {
  DEFAULT_MOCK_ADMIN,
  getMockState,
  getStoredMockAdmin,
  saveMockState,
  setStoredMockAdmin,
} from './mockStore';

const authListeners = new Set<(admin: AdminUser | null) => void>();

function notifyAuthListeners(admin: AdminUser | null) {
  authListeners.forEach((cb) => cb(admin));
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toPublicCourseSummary(
  course: Course,
  folders: CourseFolder[],
  lessons: Lesson[]
): PublicCourseSummary {
  const courseFolders = folders
    .filter((f) => f.courseId === course.id)
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

  const enabledLessons = lessons
    .filter((l) => l.courseId === course.id && l.status === 'enabled')
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

  const publicFolders = courseFolders.map((folder) => ({
    id: folder.id,
    title: folder.title,
    description: folder.description,
    sequenceOrder: folder.sequenceOrder,
    lessons: enabledLessons
      .filter((l) => l.folderId === folder.id)
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
      .map((l) => ({
        title: l.title,
        durationMinutes: l.durationMinutes,
        sequenceOrder: l.sequenceOrder,
      })),
  }));

  // Note: Private/unlisted youtubeUrl is intentionally omitted from public summaries.
  return {
    id: course.id,
    title: course.title,
    slug: course.slug,
    category: course.category,
    priceLabel: course.priceLabel,
    isDemoCourse: course.isDemoCourse,
    instructorName: course.instructorName,
    instructorRole: course.instructorRole,
    shortDescription: course.shortDescription,
    fullDescription: course.fullDescription,
    thumbnailUrl: course.thumbnailUrl,
    level: course.level,
    durationLabel: course.durationLabel,
    lessonCount: enabledLessons.length || course.lessonCount,
    isFeatured: course.isFeatured,
    folders: publicFolders,
    lessonTitles: enabledLessons.map((l) => ({
      title: l.title,
      durationMinutes: l.durationMinutes,
      sequenceOrder: l.sequenceOrder,
    })),
  };
}

export const mockRepositories: LmsRepositories = {
  auth: {
    async getCurrentAdmin() {
      return getStoredMockAdmin();
    },
    async signIn(email, password) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !password || password.length < 6) {
        throw new Error('Invalid email or password.');
      }
      // Demo mode accepts the demo admin credentials or any valid test email + password (>= 6 chars)
      // while clearly displaying demo mode indicator on login.
      const admin: AdminUser = {
        ...DEFAULT_MOCK_ADMIN,
        email: normalizedEmail,
        displayName:
          normalizedEmail === DEFAULT_MOCK_ADMIN.email
            ? DEFAULT_MOCK_ADMIN.displayName
            : normalizedEmail.split('@')[0] || 'Admin User',
        lastLoginAt: new Date().toISOString(),
      };
      setStoredMockAdmin(admin);
      notifyAuthListeners(admin);
      return admin;
    },
    async signOut() {
      setStoredMockAdmin(null);
      notifyAuthListeners(null);
    },
    async updateProfile(displayName) {
      const current = getStoredMockAdmin() ?? DEFAULT_MOCK_ADMIN;
      const updated: AdminUser = {
        ...current,
        displayName: displayName.trim(),
        updatedAt: new Date().toISOString(),
      };
      setStoredMockAdmin(updated);
      notifyAuthListeners(updated);
      return updated;
    },
    async changePassword(currentPassword, newPassword) {
      if (!currentPassword || newPassword.length < 8) {
        throw new Error('New password must be at least 8 characters long.');
      }
    },
    onAuthStateChanged(callback) {
      authListeners.add(callback);
      callback(getStoredMockAdmin());
      return () => {
        authListeners.delete(callback);
      };
    },
  },

  websiteContent: {
    async getWebsiteContent() {
      return structuredClone(getMockState().websiteContent);
    },
    async updateWebsiteContent(content) {
      const state = getMockState();
      const updated = {
        ...structuredClone(content),
        updatedAt: new Date().toISOString(),
      };
      saveMockState({ ...state, websiteContent: updated });
      return updated;
    },
  },

  courses: {
    async getAllCourses() {
      const state = getMockState();
      return state.courses
        .map((c) => ({
          ...c,
          folderCount: state.folders.filter((f) => f.courseId === c.id).length,
          lessonCount: state.lessons.filter((l) => l.courseId === c.id).length,
          enrolledCount: state.assignments.filter(
            (a) => a.courseId === c.id && a.status === 'active'
          ).length,
        }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async getPublicCourses() {
      const state = getMockState();
      return state.courses
        .filter((c) => c.status === 'published' && c.isPublic)
        .map((c) => toPublicCourseSummary(c, state.folders, state.lessons));
    },
    async getPublicCourseBySlugOrId(slugOrId) {
      const state = getMockState();
      const found = state.courses.find(
        (c) =>
          c.status === 'published' &&
          c.isPublic &&
          (c.slug === slugOrId || c.id === slugOrId)
      );
      return found ? toPublicCourseSummary(found, state.folders, state.lessons) : null;
    },
    async getCourseById(id) {
      const state = getMockState();
      const found = state.courses.find((c) => c.id === id);
      if (!found) return null;
      return {
        ...found,
        folderCount: state.folders.filter((f) => f.courseId === id).length,
        lessonCount: state.lessons.filter((l) => l.courseId === id).length,
        enrolledCount: state.assignments.filter(
          (a) => a.courseId === id && a.status === 'active'
        ).length,
      };
    },
    async createCourse(input) {
      const state = getMockState();
      const now = new Date().toISOString();
      const baseSlug = slugify(input.title) || generateId('course');
      const uniqueSlug = state.courses.some((c) => c.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
        : baseSlug;

      const course: Course = {
        id: generateId('course'),
        title: input.title.trim(),
        slug: uniqueSlug,
        category: input.category.trim() || 'Hardware & Schematics',
        priceLabel: input.priceLabel.trim() || '₹4,999',
        isDemoCourse: Boolean(input.isDemoCourse),
        instructorName: input.instructorName.trim() || 'Phone Fix Academy Trainer',
        instructorRole: input.instructorRole.trim() || 'Senior Instructor',
        shortDescription: input.shortDescription.trim(),
        fullDescription: input.fullDescription.trim(),
        thumbnailUrl: input.thumbnailUrl || '/images/course-hardware.svg',
        status: input.status,
        isPublic: input.isPublic,
        isFeatured: input.isFeatured,
        level: input.level,
        durationLabel: input.durationLabel || 'New Course',
        folderCount: 0,
        lessonCount: 0,
        enrolledCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({ ...state, courses: [course, ...state.courses] });
      return course;
    },
    async updateCourse(id, input) {
      const state = getMockState();
      const idx = state.courses.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Course not found.');
      const existing = state.courses[idx];
      const updated: Course = {
        ...existing,
        ...input,
        slug: input.title ? slugify(input.title) || existing.slug : existing.slug,
        updatedAt: new Date().toISOString(),
      };
      const courses = [...state.courses];
      courses[idx] = updated;
      saveMockState({ ...state, courses });
      return updated;
    },
    async deleteCourse(id) {
      const state = getMockState();
      const courses = state.courses.filter((c) => c.id !== id);
      const folders = state.folders.filter((f) => f.courseId !== id);
      const lessons = state.lessons.filter((l) => l.courseId !== id);
      const notes = state.notes.filter((n) => n.courseId !== id);
      const assignments = state.assignments.filter((a) => a.courseId !== id);
      const students = state.students.map((s) => {
        const nextProgress = { ...s.courseProgress };
        delete nextProgress[id];
        return {
          ...s,
          assignedCourseIds: s.assignedCourseIds.filter((cid) => cid !== id),
          courseProgress: nextProgress,
        };
      });
      saveMockState({
        ...state,
        courses,
        folders,
        lessons,
        notes,
        assignments,
        students,
      });
    },
  },

  folders: {
    async getFoldersByCourse(courseId) {
      return getMockState()
        .folders.filter((f) => f.courseId === courseId)
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
    async createFolder(input) {
      const state = getMockState();
      const existing = state.folders.filter((f) => f.courseId === input.courseId);
      const nextOrder =
        existing.length > 0 ? Math.max(...existing.map((f) => f.sequenceOrder)) + 1 : 1;
      const now = new Date().toISOString();
      const folder: CourseFolder = {
        id: generateId('fld'),
        courseId: input.courseId,
        title: input.title.trim(),
        description: input.description.trim(),
        sequenceOrder: nextOrder,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({ ...state, folders: [...state.folders, folder] });
      return folder;
    },
    async updateFolder(id, input) {
      const state = getMockState();
      const idx = state.folders.findIndex((f) => f.id === id);
      if (idx === -1) throw new Error('Folder not found.');
      const updated: CourseFolder = {
        ...state.folders[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const folders = [...state.folders];
      folders[idx] = updated;
      saveMockState({ ...state, folders });
      return updated;
    },
    async deleteFolder(id) {
      const state = getMockState();
      const target = state.folders.find((f) => f.id === id);
      if (!target) return;
      const remainingFolders = state.folders.filter((f) => f.id !== id);
      const reindexed = remainingFolders
        .filter((f) => f.courseId === target.courseId)
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
        .map((f, i) => ({ ...f, sequenceOrder: i + 1 }));
      const otherFolders = remainingFolders.filter((f) => f.courseId !== target.courseId);
      const lessons = state.lessons.filter((l) => l.folderId !== id);
      saveMockState({
        ...state,
        folders: [...otherFolders, ...reindexed],
        lessons,
      });
    },
    async reorderFolders(courseId, orderedFolderIds) {
      const state = getMockState();
      const now = new Date().toISOString();
      const orderMap = new Map(orderedFolderIds.map((id, idx) => [id, idx + 1]));
      const folders = state.folders.map((f) =>
        f.courseId === courseId && orderMap.has(f.id)
          ? { ...f, sequenceOrder: orderMap.get(f.id)!, updatedAt: now }
          : f
      );
      saveMockState({ ...state, folders });
      return folders
        .filter((f) => f.courseId === courseId)
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
  },

  lessons: {
    async getLessonsByCourse(courseId) {
      return getMockState()
        .lessons.filter((l) => l.courseId === courseId)
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
    async getLessonsByFolder(folderId) {
      return getMockState()
        .lessons.filter((l) => l.folderId === folderId)
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
    async createLesson(input) {
      const state = getMockState();
      const folderLessons = state.lessons.filter((l) => l.folderId === input.folderId);
      const nextOrder =
        folderLessons.length > 0
          ? Math.max(...folderLessons.map((l) => l.sequenceOrder)) + 1
          : 1;
      const now = new Date().toISOString();
      const lesson: Lesson = {
        id: generateId('lesson'),
        courseId: input.courseId,
        folderId: input.folderId,
        title: input.title.trim(),
        description: input.description.trim(),
        youtubeUrl: input.youtubeUrl.trim(),
        sequenceOrder: nextOrder,
        durationMinutes: Number(input.durationMinutes) || 15,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      };
      const lessons = [...state.lessons, lesson];
      const courses = state.courses.map((c) =>
        c.id === input.courseId
          ? {
              ...c,
              lessonCount: lessons.filter((l) => l.courseId === input.courseId).length,
              updatedAt: now,
            }
          : c
      );
      saveMockState({ ...state, lessons, courses });
      return lesson;
    },
    async updateLesson(id, input) {
      const state = getMockState();
      const idx = state.lessons.findIndex((l) => l.id === id);
      if (idx === -1) throw new Error('Lesson not found.');
      const updated: Lesson = {
        ...state.lessons[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const lessons = [...state.lessons];
      lessons[idx] = updated;
      saveMockState({ ...state, lessons });
      return updated;
    },
    async deleteLesson(id) {
      const state = getMockState();
      const target = state.lessons.find((l) => l.id === id);
      if (!target) return;
      const remaining = state.lessons.filter((l) => l.id !== id);
      const folderLessons = remaining
        .filter((l) => l.folderId === target.folderId)
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
        .map((l, i) => ({ ...l, sequenceOrder: i + 1 }));
      const otherLessons = remaining.filter((l) => l.folderId !== target.folderId);
      const lessons = [...otherLessons, ...folderLessons];
      const courses = state.courses.map((c) =>
        c.id === target.courseId
          ? {
              ...c,
              lessonCount: lessons.filter((l) => l.courseId === target.courseId).length,
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      saveMockState({ ...state, lessons, courses });
    },
    async reorderLessons(courseId, orderedLessonIds, folderId) {
      const state = getMockState();
      const now = new Date().toISOString();
      const orderMap = new Map(orderedLessonIds.map((id, idx) => [id, idx + 1]));
      const lessons = state.lessons.map((l) =>
        l.courseId === courseId &&
        (!folderId || l.folderId === folderId) &&
        orderMap.has(l.id)
          ? { ...l, sequenceOrder: orderMap.get(l.id)!, updatedAt: now }
          : l
      );
      saveMockState({ ...state, lessons });
      return lessons
        .filter((l) => l.courseId === courseId && (!folderId || l.folderId === folderId))
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
  },

  faultFindings: {
    async getAllBrands() {
      const state = getMockState();
      return state.faultBrands.map((b) => ({
        ...b,
        modelCount: state.faultModels.filter((m) => m.brandId === b.id).length,
      }));
    },
    async createBrand(input) {
      const state = getMockState();
      const now = new Date().toISOString();
      const brand: FaultBrand = {
        id: generateId('brand'),
        name: input.name.trim(),
        tagline: input.tagline.trim(),
        accentColorHex: input.accentColorHex || '#0F3D6E',
        modelCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({ ...state, faultBrands: [...state.faultBrands, brand] });
      return brand;
    },
    async updateBrand(id, input) {
      const state = getMockState();
      const idx = state.faultBrands.findIndex((b) => b.id === id);
      if (idx === -1) throw new Error('Brand not found.');
      const updated: FaultBrand = {
        ...state.faultBrands[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const faultBrands = [...state.faultBrands];
      faultBrands[idx] = updated;
      saveMockState({ ...state, faultBrands });
      return updated;
    },
    async deleteBrand(id) {
      const state = getMockState();
      const removedModelIds = new Set(
        state.faultModels.filter((m) => m.brandId === id).map((m) => m.id)
      );
      saveMockState({
        ...state,
        faultBrands: state.faultBrands.filter((b) => b.id !== id),
        faultModels: state.faultModels.filter((m) => m.brandId !== id),
        faultPdfs: state.faultPdfs.filter((p) => !removedModelIds.has(p.modelId)),
      });
    },
    async getModelsByBrand(brandId) {
      const state = getMockState();
      return state.faultModels
        .filter((m) => m.brandId === brandId)
        .map((m) => ({
          ...m,
          pdfCount: state.faultPdfs.filter((p) => p.modelId === m.id).length,
        }));
    },
    async createModel(input) {
      const state = getMockState();
      const now = new Date().toISOString();
      const model: FaultModel = {
        id: generateId('mdl'),
        brandId: input.brandId,
        name: input.name.trim(),
        seriesOrChipset: input.seriesOrChipset.trim(),
        faultSummary: input.faultSummary.trim(),
        pdfCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({ ...state, faultModels: [...state.faultModels, model] });
      return model;
    },
    async updateModel(id, input) {
      const state = getMockState();
      const idx = state.faultModels.findIndex((m) => m.id === id);
      if (idx === -1) throw new Error('Model not found.');
      const updated: FaultModel = {
        ...state.faultModels[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const faultModels = [...state.faultModels];
      faultModels[idx] = updated;
      saveMockState({ ...state, faultModels });
      return updated;
    },
    async deleteModel(id) {
      const state = getMockState();
      saveMockState({
        ...state,
        faultModels: state.faultModels.filter((m) => m.id !== id),
        faultPdfs: state.faultPdfs.filter((p) => p.modelId !== id),
      });
    },
    async getPdfsByModel(modelId) {
      return getMockState()
        .faultPdfs.filter((p) => p.modelId === modelId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async createPdf(input) {
      const state = getMockState();
      const now = new Date().toISOString();
      const pdf: FaultPdf = {
        id: generateId('fpdf'),
        modelId: input.modelId,
        title: input.title.trim(),
        description: input.description.trim(),
        pdfUrl: input.pdfUrl.trim(),
        storagePath: input.storagePath,
        fileName: input.fileName,
        fileSizeBytes: input.fileSizeBytes,
        pageCount: Number(input.pageCount) || 1,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({ ...state, faultPdfs: [pdf, ...state.faultPdfs] });
      return pdf;
    },
    async updatePdf(id, input) {
      const state = getMockState();
      const idx = state.faultPdfs.findIndex((p) => p.id === id);
      if (idx === -1) throw new Error('PDF not found.');
      const updated: FaultPdf = {
        ...state.faultPdfs[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const faultPdfs = [...state.faultPdfs];
      faultPdfs[idx] = updated;
      saveMockState({ ...state, faultPdfs });
      return updated;
    },
    async deletePdf(id) {
      const state = getMockState();
      saveMockState({
        ...state,
        faultPdfs: state.faultPdfs.filter((p) => p.id !== id),
      });
    },
  },

  notes: {
    async getAllNotes() {
      return [...getMockState().notes].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    },
    async getNotesByCourse(courseId) {
      return getMockState()
        .notes.filter((n) => n.courseId === courseId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async createNote(input) {
      const state = getMockState();
      const now = new Date().toISOString();
      const note: CourseNote = {
        id: generateId('note'),
        courseId: input.courseId,
        title: input.title.trim(),
        description: input.description.trim(),
        pdfUrl: input.pdfUrl,
        storagePath: input.storagePath,
        fileName: input.fileName,
        fileSizeBytes: input.fileSizeBytes,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({ ...state, notes: [note, ...state.notes] });
      return note;
    },
    async updateNote(id, input) {
      const state = getMockState();
      const idx = state.notes.findIndex((n) => n.id === id);
      if (idx === -1) throw new Error('Note not found.');
      const updated: CourseNote = {
        ...state.notes[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const notes = [...state.notes];
      notes[idx] = updated;
      saveMockState({ ...state, notes });
      return updated;
    },
    async deleteNote(id) {
      const state = getMockState();
      saveMockState({
        ...state,
        notes: state.notes.filter((n) => n.id !== id),
      });
    },
  },

  students: {
    async getAllStudents() {
      return [...getMockState().students].sort((a, b) =>
        b.registrationDate.localeCompare(a.registrationDate)
      );
    },
    async getStudentById(id) {
      return getMockState().students.find((s) => s.id === id) ?? null;
    },
    async createStudent(input) {
      const state = getMockState();
      const normalized = normalizeMobileNumber(input.mobileNumber);
      const duplicate = state.students.some(
        (s) => normalizeMobileNumber(s.mobileNumber) === normalized
      );
      if (duplicate) {
        throw new Error('A student with this mobile number already exists.');
      }
      const now = new Date().toISOString();
      const student: Student = {
        id: generateId('stu'),
        fullName: input.fullName.trim(),
        mobileNumber: input.mobileNumber.trim(),
        email: input.email?.trim() || undefined,
        status: input.status,
        registrationDate: now,
        assignedCourseIds: [],
        courseProgress: {},
        deviceStatus: 'unbound',
        updatedAt: now,
      };
      saveMockState({ ...state, students: [student, ...state.students] });
      return student;
    },
    async updateStudent(id, input) {
      const state = getMockState();
      const idx = state.students.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error('Student not found.');
      const now = new Date().toISOString();
      const updated: Student = {
        ...state.students[idx],
        ...input,
        updatedAt: now,
      };
      const students = [...state.students];
      students[idx] = updated;
      const deviceBindings = state.deviceBindings.map((d) =>
        d.studentId === id
          ? {
              ...d,
              studentName: updated.fullName,
              studentMobile: updated.mobileNumber,
            }
          : d
      );
      saveMockState({ ...state, students, deviceBindings });
      return updated;
    },
    async setStudentStatus(id, status) {
      return this.updateStudent(id, { status });
    },
    async resetStudentPassword(id) {
      const state = getMockState();
      const idx = state.students.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error('Student not found.');
      const target = state.students[idx];
      const pool = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#%&*';
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      const tempPassword = Array.from(bytes, (b) => pool[b % pool.length]).join('');
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
      const students = state.students.map((s) =>
        s.id === id ? { ...s, updatedAt: now.toISOString() } : s
      );
      saveMockState({ ...state, students });
      return {
        studentId: target.id,
        studentName: target.fullName,
        mobileNumber: target.mobileNumber,
        defaultPassword: tempPassword,
        expiresAt,
        mustChangePassword: true,
      };
    },
  },

  devices: {
    async getAllDeviceBindings() {
      return [...getMockState().deviceBindings].sort((a, b) =>
        b.lastActiveDate.localeCompare(a.lastActiveDate)
      );
    },
    async activateDevice(studentId) {
      const state = getMockState();
      const now = new Date().toISOString();
      const student = state.students.find((s) => s.id === studentId);
      if (!student) throw new Error('Student not found.');

      let binding = state.deviceBindings.find((d) => d.studentId === studentId);
      if (!binding) {
        binding = {
          id: generateId('dev'),
          studentId,
          studentName: student.fullName,
          studentMobile: student.mobileNumber,
          deviceName: student.activeDeviceName || 'Registered Android Device',
          deviceModel: student.activeDeviceModel || 'Android Device',
          deviceOs: student.activeDeviceOs || 'Android 14',
          status: 'active',
          boundAt: now,
          lastActiveDate: now,
          reactivationCount: 0,
        };
      } else {
        binding = { ...binding, status: 'active', lastActiveDate: now };
      }

      const deviceBindings = [
        binding,
        ...state.deviceBindings.filter((d) => d.studentId !== studentId),
      ];
      const students = state.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              deviceStatus: 'activated' as const,
              activeDeviceName: binding!.deviceName,
              activeDeviceModel: binding!.deviceModel,
              activeDeviceOs: binding!.deviceOs,
              updatedAt: now,
            }
          : s
      );
      saveMockState({ ...state, deviceBindings, students });
      return binding;
    },
    async deactivateDevice(studentId) {
      const state = getMockState();
      const now = new Date().toISOString();
      const existing = state.deviceBindings.find((d) => d.studentId === studentId);
      if (!existing) throw new Error('No bound device found for this student.');
      const updated: DeviceBindingView = {
        ...existing,
        status: 'deactivated',
      };
      const deviceBindings = state.deviceBindings.map((d) =>
        d.studentId === studentId ? updated : d
      );
      const students = state.students.map((s) =>
        s.id === studentId
          ? { ...s, deviceStatus: 'deactivated' as const, updatedAt: now }
          : s
      );
      saveMockState({ ...state, deviceBindings, students });
      return updated;
    },
    async reactivateOnNewDevice(studentId, deviceInfo) {
      const state = getMockState();
      const now = new Date().toISOString();
      const student = state.students.find((s) => s.id === studentId);
      if (!student) throw new Error('Student not found.');
      const existing = state.deviceBindings.find((d) => d.studentId === studentId);

      const updated: DeviceBindingView = {
        id: existing?.id ?? generateId('dev'),
        studentId,
        studentName: student.fullName,
        studentMobile: student.mobileNumber,
        deviceName:
          deviceInfo?.deviceName?.trim() ||
          existing?.deviceName ||
          'Awaiting Next Student Login',
        deviceModel: deviceInfo?.deviceModel?.trim() || existing?.deviceModel || 'Android',
        deviceOs: deviceInfo?.deviceOs?.trim() || existing?.deviceOs || 'Android 14',
        status: 'active',
        boundAt: now,
        lastActiveDate: now,
        reactivationCount: (existing?.reactivationCount ?? 0) + 1,
      };
      const deviceBindings = [
        updated,
        ...state.deviceBindings.filter((d) => d.studentId !== studentId),
      ];
      const students = state.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              deviceStatus: 'activated' as const,
              activeDeviceName: updated.deviceName,
              activeDeviceModel: updated.deviceModel,
              activeDeviceOs: updated.deviceOs,
              updatedAt: now,
            }
          : s
      );
      saveMockState({ ...state, deviceBindings, students });
      return updated;
    },
    async resetDeviceBinding(studentId) {
      const state = getMockState();
      const now = new Date().toISOString();
      const deviceBindings = state.deviceBindings.filter(
        (d) => d.studentId !== studentId
      );
      const students = state.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              deviceStatus: 'unbound' as const,
              activeDeviceName: undefined,
              activeDeviceModel: undefined,
              activeDeviceOs: undefined,
              updatedAt: now,
            }
          : s
      );
      saveMockState({ ...state, deviceBindings, students });
    },
  },

  assignments: {
    async getAllAssignments() {
      return [...getMockState().assignments].sort((a, b) =>
        b.assignedAt.localeCompare(a.assignedAt)
      );
    },
    async getAssignmentsByStudent(studentId) {
      return getMockState().assignments.filter(
        (a) => a.studentId === studentId && a.status === 'active'
      );
    },
    async getAssignmentsByCourse(courseId) {
      return getMockState().assignments.filter(
        (a) => a.courseId === courseId && a.status === 'active'
      );
    },
    async assignCourses(studentId, courseIds, assignedBy) {
      const state = getMockState();
      const now = new Date().toISOString();
      const nextAssignments = [...state.assignments];
      const added: CourseAssignment[] = [];

      for (const courseId of courseIds) {
        const deterministicId = `${studentId}_${courseId}`;
        const existingIdx = nextAssignments.findIndex(
          (a) => a.id === deterministicId || (a.studentId === studentId && a.courseId === courseId)
        );
        if (existingIdx !== -1) {
          if (nextAssignments[existingIdx].status === 'revoked') {
            nextAssignments[existingIdx] = {
              ...nextAssignments[existingIdx],
              status: 'active',
              assignedAt: now,
              assignedBy,
            };
            added.push(nextAssignments[existingIdx]);
          }
          continue;
        }
        const assignment: CourseAssignment = {
          id: deterministicId,
          studentId,
          courseId,
          assignedAt: now,
          assignedBy,
          status: 'active',
          completedLessonIds: [],
          lastUnlockedOrder: 1, // First lesson unlocked sequentially
        };
        nextAssignments.unshift(assignment);
        added.push(assignment);
      }

      const activeCourseIds = nextAssignments
        .filter((a) => a.studentId === studentId && a.status === 'active')
        .map((a) => a.courseId);

      const students = state.students.map((s) => {
        if (s.id !== studentId) return s;
        const nextProgress = { ...s.courseProgress };
        for (const cid of activeCourseIds) {
          if (!nextProgress[cid]) {
            const totalLessons = state.lessons.filter((l) => l.courseId === cid).length;
            nextProgress[cid] = {
              courseId: cid,
              completedLessonIds: [],
              totalLessons,
              percentage: 0,
              lastUnlockedOrder: 1,
              updatedAt: now,
            };
          }
        }
        return {
          ...s,
          assignedCourseIds: activeCourseIds,
          courseProgress: nextProgress,
          updatedAt: now,
        };
      });

      saveMockState({ ...state, assignments: nextAssignments, students });
      return added;
    },
    async removeAssignment(studentId, courseId) {
      const state = getMockState();
      const now = new Date().toISOString();
      const assignments = state.assignments.filter(
        (a) => !(a.studentId === studentId && a.courseId === courseId)
      );
      const students = state.students.map((s) => {
        if (s.id !== studentId) return s;
        const nextProgress = { ...s.courseProgress };
        delete nextProgress[courseId];
        return {
          ...s,
          assignedCourseIds: s.assignedCourseIds.filter((id) => id !== courseId),
          courseProgress: nextProgress,
          updatedAt: now,
        };
      });
      saveMockState({ ...state, assignments, students });
    },
  },

  enquiries: {
    async getAllEnquiries() {
      return [...getMockState().enquiries].sort((a, b) =>
        b.submittedAt.localeCompare(a.submittedAt)
      );
    },
    async submitPublicEnquiry(input) {
      if (input.website && input.website.trim().length > 0) {
        const now = new Date().toISOString();
        return {
          id: generateId('enq'),
          fullName: input.fullName.trim(),
          mobileNumber: input.mobileNumber.trim(),
          subject: input.subject?.trim() || 'Admission Enquiry',
          message: input.message.trim(),
          status: 'New',
          submittedAt: now,
          updatedAt: now,
        };
      }
      const state = getMockState();
      const normalizedMobile = normalizeMobileNumber(input.mobileNumber);
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      const resolvedSubject =
        input.subject?.trim() ||
        (input.interestedCourse?.trim()
          ? `Enquiry: ${input.interestedCourse.trim()}`
          : 'Admission Enquiry');

      const duplicate = state.enquiries.find(
        (e) =>
          normalizeMobileNumber(e.mobileNumber) === normalizedMobile &&
          e.subject.trim().toLowerCase() === resolvedSubject.toLowerCase() &&
          new Date(e.submittedAt).getTime() >= fiveMinutesAgo
      );
      if (duplicate) {
        throw new Error(
          'A similar enquiry was already submitted recently. Our team will reach out shortly.'
        );
      }

      const now = new Date().toISOString();
      const enquiry: ContactEnquiry = {
        id: generateId('enq'),
        fullName: input.fullName.trim(),
        mobileNumber: input.mobileNumber.trim(),
        email: input.email?.trim() || undefined,
        interestedCourse: input.interestedCourse?.trim() || undefined,
        subject: resolvedSubject,
        message: input.message.trim(),
        status: 'New',
        submittedAt: now,
        updatedAt: now,
      };
      saveMockState({ ...state, enquiries: [enquiry, ...state.enquiries] });
      return enquiry;
    },
    async updateEnquiry(id, input) {
      const state = getMockState();
      const idx = state.enquiries.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Enquiry not found.');
      const updated: ContactEnquiry = {
        ...state.enquiries[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const enquiries = [...state.enquiries];
      enquiries[idx] = updated;
      saveMockState({ ...state, enquiries });
      return updated;
    },
    async deleteEnquiry(id) {
      const state = getMockState();
      saveMockState({
        ...state,
        enquiries: state.enquiries.filter((e) => e.id !== id),
      });
    },
  },

  notifications: {
    async getAllNotifications() {
      return [...getMockState().notifications].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    },
    async sendNotification(input) {
      const state = getMockState();
      let sentCount = 0;
      if (input.targetType === 'all_students') {
        sentCount = state.students.filter((s) => s.status === 'active').length;
      } else if (input.targetType === 'selected_students') {
        sentCount = input.targetStudentIds?.length ?? 0;
      } else if (input.targetType === 'course_students' && input.targetCourseId) {
        sentCount = state.assignments.filter(
          (a) => a.courseId === input.targetCourseId && a.status === 'active'
        ).length;
      }

      const notification: AppNotification = {
        id: generateId('notif'),
        title: input.title.trim(),
        message: input.message.trim(),
        type: input.type,
        targetType: input.targetType,
        targetStudentIds: input.targetStudentIds,
        targetCourseId: input.targetCourseId,
        sentCount,
        status: 'sent',
        createdAt: new Date().toISOString(),
        createdBy: input.createdBy,
      };
      saveMockState({
        ...state,
        notifications: [notification, ...state.notifications],
      });
      return notification;
    },
  },

  announcements: {
    async getAllAnnouncements() {
      return [...getMockState().announcements].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    },
    async createAnnouncement(input) {
      const state = getMockState();
      const now = new Date().toISOString();
      const announcement: Announcement = {
        id: generateId('ann'),
        title: input.title.trim(),
        description: input.description.trim(),
        isPublished: input.isPublished,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({
        ...state,
        announcements: [announcement, ...state.announcements],
      });
      return announcement;
    },
    async updateAnnouncement(id, input) {
      const state = getMockState();
      const idx = state.announcements.findIndex((a) => a.id === id);
      if (idx === -1) throw new Error('Announcement not found.');
      const updated: Announcement = {
        ...state.announcements[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const announcements = [...state.announcements];
      announcements[idx] = updated;
      saveMockState({ ...state, announcements });
      return updated;
    },
    async deleteAnnouncement(id) {
      const state = getMockState();
      saveMockState({
        ...state,
        announcements: state.announcements.filter((a) => a.id !== id),
      });
    },
  },

  testimonials: {
    async getAllTestimonials() {
      return [...(getMockState().testimonials ?? [])].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    },
    async getPublishedTestimonials() {
      return (getMockState().testimonials ?? [])
        .filter((t) => t.isPublished)
        .slice(0, 5);
    },
    async createTestimonial(input) {
      const state = getMockState();
      const current = state.testimonials ?? [];
      if (current.length >= 5) {
        throw new Error('Maximum of 5 testimonials allowed. Delete one before adding another.');
      }
      const now = new Date().toISOString();
      const testimonial: Testimonial = {
        id: generateId('test'),
        studentName: input.studentName.trim(),
        roleOrBatch: input.roleOrBatch.trim(),
        city: input.city.trim(),
        rating: Math.min(5, Math.max(1, Number(input.rating) || 5)),
        quote: input.quote.trim(),
        isPublished: input.isPublished,
        createdAt: now,
        updatedAt: now,
      };
      saveMockState({
        ...state,
        testimonials: [testimonial, ...current],
      });
      return testimonial;
    },
    async updateTestimonial(id, input) {
      const state = getMockState();
      const current = state.testimonials ?? [];
      const idx = current.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error('Testimonial not found.');
      const updated: Testimonial = {
        ...current[idx],
        ...input,
        rating:
          input.rating !== undefined
            ? Math.min(5, Math.max(1, Number(input.rating) || 5))
            : current[idx].rating,
        updatedAt: new Date().toISOString(),
      };
      const next = [...current];
      next[idx] = updated;
      saveMockState({ ...state, testimonials: next });
      return updated;
    },
    async deleteTestimonial(id) {
      const state = getMockState();
      saveMockState({
        ...state,
        testimonials: (state.testimonials ?? []).filter((t) => t.id !== id),
      });
    },
  },

  settings: {
    async getSettings() {
      return structuredClone(getMockState().settings);
    },
    async updateSettings(settings) {
      const state = getMockState();
      const updated = {
        ...structuredClone(settings),
        updatedAt: new Date().toISOString(),
      };
      saveMockState({ ...state, settings: updated });
      return updated;
    },
  },

  dashboard: {
    async getDashboardStats(): Promise<DashboardStats> {
      const state = getMockState();
      const activeStudents = state.students.filter((s) => s.status === 'active').length;
      const publishedCourses = state.courses.filter((c) => c.status === 'published').length;
      const newEnquiries = state.enquiries.filter((e) => e.status === 'New').length;

      const monthMap = new Map<string, number>();
      state.students.forEach((s) => {
        const d = new Date(s.registrationDate);
        const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        monthMap.set(label, (monthMap.get(label) ?? 0) + 1);
      });

      const monthlyRegistrations = Array.from(monthMap.entries()).map(([month, students]) => ({
        month,
        students,
      }));

      const courseEnrollments = state.courses.map((c) => ({
        courseTitle: c.title.length > 26 ? `${c.title.slice(0, 24)}…` : c.title,
        students: state.assignments.filter(
          (a) => a.courseId === c.id && a.status === 'active'
        ).length,
      }));

      return {
        totalStudents: state.students.length,
        activeStudents,
        inactiveStudents: state.students.length - activeStudents,
        totalCourses: state.courses.length,
        publishedCourses,
        totalAssignments: state.assignments.filter((a) => a.status === 'active').length,
        totalEnquiries: state.enquiries.length,
        newEnquiries,
        totalFaultBrands: state.faultBrands.length,
        totalFaultModels: state.faultModels.length,
        totalFaultPdfs: state.faultPdfs.length,
        recentStudents: [...state.students]
          .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
          .slice(0, 5),
        recentEnquiries: [...state.enquiries]
          .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
          .slice(0, 5),
        monthlyRegistrations,
        courseEnrollments,
      };
    },
  },

  storage: {
    async uploadImage(file) {
      // In mock mode, generate a data URL so image previews persist in localStorage
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      return { url, storagePath: `mock-uploads/${file.name}` };
    },
    async uploadCoursePdf(file, courseId) {
      return {
        url: 'https://cdn.syncfusion.com/content/PDFViewer/flutter-succinctly.pdf',
        storagePath: `course-notes/${courseId}/${Date.now()}-${file.name}`,
        fileName: file.name,
        fileSizeBytes: file.size,
      };
    },
    async uploadFaultPdf(file, modelId) {
      return {
        url: 'https://cdn.syncfusion.com/content/PDFViewer/flutter-succinctly.pdf',
        storagePath: `fault-pdfs/${modelId}/${Date.now()}-${file.name}`,
        fileName: file.name,
        fileSizeBytes: file.size,
      };
    },
  },
};
