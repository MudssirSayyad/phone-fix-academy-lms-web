import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { verifyAdminRequest } from '@/lib/server/adminAuth';
import { getAdminDb } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

const assignSchema = z.object({
  studentId: z.string().min(1),
  courseIds: z.array(z.string().min(1)).min(1),
  assignedBy: z.string().optional(),
});

const removeSchema = z.object({
  studentId: z.string().min(1),
  courseId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await verifyAdminRequest(req);
    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = assignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid assignment request.' },
        { status: 400 }
      );
    }

    const { studentId, courseIds } = parsed.data;
    const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(studentId);
    const studentSnap = await studentRef.get();
    if (!studentSnap.exists) {
      return NextResponse.json({ error: 'Student not found.' }, { status: 404 });
    }

    const studentData = studentSnap.data() ?? {};
    const existingCourseIds: string[] = Array.isArray(studentData.assignedCourseIds)
      ? studentData.assignedCourseIds
      : [];
    const existingProgress: Record<string, unknown> =
      (studentData.courseProgress as Record<string, unknown>) ?? {};

    const now = new Date().toISOString();
    const batch = db.batch();
    const createdOrReactivated = [];

    for (const courseId of courseIds) {
      const assignmentId = `${studentId}_${courseId}`;
      const assignRef = db
        .collection(FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS)
        .doc(assignmentId);
      const existingAssign = await assignRef.get();

      if (existingAssign.exists && existingAssign.data()?.status === 'active') {
        continue; // Prevent duplicate assignments
      }

      const lessonsSnap = await db
        .collection(FIRESTORE_COLLECTIONS.LESSONS)
        .where('courseId', '==', courseId)
        .get();

      const record = {
        studentId,
        courseId,
        assignedAt: now,
        assignedBy: parsed.data.assignedBy || admin.email,
        status: 'active' as const,
        completedLessonIds: [],
        lastUnlockedOrder: 1,
      };
      batch.set(assignRef, record);
      createdOrReactivated.push({ id: assignmentId, ...record });

      if (!existingProgress[courseId]) {
        existingProgress[courseId] = {
          courseId,
          completedLessonIds: [],
          totalLessons: lessonsSnap.size,
          percentage: 0,
          lastUnlockedOrder: 1,
          updatedAt: now,
        };
      }
    }

    const nextCourseIds = Array.from(new Set([...existingCourseIds, ...courseIds]));
    const currentBatch = String(studentData.enrolledBatch || '');
    const isPendingBatch =
      !currentBatch.trim() ||
      /new registration|pending course|no courses/i.test(currentBatch);
    batch.update(studentRef, {
      assignedCourseIds: nextCourseIds,
      courseProgress: existingProgress,
      ...(nextCourseIds.length > 0 && isPendingBatch
        ? { enrolledBatch: 'Enrolled Student' }
        : {}),
      updatedAt: now,
    });

    await batch.commit();
    return NextResponse.json(createdOrReactivated, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Assignment failed.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await verifyAdminRequest(req);
    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = removeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid request.' },
        { status: 400 }
      );
    }

    const { studentId, courseId } = parsed.data;
    const assignmentId = `${studentId}_${courseId}`;
    const assignRef = db
      .collection(FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS)
      .doc(assignmentId);
    const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(studentId);

    const studentSnap = await studentRef.get();
    const existingIds: string[] = Array.isArray(studentSnap.data()?.assignedCourseIds)
      ? (studentSnap.data()?.assignedCourseIds as string[])
      : [];
    const remainingCount = existingIds.filter((id) => id !== courseId).length;
    const existingBatch = String(studentSnap.data()?.enrolledBatch || '');

    const batch = db.batch();
    batch.delete(assignRef);
    batch.update(studentRef, {
      assignedCourseIds: FieldValue.arrayRemove(courseId),
      [`courseProgress.${courseId}`]: FieldValue.delete(),
      ...(remainingCount === 0 && existingBatch === 'Enrolled Student'
        ? { enrolledBatch: 'New Registration (Pending Course Enrollment)' }
        : {}),
      updatedAt: new Date().toISOString(),
    });
    await batch.commit();

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Remove assignment failed.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
