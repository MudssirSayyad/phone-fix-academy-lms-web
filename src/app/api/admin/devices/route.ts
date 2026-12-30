import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAdminRequest } from '@/lib/server/adminAuth';
import { getAdminAuth, getAdminDb } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

const deviceActionSchema = z.object({
  action: z.enum(['activate', 'deactivate', 'reactivate', 'reset']),
  studentId: z.string().min(1),
  deviceInfo: z
    .object({
      deviceName: z.string().trim().max(120).optional(),
      deviceModel: z.string().trim().max(120).optional(),
      deviceOs: z.string().trim().max(60).optional(),
    })
    .optional(),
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
    const parsed = deviceActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid device request.' },
        { status: 400 }
      );
    }

    const { action, studentId, deviceInfo } = parsed.data;
    const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(studentId);
    const studentSnap = await studentRef.get();
    if (!studentSnap.exists) {
      return NextResponse.json({ error: 'Student not found.' }, { status: 404 });
    }
    const studentData = studentSnap.data() ?? {};

    const bindingRef = db
      .collection(FIRESTORE_COLLECTIONS.DEVICE_BINDINGS)
      .doc(studentId);
    const bindingSnap = await bindingRef.get();
    const existingBinding = bindingSnap.exists ? bindingSnap.data() ?? {} : null;
    const now = new Date().toISOString();

    if (action === 'reset') {
      const nextSessionVersion = Number(studentData.sessionVersion ?? 1) + 1;
      const batch = db.batch();
      if (bindingSnap.exists) {
        batch.delete(bindingRef);
      }
      batch.update(studentRef, {
        deviceStatus: 'unbound',
        activeDeviceName: null,
        activeDeviceModel: null,
        activeDeviceOs: null,
        sessionVersion: nextSessionVersion,
        forceLogoutReason:
          'Your registered device was reset by the Admin. Please log in again on your authorized mobile device.',
        updatedAt: now,
      });
      await batch.commit();
      await getAdminAuth()?.revokeRefreshTokens(studentId).catch(() => undefined);
      return NextResponse.json({ ok: true });
    }

    if (action === 'deactivate') {
      if (!existingBinding) {
        return NextResponse.json(
          { error: 'No bound device found for this student.' },
          { status: 404 }
        );
      }
      const nextSessionVersion = Number(studentData.sessionVersion ?? 1) + 1;
      const batch = db.batch();
      batch.update(bindingRef, { status: 'deactivated', updatedAt: now });
      batch.update(studentRef, {
        deviceStatus: 'deactivated',
        sessionVersion: nextSessionVersion,
        forceLogoutReason:
          'Your device access was deactivated by the Admin. Please contact the Admin desk.',
        updatedAt: now,
      });
      await batch.commit();
      await getAdminAuth()?.revokeRefreshTokens(studentId).catch(() => undefined);

      return NextResponse.json({
        id: studentId,
        studentId,
        studentName: String(existingBinding.studentName || studentData.fullName || ''),
        studentMobile: String(existingBinding.studentMobile || studentData.mobileNumber || ''),
        deviceName: String(existingBinding.deviceName || 'Registered Android Device'),
        deviceModel: existingBinding.deviceModel
          ? String(existingBinding.deviceModel)
          : undefined,
        deviceOs: existingBinding.deviceOs ? String(existingBinding.deviceOs) : undefined,
        status: 'deactivated',
        boundAt: String(existingBinding.boundAt || now),
        lastActiveDate: String(existingBinding.lastActiveDate || now),
        reactivationCount: Number(existingBinding.reactivationCount ?? 0),
      });
    }

    // Activate or Reactivate
    const isReactivate = action === 'reactivate';
    const nextReactivations = isReactivate
      ? Number(existingBinding?.reactivationCount ?? 0) + 1
      : Number(existingBinding?.reactivationCount ?? 0);

    const nextDeviceName =
      deviceInfo?.deviceName ||
      (isReactivate
        ? 'Awaiting Next Student Login'
        : String(existingBinding?.deviceName || 'Registered Android Device'));

    const nextBindingRecord = {
      studentId,
      studentName: String(studentData.fullName || ''),
      studentMobile: String(studentData.mobileNumber || ''),
      deviceName: nextDeviceName,
      deviceModel: deviceInfo?.deviceModel || existingBinding?.deviceModel || null,
      deviceOs: deviceInfo?.deviceOs || existingBinding?.deviceOs || null,
      // When reactivating, clear previous internal device fingerprint hash so the next Flutter login binds the new device!
      deviceIdentifierHash: isReactivate
        ? null
        : existingBinding?.deviceIdentifierHash ?? null,
      awaitingRebind: isReactivate,
      status: 'active',
      boundAt: isReactivate ? now : String(existingBinding?.boundAt || now),
      lastActiveDate: now,
      reactivationCount: nextReactivations,
      updatedAt: now,
    };

    const nextSessionVersion = isReactivate
      ? Number(studentData.sessionVersion ?? 1) + 1
      : Number(studentData.sessionVersion ?? 1);

    const batch = db.batch();
    batch.set(bindingRef, nextBindingRecord, { merge: true });
    batch.update(studentRef, {
      deviceStatus: 'activated',
      activeDeviceName: nextBindingRecord.deviceName,
      activeDeviceModel: nextBindingRecord.deviceModel,
      activeDeviceOs: nextBindingRecord.deviceOs,
      sessionVersion: nextSessionVersion,
      forceLogoutReason: isReactivate
        ? 'Admin enabled login on a new device. Please sign in again on your new phone.'
        : null,
      updatedAt: now,
    });
    await batch.commit();

    if (isReactivate) {
      await getAdminAuth()?.revokeRefreshTokens(studentId).catch(() => undefined);
    }

    return NextResponse.json({
      id: studentId,
      studentId,
      studentName: nextBindingRecord.studentName,
      studentMobile: nextBindingRecord.studentMobile,
      deviceName: nextBindingRecord.deviceName,
      deviceModel: nextBindingRecord.deviceModel ?? undefined,
      deviceOs: nextBindingRecord.deviceOs ?? undefined,
      status: 'active',
      boundAt: nextBindingRecord.boundAt,
      lastActiveDate: nextBindingRecord.lastActiveDate,
      reactivationCount: nextBindingRecord.reactivationCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Device operation failed.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
