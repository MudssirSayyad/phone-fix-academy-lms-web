import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizeMobileNumber } from '@/lib/utils';
import { verifyAdminRequest } from '@/lib/server/adminAuth';
import { hashPassword } from '@/lib/server/passwordHash';
import { getAdminDb } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

const createStudentSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobileNumber: z.string().trim().min(8).max(20),
  email: z.string().trim().email().optional().or(z.literal('')),
  password: z.string().min(6).max(100).optional(),
  status: z.enum(['active', 'inactive']).default('active'),
});

export async function POST(req: NextRequest) {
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
    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid student data.' },
        { status: 400 }
      );
    }

    const normalizedMobile = normalizeMobileNumber(parsed.data.mobileNumber);
    const existingSnap = await db
      .collection(FIRESTORE_COLLECTIONS.STUDENTS)
      .where('normalizedMobile', '==', normalizedMobile)
      .limit(1)
      .get();

    if (!existingSnap.empty) {
      return NextResponse.json(
        { error: 'A student with this mobile number already exists.' },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc();

    const studentRecord = {
      fullName: parsed.data.fullName,
      mobileNumber: parsed.data.mobileNumber,
      normalizedMobile,
      email: parsed.data.email || null,
      status: parsed.data.status,
      registrationDate: now,
      assignedCourseIds: [],
      courseProgress: {},
      deviceStatus: 'unbound' as const,
      updatedAt: now,
    };

    const batch = db.batch();
    batch.set(studentRef, studentRecord);

    if (parsed.data.password) {
      const authRef = db
        .collection(FIRESTORE_COLLECTIONS.STUDENT_AUTH)
        .doc(studentRef.id);
      batch.set(authRef, {
        studentId: studentRef.id,
        normalizedMobile,
        passwordHash: hashPassword(parsed.data.password),
        updatedAt: now,
      });
    }

    await batch.commit();

    return NextResponse.json(
      {
        id: studentRef.id,
        fullName: studentRecord.fullName,
        mobileNumber: studentRecord.mobileNumber,
        email: studentRecord.email ?? undefined,
        status: studentRecord.status,
        registrationDate: studentRecord.registrationDate,
        assignedCourseIds: [],
        courseProgress: {},
        deviceStatus: 'unbound',
        updatedAt: now,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to create student.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
