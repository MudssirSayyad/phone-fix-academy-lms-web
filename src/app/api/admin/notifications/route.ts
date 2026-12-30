import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAdminRequest } from '@/lib/server/adminAuth';
import { getAdminDb, getAdminMessaging } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

const notificationSchema = z.object({
  title: z.string().trim().min(2).max(140),
  message: z.string().trim().min(4).max(1000),
  type: z.enum([
    'new_course',
    'course_assigned',
    'notes_uploaded',
    'general_update',
  ]),
  targetType: z.enum(['all_students', 'selected_students', 'course_students']),
  targetStudentIds: z.array(z.string()).optional(),
  targetCourseId: z.string().optional(),
  createdBy: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await verifyAdminRequest(req);
    const db = getAdminDb();
    const messaging = getAdminMessaging();
    if (!db) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = notificationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid notification input.' },
        { status: 400 }
      );
    }

    const { title, message, type, targetType, targetStudentIds, targetCourseId } =
      parsed.data;

    let studentIds: string[] = [];
    if (targetType === 'all_students') {
      const snap = await db
        .collection(FIRESTORE_COLLECTIONS.STUDENTS)
        .where('status', '==', 'active')
        .get();
      studentIds = snap.docs.map((d) => d.id);
    } else if (targetType === 'selected_students') {
      studentIds = targetStudentIds ?? [];
    } else if (targetType === 'course_students' && targetCourseId) {
      const snap = await db
        .collection(FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS)
        .where('courseId', '==', targetCourseId)
        .where('status', '==', 'active')
        .get();
      studentIds = snap.docs.map((d) => String(d.data().studentId));
    }

    const tokens: string[] = [];
    if (studentIds.length > 0) {
      const chunks: string[][] = [];
      for (let i = 0; i < studentIds.length; i += 30) {
        chunks.push(studentIds.slice(i, i + 30));
      }
      for (const chunk of chunks) {
        const snap = await db
          .collection(FIRESTORE_COLLECTIONS.STUDENTS)
          .where('__name__', 'in', chunk)
          .get();
        snap.docs.forEach((d) => {
          const fcmToken = d.data().fcmToken;
          if (typeof fcmToken === 'string' && fcmToken.trim()) {
            tokens.push(fcmToken.trim());
          }
        });
      }
    }

    let sentCount = studentIds.length;
    let status: 'sent' | 'failed' = 'sent';

    if (messaging) {
      try {
        if (targetType === 'all_students' && tokens.length === 0) {
          await messaging.send({
            topic: 'all_students',
            notification: { title, body: message },
            data: { type },
          });
        } else if (tokens.length > 0) {
          const resp = await messaging.sendEachForMulticast({
            tokens,
            notification: { title, body: message },
            data: { type },
          });
          sentCount = resp.successCount;
        }
      } catch {
        status = 'failed';
      }
    }

    const now = new Date().toISOString();
    const record = {
      title,
      message,
      type,
      targetType,
      targetStudentIds: targetStudentIds ?? null,
      targetCourseId: targetCourseId ?? null,
      sentCount,
      status,
      createdAt: now,
      createdBy: parsed.data.createdBy || admin.email,
    };

    const refDoc = await db.collection(FIRESTORE_COLLECTIONS.NOTIFICATIONS).add(record);
    return NextResponse.json(
      {
        id: refDoc.id,
        ...record,
        targetStudentIds: targetStudentIds ?? undefined,
        targetCourseId: targetCourseId ?? undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Notification failed.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
