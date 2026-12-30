import {
  EmailAuthProvider,
  onAuthStateChanged as fbOnAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updatePassword,
} from 'firebase/auth';
import {
  addDoc as fbAddDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc as fbSetDoc,
  updateDoc as fbUpdateDoc,
  where,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
  type DocumentData,
} from 'firebase/firestore';

/**
 * Recursively strips `undefined` keys so Firestore never throws
 * `Unsupported field value: undefined`.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null) {
      const cleaned: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
        if (val !== undefined) {
          cleaned[key] = stripUndefined(val);
        }
      }
      return cleaned as T;
    }
  }
  return value;
}

/**
 * For `updateDoc`: converts top-level `undefined` values to `deleteField()`
 * (so clearing optional fields works cleanly) and strips nested `undefined`.
 */
function sanitizeUpdatePatch(patch: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(patch)) {
    result[key] = val === undefined ? deleteField() : stripUndefined(val);
  }
  return result;
}

function addDoc<T extends DocumentData>(
  ref: CollectionReference<T>,
  data: T
) {
  return fbAddDoc(ref, stripUndefined(data));
}

function setDoc<T extends DocumentData>(
  ref: DocumentReference<T>,
  data: T
) {
  return fbSetDoc(ref, stripUndefined(data));
}

function updateDoc(
  ref: DocumentReference<DocumentData>,
  data: Record<string, unknown>
) {
  return fbUpdateDoc(ref, sanitizeUpdatePatch(data));
}
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import { mockWebsiteContent, mockAppSettings } from '@/mock';
import { slugify } from '@/lib/utils';
import {
  getFirebaseAuth,
  getFirebaseFunctions,
  getFirebaseStorage,
  getFirestoreDb,
} from '@/services/firebase/client';
import {
  FIRESTORE_COLLECTIONS,
  shouldUseCloudFunctions,
} from '@/services/firebase/config';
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
  FaultBrand,
  FaultModel,
  FaultPdf,
  Lesson,
  PublicCourseSummary,
  Student,
  Testimonial,
  WebsiteContent,
} from '@/types';
import type { LmsRepositories } from './interfaces';

function requireDb() {
  const db = getFirestoreDb();
  if (!db) throw new Error('Firestore is not configured.');
  return db;
}

function requireAuth() {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Auth is not configured.');
  return auth;
}

function requireStorage() {
  const storage = getFirebaseStorage();
  if (!storage) throw new Error('Firebase Storage is not configured.');
  return storage;
}

async function callAdminEndpoint<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  body?: unknown
): Promise<T> {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user) throw new Error('Admin authentication required.');
  const token = await user.getIdToken();
  const res = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Operation failed.');
  }
  return payload as T;
}

async function invokeSensitiveAction<T>(
  cloudFunctionName: string,
  apiPath: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body: Record<string, unknown>
): Promise<T> {
  if (shouldUseCloudFunctions()) {
    const fns = getFirebaseFunctions();
    if (!fns) throw new Error('Firebase Functions not configured.');
    const fn = httpsCallable<Record<string, unknown>, T>(fns, cloudFunctionName);
    const result = await fn(body);
    return result.data;
  }
  return callAdminEndpoint<T>(apiPath, method, body);
}

async function fetchAdminRecord(uid: string): Promise<AdminUser | null> {
  const db = requireDb();
  const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.ADMINS, uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: snap.id,
    email: String(data.email || ''),
    displayName: String(data.displayName || 'Admin'),
    role: data.role === 'super_admin' ? 'super_admin' : 'admin',
    avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
    createdAt: String(data.createdAt || new Date().toISOString()),
    updatedAt: String(data.updatedAt || new Date().toISOString()),
    lastLoginAt: data.lastLoginAt ? String(data.lastLoginAt) : undefined,
  };
}

export const firebaseRepositories: LmsRepositories = {
  auth: {
    async getCurrentAdmin() {
      const auth = getFirebaseAuth();
      const user = auth?.currentUser;
      if (!user) return null;
      return fetchAdminRecord(user.uid);
    },
    async signIn(email, password) {
      const auth = requireAuth();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const admin = await fetchAdminRecord(cred.user.uid);
      if (!admin) {
        await fbSignOut(auth);
        throw new Error(
          'Access denied. This account is not registered as an authorized admin.'
        );
      }
      const db = requireDb();
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.ADMINS, cred.user.uid), {
        lastLoginAt: new Date().toISOString(),
      }).catch(() => undefined);
      return admin;
    },
    async signOut() {
      const auth = requireAuth();
      await fbSignOut(auth);
    },
    async updateProfile(displayName) {
      const auth = requireAuth();
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated.');
      const db = requireDb();
      const updatedAt = new Date().toISOString();
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.ADMINS, user.uid), {
        displayName: displayName.trim(),
        updatedAt,
      });
      const updated = await fetchAdminRecord(user.uid);
      if (!updated) throw new Error('Admin profile not found.');
      return updated;
    },
    async changePassword(currentPassword, newPassword) {
      const auth = requireAuth();
      const user = auth.currentUser;
      if (!user || !user.email) throw new Error('Not authenticated.');
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
    },
    onAuthStateChanged(callback) {
      const auth = getFirebaseAuth();
      if (!auth) {
        callback(null);
        return () => undefined;
      }
      return fbOnAuthStateChanged(auth, async (user) => {
        if (!user) {
          callback(null);
          return;
        }
        try {
          const admin = await fetchAdminRecord(user.uid);
          if (!admin) {
            await fbSignOut(auth);
            callback(null);
            return;
          }
          callback(admin);
        } catch {
          callback(null);
        }
      });
    },
  },

  websiteContent: {
    async getWebsiteContent() {
      const db = requireDb();
      const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.WEBSITE_CONTENT, 'main'));
      if (!snap.exists()) {
        return structuredClone(mockWebsiteContent);
      }
      return snap.data() as WebsiteContent;
    },
    async updateWebsiteContent(content) {
      const db = requireDb();
      const updated: WebsiteContent = {
        ...content,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.WEBSITE_CONTENT, 'main'), updated);
      return updated;
    },
  },

  courses: {
    async getAllCourses() {
      const db = requireDb();
      const snap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.COURSES), orderBy('updatedAt', 'desc'))
      );
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
    },
    async getPublicCourses() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.COURSES),
          where('status', '==', 'published'),
          where('isPublic', '==', true)
        )
      );
      return snap.docs.map((d) => {
        const data = d.data() as Course & {
          publicCurriculum?: { title: string; durationMinutes: number; sequenceOrder: number }[];
        };
        return {
          id: d.id,
          title: data.title,
          slug: data.slug,
          category: data.category ?? 'Hardware & Schematics',
          priceLabel: data.priceLabel ?? '₹4,999',
          isDemoCourse: Boolean(data.isDemoCourse),
          instructorName: data.instructorName ?? 'Phone Fix Academy Trainer',
          instructorRole: data.instructorRole ?? 'Senior Instructor',
          shortDescription: data.shortDescription,
          fullDescription: data.fullDescription,
          thumbnailUrl: data.thumbnailUrl,
          level: data.level,
          durationLabel: data.durationLabel,
          lessonCount: data.lessonCount,
          isFeatured: data.isFeatured,
          folders: (data as unknown as { publicFolders?: PublicCourseSummary['folders'] }).publicFolders ?? [],
          lessonTitles: data.publicCurriculum ?? [],
        } satisfies PublicCourseSummary;
      });
    },
    async getPublicCourseBySlugOrId(slugOrId) {
      const courses = await this.getPublicCourses();
      return courses.find((c) => c.slug === slugOrId || c.id === slugOrId) ?? null;
    },
    async getCourseById(id) {
      const db = requireDb();
      const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.COURSES, id));
      return snap.exists()
        ? ({ id: snap.id, ...(snap.data() as Omit<Course, 'id'>) } satisfies Course)
        : null;
    },
    async createCourse(input) {
      const db = requireDb();
      const now = new Date().toISOString();
      const data: Omit<Course, 'id'> = {
        ...input,
        slug: slugify(input.title) || `course-${Date.now().toString(36)}`,
        lessonCount: 0,
        enrolledCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.COURSES), data);
      return { id: refDoc.id, ...data };
    },
    async updateCourse(id, input) {
      const db = requireDb();
      const now = new Date().toISOString();
      const patch: Record<string, unknown> = { ...input, updatedAt: now };
      if (input.title) {
        patch.slug = slugify(input.title);
      }
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.COURSES, id), patch);
      const updated = await this.getCourseById(id);
      if (!updated) throw new Error('Course not found after update.');
      return updated;
    },
    async deleteCourse(id) {
      const db = requireDb();
      const batch = writeBatch(db);
      batch.delete(doc(db, FIRESTORE_COLLECTIONS.COURSES, id));

      const [foldersSnap, lessonsSnap, notesSnap, assignSnap] = await Promise.all([
        getDocs(
          query(collection(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS), where('courseId', '==', id))
        ),
        getDocs(
          query(collection(db, FIRESTORE_COLLECTIONS.LESSONS), where('courseId', '==', id))
        ),
        getDocs(
          query(collection(db, FIRESTORE_COLLECTIONS.COURSE_NOTES), where('courseId', '==', id))
        ),
        getDocs(
          query(
            collection(db, FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS),
            where('courseId', '==', id)
          )
        ),
      ]);

      foldersSnap.forEach((d) => batch.delete(d.ref));
      lessonsSnap.forEach((d) => batch.delete(d.ref));
      notesSnap.forEach((d) => batch.delete(d.ref));
      assignSnap.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    },
  },

  folders: {
    async getFoldersByCourse(courseId) {
      const db = requireDb();
      const snap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS), where('courseId', '==', courseId))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CourseFolder, 'id'>) }))
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
    async createFolder(input) {
      const db = requireDb();
      const existing = await this.getFoldersByCourse(input.courseId);
      const nextOrder =
        existing.length > 0 ? Math.max(...existing.map((f) => f.sequenceOrder)) + 1 : 1;
      const now = new Date().toISOString();
      const data: Omit<CourseFolder, 'id'> = {
        ...input,
        sequenceOrder: nextOrder,
        createdAt: now,
        updatedAt: now,
      };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS), data);
      const created = { id: refDoc.id, ...data };
      await syncCourseCurriculumMetadata(db, input.courseId);
      return created;
    },
    async updateFolder(id, input) {
      const db = requireDb();
      const refDoc = doc(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS, id);
      await updateDoc(refDoc, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(refDoc);
      const updated = { id: snap.id, ...(snap.data() as Omit<CourseFolder, 'id'>) };
      await syncCourseCurriculumMetadata(db, updated.courseId);
      return updated;
    },
    async deleteFolder(id) {
      const db = requireDb();
      const folderRef = doc(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS, id);
      const snap = await getDoc(folderRef);
      if (!snap.exists()) return;
      const courseId = String(snap.data().courseId || '');
      const childLessonsSnap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.LESSONS), where('folderId', '==', id))
      );
      const batch = writeBatch(db);
      batch.delete(folderRef);
      childLessonsSnap.forEach((d) => batch.delete(d.ref));
      await batch.commit();

      if (courseId) {
        const remainingFolders = await this.getFoldersByCourse(courseId);
        if (remainingFolders.length > 0) {
          const reindexBatch = writeBatch(db);
          let dirty = false;
          remainingFolders.forEach((f, idx) => {
            const nextOrder = idx + 1;
            if (f.sequenceOrder !== nextOrder) {
              dirty = true;
              reindexBatch.update(doc(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS, f.id), {
                sequenceOrder: nextOrder,
                updatedAt: new Date().toISOString(),
              });
            }
          });
          if (dirty) await reindexBatch.commit();
        }
        await syncCourseCurriculumMetadata(db, courseId);
      }
    },
    async reorderFolders(courseId, orderedFolderIds) {
      const db = requireDb();
      const batch = writeBatch(db);
      const now = new Date().toISOString();
      orderedFolderIds.forEach((id, idx) => {
        batch.update(doc(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS, id), {
          sequenceOrder: idx + 1,
          updatedAt: now,
        });
      });
      await batch.commit();
      await syncCourseCurriculumMetadata(db, courseId);
      return this.getFoldersByCourse(courseId);
    },
  },

  lessons: {
    async getLessonsByCourse(courseId) {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.LESSONS),
          where('courseId', '==', courseId)
        )
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Lesson, 'id'>) }))
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
    async getLessonsByFolder(folderId) {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.LESSONS),
          where('folderId', '==', folderId)
        )
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Lesson, 'id'>) }))
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    },
    async createLesson(input) {
      const db = requireDb();
      const existingInFolder = input.folderId
        ? await this.getLessonsByFolder(input.folderId)
        : await this.getLessonsByCourse(input.courseId);
      const nextOrder =
        existingInFolder.length > 0
          ? Math.max(...existingInFolder.map((l) => l.sequenceOrder)) + 1
          : 1;
      const now = new Date().toISOString();
      const data: Omit<Lesson, 'id'> = {
        ...input,
        sequenceOrder: nextOrder,
        createdAt: now,
        updatedAt: now,
      };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.LESSONS), data);
      const created = { id: refDoc.id, ...data };
      await syncCourseCurriculumMetadata(db, input.courseId);
      return created;
    },
    async updateLesson(id, input) {
      const db = requireDb();
      const lessonRef = doc(db, FIRESTORE_COLLECTIONS.LESSONS, id);
      await updateDoc(lessonRef, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(lessonRef);
      const updated = { id: snap.id, ...(snap.data() as Omit<Lesson, 'id'>) };
      await syncCourseCurriculumMetadata(db, updated.courseId);
      return updated;
    },
    async deleteLesson(id) {
      const db = requireDb();
      const lessonRef = doc(db, FIRESTORE_COLLECTIONS.LESSONS, id);
      const snap = await getDoc(lessonRef);
      if (!snap.exists()) return;
      const courseId = String(snap.data().courseId);
      const folderId = String(snap.data().folderId || '');
      await deleteDoc(lessonRef);
      const remaining = folderId
        ? await this.getLessonsByFolder(folderId)
        : await this.getLessonsByCourse(courseId);
      const batch = writeBatch(db);
      let dirty = false;
      remaining.forEach((l, idx) => {
        const nextOrder = idx + 1;
        if (l.sequenceOrder !== nextOrder) {
          dirty = true;
          batch.update(doc(db, FIRESTORE_COLLECTIONS.LESSONS, l.id), {
            sequenceOrder: nextOrder,
            updatedAt: new Date().toISOString(),
          });
        }
      });
      if (dirty) await batch.commit();
      await syncCourseCurriculumMetadata(db, courseId);
    },
    async reorderLessons(courseId, orderedLessonIds) {
      const db = requireDb();
      const batch = writeBatch(db);
      const now = new Date().toISOString();
      orderedLessonIds.forEach((id, idx) => {
        batch.update(doc(db, FIRESTORE_COLLECTIONS.LESSONS, id), {
          sequenceOrder: idx + 1,
          updatedAt: now,
        });
      });
      await batch.commit();
      const updated = await this.getLessonsByCourse(courseId);
      await syncCourseCurriculumMetadata(db, courseId);
      return updated;
    },
  },

  notes: {
    async getAllNotes() {
      const db = requireDb();
      const snap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.COURSE_NOTES), orderBy('createdAt', 'desc'))
      );
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseNote, 'id'>) }));
    },
    async getNotesByCourse(courseId) {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.COURSE_NOTES),
          where('courseId', '==', courseId)
        )
      );
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseNote, 'id'>) }));
    },
    async createNote(input) {
      const db = requireDb();
      const now = new Date().toISOString();
      const data: Omit<CourseNote, 'id'> = {
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.COURSE_NOTES), data);
      return { id: refDoc.id, ...data };
    },
    async updateNote(id, input) {
      const db = requireDb();
      const noteRef = doc(db, FIRESTORE_COLLECTIONS.COURSE_NOTES, id);
      await updateDoc(noteRef, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(noteRef);
      return { id: snap.id, ...(snap.data() as Omit<CourseNote, 'id'>) };
    },
    async deleteNote(id) {
      const db = requireDb();
      await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.COURSE_NOTES, id));
    },
  },

  faultFindings: {
    async getAllBrands() {
      const db = requireDb();
      const [brandsSnap, modelsSnap] = await Promise.all([
        getDocs(collection(db, FIRESTORE_COLLECTIONS.FAULT_BRANDS)),
        getDocs(collection(db, FIRESTORE_COLLECTIONS.FAULT_MODELS)),
      ]);
      const counts = new Map<string, number>();
      modelsSnap.forEach((d) => {
        const brandId = String(d.data().brandId ?? '');
        counts.set(brandId, (counts.get(brandId) ?? 0) + 1);
      });
      return brandsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FaultBrand, 'id'>),
        modelCount: counts.get(d.id) ?? 0,
      }));
    },
    async createBrand(input) {
      const db = requireDb();
      const now = new Date().toISOString();
      const data: Omit<FaultBrand, 'id'> = { ...input, createdAt: now, updatedAt: now };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.FAULT_BRANDS), data);
      return { id: refDoc.id, ...data, modelCount: 0 };
    },
    async updateBrand(id, input) {
      const db = requireDb();
      const refDoc = doc(db, FIRESTORE_COLLECTIONS.FAULT_BRANDS, id);
      await updateDoc(refDoc, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(refDoc);
      return { id: snap.id, ...(snap.data() as Omit<FaultBrand, 'id'>) };
    },
    async deleteBrand(id) {
      const db = requireDb();
      const modelsSnap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.FAULT_MODELS), where('brandId', '==', id))
      );
      const batch = writeBatch(db);
      batch.delete(doc(db, FIRESTORE_COLLECTIONS.FAULT_BRANDS, id));
      for (const modelDoc of modelsSnap.docs) {
        batch.delete(modelDoc.ref);
        const pdfsSnap = await getDocs(
          query(
            collection(db, FIRESTORE_COLLECTIONS.FAULT_PDFS),
            where('modelId', '==', modelDoc.id)
          )
        );
        pdfsSnap.forEach((pdfDoc) => batch.delete(pdfDoc.ref));
      }
      await batch.commit();
    },
    async getModelsByBrand(brandId) {
      const db = requireDb();
      const [modelsSnap, pdfsSnap] = await Promise.all([
        getDocs(query(collection(db, FIRESTORE_COLLECTIONS.FAULT_MODELS), where('brandId', '==', brandId))),
        getDocs(collection(db, FIRESTORE_COLLECTIONS.FAULT_PDFS)),
      ]);
      const counts = new Map<string, number>();
      pdfsSnap.forEach((d) => {
        const modelId = String(d.data().modelId ?? '');
        counts.set(modelId, (counts.get(modelId) ?? 0) + 1);
      });
      return modelsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FaultModel, 'id'>),
        pdfCount: counts.get(d.id) ?? 0,
      }));
    },
    async createModel(input) {
      const db = requireDb();
      const now = new Date().toISOString();
      const data: Omit<FaultModel, 'id'> = { ...input, createdAt: now, updatedAt: now };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.FAULT_MODELS), data);
      return { id: refDoc.id, ...data, pdfCount: 0 };
    },
    async updateModel(id, input) {
      const db = requireDb();
      const refDoc = doc(db, FIRESTORE_COLLECTIONS.FAULT_MODELS, id);
      await updateDoc(refDoc, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(refDoc);
      return { id: snap.id, ...(snap.data() as Omit<FaultModel, 'id'>) };
    },
    async deleteModel(id) {
      const db = requireDb();
      const pdfsSnap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.FAULT_PDFS), where('modelId', '==', id))
      );
      const batch = writeBatch(db);
      batch.delete(doc(db, FIRESTORE_COLLECTIONS.FAULT_MODELS, id));
      pdfsSnap.forEach((pdfDoc) => batch.delete(pdfDoc.ref));
      await batch.commit();
    },
    async getPdfsByModel(modelId) {
      const db = requireDb();
      const snap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.FAULT_PDFS), where('modelId', '==', modelId))
      );
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FaultPdf, 'id'>) }));
    },
    async createPdf(input) {
      const db = requireDb();
      const now = new Date().toISOString();
      const data: Omit<FaultPdf, 'id'> = { ...input, createdAt: now, updatedAt: now };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.FAULT_PDFS), data);
      return { id: refDoc.id, ...data };
    },
    async updatePdf(id, input) {
      const db = requireDb();
      const refDoc = doc(db, FIRESTORE_COLLECTIONS.FAULT_PDFS, id);
      await updateDoc(refDoc, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(refDoc);
      return { id: snap.id, ...(snap.data() as Omit<FaultPdf, 'id'>) };
    },
    async deletePdf(id) {
      const db = requireDb();
      await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.FAULT_PDFS, id));
    },
  },

  students: {
    async getAllStudents() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.STUDENTS),
          orderBy('registrationDate', 'desc')
        )
      );
      return snap.docs.map((d) => sanitizeStudentDoc(d.id, d.data()));
    },
    async getStudentById(id) {
      const db = requireDb();
      const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.STUDENTS, id));
      return snap.exists() ? sanitizeStudentDoc(snap.id, snap.data()) : null;
    },
    async createStudent(input) {
      return invokeSensitiveAction<Student>(
        'adminCreateStudent',
        '/api/admin/students',
        'POST',
        { ...input }
      );
    },
    async updateStudent(id, input) {
      return invokeSensitiveAction<Student>(
        'adminUpdateStudent',
        `/api/admin/students/${id}`,
        'PATCH',
        { studentId: id, ...input }
      );
    },
    async setStudentStatus(id, status) {
      return invokeSensitiveAction<Student>(
        'adminUpdateStudentStatus',
        `/api/admin/students/${id}`,
        'PATCH',
        { studentId: id, status }
      );
    },
    async resetStudentPassword(id) {
      return invokeSensitiveAction<{
        studentId: string;
        studentName: string;
        mobileNumber: string;
        defaultPassword: string;
      }>(
        'adminResetStudentPassword',
        `/api/admin/students/${id}/reset-password`,
        'POST',
        { studentId: id }
      );
    },
  },

  devices: {
    async getAllDeviceBindings() {
      const db = requireDb();
      const snap = await getDocs(collection(db, FIRESTORE_COLLECTIONS.DEVICE_BINDINGS));
      return snap.docs
        .map((d) => sanitizeDeviceBindingDoc(d.id, d.data()))
        .sort((a, b) => b.lastActiveDate.localeCompare(a.lastActiveDate));
    },
    async activateDevice(studentId) {
      return invokeSensitiveAction<DeviceBindingView>(
        'adminManageDeviceBinding',
        '/api/admin/devices',
        'POST',
        { action: 'activate', studentId }
      );
    },
    async deactivateDevice(studentId) {
      return invokeSensitiveAction<DeviceBindingView>(
        'adminManageDeviceBinding',
        '/api/admin/devices',
        'POST',
        { action: 'deactivate', studentId }
      );
    },
    async reactivateOnNewDevice(studentId, deviceInfo) {
      return invokeSensitiveAction<DeviceBindingView>(
        'adminManageDeviceBinding',
        '/api/admin/devices',
        'POST',
        { action: 'reactivate', studentId, deviceInfo }
      );
    },
    async resetDeviceBinding(studentId) {
      await invokeSensitiveAction<{ ok: boolean }>(
        'adminManageDeviceBinding',
        '/api/admin/devices',
        'POST',
        { action: 'reset', studentId }
      );
    },
  },

  assignments: {
    async getAllAssignments() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS),
          orderBy('assignedAt', 'desc')
        )
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CourseAssignment, 'id'>),
      }));
    },
    async getAssignmentsByStudent(studentId) {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS),
          where('studentId', '==', studentId),
          where('status', '==', 'active')
        )
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CourseAssignment, 'id'>),
      }));
    },
    async getAssignmentsByCourse(courseId) {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS),
          where('courseId', '==', courseId),
          where('status', '==', 'active')
        )
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CourseAssignment, 'id'>),
      }));
    },
    async assignCourses(studentId, courseIds, assignedBy) {
      return invokeSensitiveAction<CourseAssignment[]>(
        'adminAssignCourses',
        '/api/admin/assignments',
        'POST',
        { studentId, courseIds, assignedBy }
      );
    },
    async removeAssignment(studentId, courseId) {
      await invokeSensitiveAction<{ ok: boolean }>(
        'adminRemoveAssignment',
        '/api/admin/assignments',
        'DELETE',
        { studentId, courseId }
      );
    },
  },

  enquiries: {
    async getAllEnquiries() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.CONTACT_ENQUIRIES),
          orderBy('submittedAt', 'desc')
        )
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ContactEnquiry, 'id'>),
      }));
    },
    async submitPublicEnquiry(input) {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || 'Failed to submit enquiry.');
      }
      return payload as ContactEnquiry;
    },
    async updateEnquiry(id, input) {
      const db = requireDb();
      const refDoc = doc(db, FIRESTORE_COLLECTIONS.CONTACT_ENQUIRIES, id);
      await updateDoc(refDoc, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(refDoc);
      return { id: snap.id, ...(snap.data() as Omit<ContactEnquiry, 'id'>) };
    },
    async deleteEnquiry(id) {
      const db = requireDb();
      await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.CONTACT_ENQUIRIES, id));
    },
  },

  notifications: {
    async getAllNotifications() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS),
          orderBy('createdAt', 'desc')
        )
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AppNotification, 'id'>),
      }));
    },
    async sendNotification(input) {
      return invokeSensitiveAction<AppNotification>(
        'adminSendPushNotification',
        '/api/admin/notifications',
        'POST',
        { ...input }
      );
    },
  },

  announcements: {
    async getAllAnnouncements() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.ANNOUNCEMENTS),
          orderBy('createdAt', 'desc')
        )
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Announcement, 'id'>),
      }));
    },
    async createAnnouncement(input) {
      const db = requireDb();
      const now = new Date().toISOString();
      const data: Omit<Announcement, 'id'> = {
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.ANNOUNCEMENTS), data);
      return { id: refDoc.id, ...data };
    },
    async updateAnnouncement(id, input) {
      const db = requireDb();
      const refDoc = doc(db, FIRESTORE_COLLECTIONS.ANNOUNCEMENTS, id);
      await updateDoc(refDoc, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(refDoc);
      return { id: snap.id, ...(snap.data() as Omit<Announcement, 'id'>) };
    },
    async deleteAnnouncement(id) {
      const db = requireDb();
      await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.ANNOUNCEMENTS, id));
    },
  },

  testimonials: {
    async getAllTestimonials() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.TESTIMONIALS),
          orderBy('createdAt', 'desc')
        )
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Testimonial, 'id'>),
      }));
    },
    async getPublishedTestimonials() {
      const db = requireDb();
      const snap = await getDocs(
        query(
          collection(db, FIRESTORE_COLLECTIONS.TESTIMONIALS),
          where('isPublished', '==', true)
        )
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Testimonial, 'id'>) }))
        .slice(0, 5);
    },
    async createTestimonial(input) {
      const db = requireDb();
      const existing = await this.getAllTestimonials();
      if (existing.length >= 5) {
        throw new Error('Maximum of 5 testimonials allowed. Delete one before adding another.');
      }
      const now = new Date().toISOString();
      const data: Omit<Testimonial, 'id'> = {
        ...input,
        rating: Math.min(5, Math.max(1, Number(input.rating) || 5)),
        createdAt: now,
        updatedAt: now,
      };
      const refDoc = await addDoc(collection(db, FIRESTORE_COLLECTIONS.TESTIMONIALS), data);
      return { id: refDoc.id, ...data };
    },
    async updateTestimonial(id, input) {
      const db = requireDb();
      const refDoc = doc(db, FIRESTORE_COLLECTIONS.TESTIMONIALS, id);
      await updateDoc(refDoc, { ...input, updatedAt: new Date().toISOString() });
      const snap = await getDoc(refDoc);
      return { id: snap.id, ...(snap.data() as Omit<Testimonial, 'id'>) };
    },
    async deleteTestimonial(id) {
      const db = requireDb();
      await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.TESTIMONIALS, id));
    },
  },

  settings: {
    async getSettings() {
      const db = requireDb();
      const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.APP_SETTINGS, 'main'));
      if (!snap.exists()) return structuredClone(mockAppSettings);
      return snap.data() as AppSettings;
    },
    async updateSettings(settings) {
      const db = requireDb();
      const updated: AppSettings = {
        ...settings,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.APP_SETTINGS, 'main'), updated);
      return updated;
    },
  },

  dashboard: {
    async getDashboardStats(): Promise<DashboardStats> {
      const db = requireDb();
      const [students, courses, assignments, enquiries, brandsSnap, modelsSnap, pdfsSnap] =
        await Promise.all([
          firebaseRepositories.students.getAllStudents(),
          firebaseRepositories.courses.getAllCourses(),
          firebaseRepositories.assignments.getAllAssignments(),
          firebaseRepositories.enquiries.getAllEnquiries(),
          getDocs(collection(db, FIRESTORE_COLLECTIONS.FAULT_BRANDS)),
          getDocs(collection(db, FIRESTORE_COLLECTIONS.FAULT_MODELS)),
          getDocs(collection(db, FIRESTORE_COLLECTIONS.FAULT_PDFS)),
        ]);

      const activeStudents = students.filter((s) => s.status === 'active').length;
      const publishedCourses = courses.filter((c) => c.status === 'published').length;
      const activeAssignments = assignments.filter((a) => a.status === 'active');
      const newEnquiries = enquiries.filter((e) => e.status === 'New').length;

      const monthMap = new Map<string, number>();
      students.forEach((s) => {
        const d = new Date(s.registrationDate);
        const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        monthMap.set(label, (monthMap.get(label) ?? 0) + 1);
      });

      const monthlyRegistrations = Array.from(monthMap.entries()).map(([month, count]) => ({
        month,
        students: count,
      }));

      const courseEnrollments = courses.map((c) => ({
        courseTitle: c.title.length > 26 ? `${c.title.slice(0, 24)}…` : c.title,
        students: activeAssignments.filter((a) => a.courseId === c.id).length,
      }));

      return {
        totalStudents: students.length,
        activeStudents,
        inactiveStudents: students.length - activeStudents,
        totalCourses: courses.length,
        publishedCourses,
        totalAssignments: activeAssignments.length,
        totalEnquiries: enquiries.length,
        newEnquiries,
        totalFaultBrands: brandsSnap.size,
        totalFaultModels: modelsSnap.size,
        totalFaultPdfs: pdfsSnap.size,
        recentStudents: students.slice(0, 5),
        recentEnquiries: enquiries.slice(0, 5),
        monthlyRegistrations,
        courseEnrollments,
      };
    },
  },

  storage: {
    async uploadImage(file, folder) {
      const storage = requireStorage();
      const storagePath = `${folder}/${Date.now()}-${file.name}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: file.type });
      const url = await getDownloadURL(storageRef);
      return { url, storagePath };
    },
    async uploadCoursePdf(file, courseId) {
      const storage = requireStorage();
      const storagePath = `course-notes/${courseId}/${Date.now()}-${file.name}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: 'application/pdf' });
      const url = await getDownloadURL(storageRef);
      return {
        url,
        storagePath,
        fileName: file.name,
        fileSizeBytes: file.size,
      };
    },
    async uploadFaultPdf(file, modelId) {
      const storage = requireStorage();
      const storagePath = `fault-pdfs/${modelId}/${Date.now()}-${file.name}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: 'application/pdf' });
      const url = await getDownloadURL(storageRef);
      return {
        url,
        storagePath,
        fileName: file.name,
        fileSizeBytes: file.size,
      };
    },
  },
};

function sanitizeStudentDoc(id: string, data: Record<string, unknown>): Student {
  // Never propagate password hashes or internal device IDs to client types
  return {
    id,
    fullName: String(data.fullName || ''),
    mobileNumber: String(data.mobileNumber || ''),
    email: data.email ? String(data.email) : undefined,
    status: data.status === 'inactive' ? 'inactive' : 'active',
    registrationDate: String(data.registrationDate || new Date().toISOString()),
    lastActiveDate: data.lastActiveDate ? String(data.lastActiveDate) : undefined,
    assignedCourseIds: Array.isArray(data.assignedCourseIds)
      ? (data.assignedCourseIds as string[])
      : [],
    courseProgress: (data.courseProgress as Student['courseProgress']) ?? {},
    deviceStatus:
      data.deviceStatus === 'activated' || data.deviceStatus === 'deactivated'
        ? data.deviceStatus
        : 'unbound',
    activeDeviceName: data.activeDeviceName ? String(data.activeDeviceName) : undefined,
    activeDeviceModel: data.activeDeviceModel ? String(data.activeDeviceModel) : undefined,
    activeDeviceOs: data.activeDeviceOs ? String(data.activeDeviceOs) : undefined,
    updatedAt: String(data.updatedAt || new Date().toISOString()),
  };
}

function sanitizeDeviceBindingDoc(
  id: string,
  data: Record<string, unknown>
): DeviceBindingView {
  // Strictly exclude any internal deviceId / fingerprintHash / installationId
  return {
    id,
    studentId: String(data.studentId || id),
    studentName: String(data.studentName || ''),
    studentMobile: String(data.studentMobile || ''),
    deviceName: String(data.deviceName || 'Registered Android Device'),
    deviceModel: data.deviceModel ? String(data.deviceModel) : undefined,
    deviceOs: data.deviceOs ? String(data.deviceOs) : undefined,
    status:
      data.status === 'deactivated' || data.status === 'reset_required'
        ? data.status
        : 'active',
    boundAt: String(data.boundAt || new Date().toISOString()),
    lastActiveDate: String(data.lastActiveDate || new Date().toISOString()),
    reactivationCount: Number(data.reactivationCount ?? 0),
  };
}

async function syncCourseCurriculumMetadata(
  db: ReturnType<typeof requireDb>,
  courseId: string
) {
  const [foldersSnap, lessonsSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, FIRESTORE_COLLECTIONS.COURSE_FOLDERS),
        where('courseId', '==', courseId)
      )
    ),
    getDocs(
      query(collection(db, FIRESTORE_COLLECTIONS.LESSONS), where('courseId', '==', courseId))
    ),
  ]);

  const folders = foldersSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<CourseFolder, 'id'>) }))
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

  const lessons = lessonsSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Lesson, 'id'>) }))
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

  const enabledLessons = lessons.filter((l) => l.status === 'enabled');

  const publicFolders = folders.map((f) => ({
    id: f.id,
    title: f.title,
    description: f.description,
    sequenceOrder: f.sequenceOrder,
    lessons: enabledLessons
      .filter((l) => l.folderId === f.id)
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
      .map((l) => ({
        title: l.title,
        durationMinutes: l.durationMinutes,
        sequenceOrder: l.sequenceOrder,
      })),
  }));

  const publicCurriculum = enabledLessons.map((l) => ({
    title: l.title,
    durationMinutes: l.durationMinutes,
    sequenceOrder: l.sequenceOrder,
  }));

  await updateDoc(doc(db, FIRESTORE_COLLECTIONS.COURSES, courseId), {
    folderCount: folders.length,
    lessonCount: lessons.length,
    publicFolders,
    publicCurriculum,
    updatedAt: new Date().toISOString(),
  }).catch(() => undefined);
}
