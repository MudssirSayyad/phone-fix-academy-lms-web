import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizeMobileNumber } from '@/lib/utils';
import { verifyAdminRequest } from '@/lib/server/adminAuth';
import { getAdminAuth, getAdminDb } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

const updateStudentSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  mobileNumber: z.string().trim().min(8).max(20).optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  status: z.enum(['active', 'inactive']).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await verifyAdminRequest(req);
    const { id } = await context.params;
    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = updateStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update data.' },
        { status: 400 }
      );
    }

    const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(id);
    const snap = await studentRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: 'Student not found.' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { updatedAt: now };
    if (parsed.data.fullName !== undefined) patch.fullName = parsed.data.fullName;
    if (parsed.data.mobileNumber !== undefined) {
      patch.mobileNumber = parsed.data.mobileNumber;
      patch.normalizedMobile = normalizeMobileNumber(parsed.data.mobileNumber);
    }
    if (parsed.data.email !== undefined) patch.email = parsed.data.email || null;
    if (parsed.data.status !== undefined) {
      patch.status = parsed.data.status;
      if (parsed.data.status === 'inactive') {
        const currentVersion = Number(snap.data()?.sessionVersion ?? 1);
        patch.sessionVersion = currentVersion + 1;
        patch.forceLogoutReason =
          'Your student account has been deactivated by the Admin.';
      } else {
        patch.forceLogoutReason = null;
      }
    }

    await studentRef.update(patch);

    if (parsed.data.status === 'inactive') {
      await getAdminAuth()?.revokeRefreshTokens(id).catch(() => undefined);
    }

    // Sync denormalized display fields in deviceBindings if present
    const deviceRef = db.collection(FIRESTORE_COLLECTIONS.DEVICE_BINDINGS).doc(id);
    const deviceSnap = await deviceRef.get();
    if (deviceSnap.exists) {
      const devicePatch: Record<string, unknown> = {};
      if (parsed.data.fullName !== undefined) devicePatch.studentName = parsed.data.fullName;
      if (parsed.data.mobileNumber !== undefined)
        devicePatch.studentMobile = parsed.data.mobileNumber;
      if (Object.keys(devicePatch).length > 0) {
        await deviceRef.update(devicePatch);
      }
    }

    const updated = (await studentRef.get()).data() ?? {};
    return NextResponse.json({
      id,
      fullName: String(updated.fullName || ''),
      mobileNumber: String(updated.mobileNumber || ''),
      email: updated.email ? String(updated.email) : undefined,
      status: updated.status === 'inactive' ? 'inactive' : 'active',
      registrationDate: String(updated.registrationDate || now),
      lastActiveDate: updated.lastActiveDate ? String(updated.lastActiveDate) : undefined,
      assignedCourseIds: Array.isArray(updated.assignedCourseIds)
        ? updated.assignedCourseIds
        : [],
      courseProgress: updated.courseProgress ?? {},
      deviceStatus: updated.deviceStatus ?? 'unbound',
      activeDeviceName: updated.activeDeviceName ? String(updated.activeDeviceName) : undefined,
      activeDeviceModel: updated.activeDeviceModel ? String(updated.activeDeviceModel) : undefined,
      activeDeviceOs: updated.activeDeviceOs ? String(updated.activeDeviceOs) : undefined,
      updatedAt: String(updated.updatedAt || now),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update student.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
