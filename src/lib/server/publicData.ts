import { mockCourses, mockFolders, mockLessons, mockTestimonials } from '@/mock';
import { mergeWebsiteContent } from '@/lib/contentDefaults';
import { getAdminDb, isFirebaseAdminConfigured } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';
import type {
  Course,
  CourseFolder,
  Lesson,
  PublicCourseSummary,
  Testimonial,
  WebsiteContent,
} from '@/types';

function shouldUseFirebaseServer(): boolean {
  return (
    process.env.NEXT_PUBLIC_DATA_SOURCE === 'firebase' &&
    isFirebaseAdminConfigured()
  );
}

function isProductionFirebaseMisconfigured(): boolean {
  return (
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PUBLIC_DATA_SOURCE === 'firebase' &&
    !isFirebaseAdminConfigured()
  );
}

function buildPublicCourseFromMock(course: Course): PublicCourseSummary {
  const courseFolders = mockFolders
    .filter((f) => f.courseId === course.id)
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

  const enabledLessons = mockLessons
    .filter((l) => l.courseId === course.id && l.status === 'enabled')
    .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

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
    learningMode: course.learningMode,
    learningOutcomes: course.learningOutcomes,
    suitableAudience: course.suitableAudience,
    lessonCount: enabledLessons.length,
    isFeatured: course.isFeatured,
    // Strictly title/duration/order only — never expose private YouTube or PDF URLs.
    folders: courseFolders.map((f) => ({
      id: f.id,
      title: f.title,
      description: f.description,
      sequenceOrder: f.sequenceOrder,
      lessons: enabledLessons
        .filter((l) => l.folderId === f.id)
        .map((l) => ({
          title: l.title,
          durationMinutes: l.durationMinutes,
          sequenceOrder: l.sequenceOrder,
        })),
    })),
    lessonTitles: enabledLessons.map((l) => ({
      title: l.title,
      durationMinutes: l.durationMinutes,
      sequenceOrder: l.sequenceOrder,
    })),
  };
}

function mapFirestoreCourseToPublic(
  id: string,
  data: Record<string, unknown>,
  folders?: CourseFolder[],
  lessons?: Lesson[]
): PublicCourseSummary {
  const publicFoldersRaw = Array.isArray(data.publicFolders)
    ? (data.publicFolders as PublicCourseSummary['folders'])
    : undefined;

  const publicCurriculumRaw = Array.isArray(data.publicCurriculum)
    ? (data.publicCurriculum as PublicCourseSummary['lessonTitles'])
    : undefined;

  const computedFolders: PublicCourseSummary['folders'] =
    publicFoldersRaw && publicFoldersRaw.length > 0
      ? publicFoldersRaw.map((f) => ({
          id: String(f.id ?? ''),
          title: String(f.title ?? ''),
          description: String(f.description ?? ''),
          sequenceOrder: Number(f.sequenceOrder ?? 1),
          lessons: Array.isArray(f.lessons)
            ? f.lessons.map((l) => ({
                title: String(l.title ?? ''),
                durationMinutes: Number(l.durationMinutes ?? 0),
                sequenceOrder: Number(l.sequenceOrder ?? 1),
              }))
            : [],
        }))
      : (folders ?? []).map((f) => ({
          id: f.id,
          title: f.title,
          description: f.description,
          sequenceOrder: f.sequenceOrder,
          lessons: (lessons ?? [])
            .filter((l) => l.folderId === f.id && l.status === 'enabled')
            .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
            .map((l) => ({
              title: l.title,
              durationMinutes: l.durationMinutes,
              sequenceOrder: l.sequenceOrder,
            })),
        }));

  const computedLessons: PublicCourseSummary['lessonTitles'] =
    publicCurriculumRaw && publicCurriculumRaw.length > 0
      ? publicCurriculumRaw.map((l) => ({
          title: String(l.title ?? ''),
          durationMinutes: Number(l.durationMinutes ?? 0),
          sequenceOrder: Number(l.sequenceOrder ?? 1),
        }))
      : (lessons ?? [])
          .filter((l) => l.status === 'enabled')
          .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
          .map((l) => ({
            title: l.title,
            durationMinutes: l.durationMinutes,
            sequenceOrder: l.sequenceOrder,
          }));

  return {
    id,
    title: String(data.title ?? 'Course'),
    slug: String(data.slug ?? id),
    category: String(data.category ?? 'Mobile Repairing'),
    priceLabel: String(data.priceLabel ?? ''),
    isDemoCourse: Boolean(data.isDemoCourse),
    instructorName: String(data.instructorName ?? 'Phone Fix Academy'),
    instructorRole: String(data.instructorRole ?? 'Trainer'),
    shortDescription: String(data.shortDescription ?? ''),
    fullDescription: String(data.fullDescription ?? ''),
    thumbnailUrl: String(data.thumbnailUrl ?? '/images/website/courses/course-hardware.jpg'),
    level:
      data.level === 'Intermediate' || data.level === 'Advanced'
        ? data.level
        : 'Beginner',
    durationLabel: String(data.durationLabel ?? ''),
    learningMode: data.learningMode ? String(data.learningMode) : undefined,
    learningOutcomes: Array.isArray(data.learningOutcomes)
      ? data.learningOutcomes.map(String)
      : undefined,
    suitableAudience: data.suitableAudience
      ? String(data.suitableAudience)
      : undefined,
    lessonCount: Number(data.lessonCount ?? computedLessons.length),
    isFeatured: Boolean(data.isFeatured),
    folders: computedFolders,
    lessonTitles: computedLessons,
  };
}

export async function getServerWebsiteContent(): Promise<WebsiteContent> {
  if (isProductionFirebaseMisconfigured()) {
    throw new Error(
      'Firebase Admin SDK credentials are missing in production environment.'
    );
  }

  if (shouldUseFirebaseServer()) {
    const db = getAdminDb();
    if (db) {
      const snap = await db
        .collection(FIRESTORE_COLLECTIONS.WEBSITE_CONTENT)
        .doc('main')
        .get();
      if (snap.exists) {
        return mergeWebsiteContent(snap.data() as Partial<WebsiteContent>);
      }
      return mergeWebsiteContent(null);
    }
  }

  return mergeWebsiteContent(null);
}

export async function getServerPublicCourses(): Promise<PublicCourseSummary[]> {
  if (isProductionFirebaseMisconfigured()) {
    throw new Error(
      'Firebase Admin SDK credentials are missing in production environment.'
    );
  }

  if (shouldUseFirebaseServer()) {
    const db = getAdminDb();
    if (db) {
      const snap = await db
        .collection(FIRESTORE_COLLECTIONS.COURSES)
        .where('status', '==', 'published')
        .where('isPublic', '==', true)
        .get();

      return snap.docs
        .map((d) =>
          mapFirestoreCourseToPublic(d.id, d.data() as Record<string, unknown>)
        )
        .sort((a, b) => {
          if (a.isDemoCourse !== b.isDemoCourse) return a.isDemoCourse ? -1 : 1;
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
          return a.title.localeCompare(b.title);
        });
    }
  }

  return mockCourses
    .filter((c) => c.status === 'published' && c.isPublic)
    .map(buildPublicCourseFromMock)
    .sort((a, b) => {
      if (a.isDemoCourse !== b.isDemoCourse) return a.isDemoCourse ? -1 : 1;
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
}

export async function getServerPublicCourseBySlug(
  slugOrId: string
): Promise<PublicCourseSummary | null> {
  const courses = await getServerPublicCourses();
  const matched = courses.find((c) => c.slug === slugOrId || c.id === slugOrId);
  if (!matched) return null;

  // If Firebase course doc didn't have synced publicFolders yet, safely project folder/lesson titles server-side only.
  if (
    shouldUseFirebaseServer() &&
    matched.folders.length === 0 &&
    matched.lessonTitles.length === 0
  ) {
    const db = getAdminDb();
    if (db) {
      const [foldersSnap, lessonsSnap] = await Promise.all([
        db
          .collection(FIRESTORE_COLLECTIONS.COURSE_FOLDERS)
          .where('courseId', '==', matched.id)
          .get(),
        db
          .collection(FIRESTORE_COLLECTIONS.LESSONS)
          .where('courseId', '==', matched.id)
          .get(),
      ]);
      const folders = foldersSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CourseFolder, 'id'>) }))
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
      const lessons = lessonsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Lesson, 'id'>) }))
        .filter((l) => l.status === 'enabled')
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

      return {
        ...matched,
        lessonCount: lessons.length,
        folders: folders.map((f) => ({
          id: f.id,
          title: f.title,
          description: f.description,
          sequenceOrder: f.sequenceOrder,
          lessons: lessons
            .filter((l) => l.folderId === f.id)
            .map((l) => ({
              title: l.title,
              durationMinutes: l.durationMinutes,
              sequenceOrder: l.sequenceOrder,
            })),
        })),
        lessonTitles: lessons.map((l) => ({
          title: l.title,
          durationMinutes: l.durationMinutes,
          sequenceOrder: l.sequenceOrder,
        })),
      };
    }
  }

  return matched;
}

export async function getServerPublishedTestimonials(): Promise<Testimonial[]> {
  if (isProductionFirebaseMisconfigured()) {
    throw new Error(
      'Firebase Admin SDK credentials are missing in production environment.'
    );
  }

  if (shouldUseFirebaseServer()) {
    const db = getAdminDb();
    if (db) {
      const snap = await db
        .collection(FIRESTORE_COLLECTIONS.TESTIMONIALS)
        .where('isPublished', '==', true)
        .get();
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Testimonial, 'id'>) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5);
    }
  }

  return mockTestimonials.filter((t) => t.isPublished).slice(0, 5);
}

export function getDemoCourseFromList(
  courses: PublicCourseSummary[]
): PublicCourseSummary | null {
  return courses.find((c) => c.isDemoCourse) ?? null;
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && (raw.startsWith('https://') || raw.startsWith('http://'))) {
    return raw.replace(/\/+$/, '');
  }
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  return 'http://localhost:3000';
}
