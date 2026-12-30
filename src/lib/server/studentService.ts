import { createHash, randomBytes } from 'crypto';
import type { NextRequest } from 'next/server';
import { hashPassword, verifyPassword } from '@/lib/server/passwordHash';
import { normalizeMobileNumber } from '@/lib/utils';
import { getAdminAuth, getAdminDb } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

const TEMP_PASSWORD_CHARS =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#%&*';
const TEMP_PASSWORD_TTL_HOURS = 24;

function generateSecureTempPassword(length = 12): string {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += TEMP_PASSWORD_CHARS[bytes[i] % TEMP_PASSWORD_CHARS.length];
  }
  // Guarantee complexity (upper, lower, digit, symbol) without predictable patterns
  const pick = (pool: string, byte: number) => pool[byte % pool.length];
  const extra = randomBytes(4);
  return `${pick('ABCDEFGHJKLMNPQRSTUVWXYZ', extra[0])}${pick('abcdefghjkmnpqrstuvwxyz', extra[1])}${pick('23456789', extra[2])}${pick('@#%&*', extra[3])}${out.slice(4)}`;
}

export class StudentApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public reason?: string,
    public deviceLabel?: string
  ) {
    super(message);
    this.name = 'StudentApiError';
  }
}

function hashDeviceIdentifier(rawIdentifier: string): string {
  return createHash('sha256').update(rawIdentifier.trim()).digest('hex');
}

function requireAdminServices() {
  const db = getAdminDb();
  const auth = getAdminAuth();
  if (!db || !auth) {
    throw new StudentApiError(
      503,
      'Firebase Admin SDK is not configured in .env.local.'
    );
  }
  return { db, auth };
}

export async function verifyStudentToken(req: NextRequest): Promise<string> {
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) {
    throw new StudentApiError(401, 'Missing student authorization token.');
  }
  const { auth } = requireAdminServices();
  try {
    const decoded = await auth.verifyIdToken(header.slice(7).trim());
    return decoded.uid;
  } catch {
    throw new StudentApiError(401, 'Invalid or expired student session.');
  }
}

export async function loginStudentWithMobilePassword(input: {
  mobileNumber: string;
  password: string;
  deviceIdentifier: string;
  deviceName?: string;
  deviceModel?: string;
  deviceOs?: string;
  fcmToken?: string;
}) {
  const { db, auth } = requireAdminServices();

  const settingsSnap = await db.collection(FIRESTORE_COLLECTIONS.APP_SETTINGS).doc('main').get();
  const appSettings = settingsSnap.exists ? (settingsSnap.data() ?? {}) : {};
  if (appSettings.maintenanceMode === true) {
    throw new StudentApiError(
      503,
      'Phone Fix Academy is temporarily under maintenance. Please check back shortly.',
      'maintenanceMode'
    );
  }
  const enforceSingleDevice = appSettings.enforceSingleDeviceBinding !== false;

  const normalizedMobile = normalizeMobileNumber(input.mobileNumber);

  const authSnap = await db
    .collection(FIRESTORE_COLLECTIONS.STUDENT_AUTH)
    .where('normalizedMobile', '==', normalizedMobile)
    .limit(1)
    .get();

  if (authSnap.empty) {
    throw new StudentApiError(401, 'Invalid mobile number or password.', 'invalidCredentials');
  }

  const authDoc = authSnap.docs[0];
  const authData = authDoc.data();
  if (!verifyPassword(input.password, String(authData.passwordHash || ''))) {
    throw new StudentApiError(401, 'Invalid mobile number or password.', 'invalidCredentials');
  }

  if (authData.mustChangePassword && authData.tempPasswordExpiresAt) {
    const expiresMs = Date.parse(String(authData.tempPasswordExpiresAt));
    if (!Number.isNaN(expiresMs) && Date.now() > expiresMs) {
      throw new StudentApiError(
        403,
        'Your temporary password has expired. Please contact the Admin to generate a new temporary password.',
        'invalidCredentials'
      );
    }
  }

  const studentId = authDoc.id;
  const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(studentId);
  const studentSnap = await studentRef.get();
  if (!studentSnap.exists) {
    throw new StudentApiError(404, 'Student profile not found.', 'invalidCredentials');
  }

  const studentData = studentSnap.data() ?? {};
  if (studentData.status !== 'active') {
    throw new StudentApiError(
      403,
      'Your student account is inactive. Please contact the academy administrator.',
      'accountSuspended'
    );
  }

  const incomingDeviceHash = hashDeviceIdentifier(input.deviceIdentifier);
  const bindingRef = db.collection(FIRESTORE_COLLECTIONS.DEVICE_BINDINGS).doc(studentId);
  const bindingSnap = await bindingRef.get();
  const now = new Date().toISOString();

  if (
    !enforceSingleDevice ||
    !bindingSnap.exists ||
    bindingSnap.data()?.awaitingRebind === true
  ) {
    const existing = bindingSnap.exists ? (bindingSnap.data() ?? {}) : {};
    await bindingRef.set(
      {
        studentId,
        studentName: String(studentData.fullName || ''),
        studentMobile: String(studentData.mobileNumber || ''),
        deviceName: (input.deviceName || 'Android Device').trim(),
        deviceModel: input.deviceModel || null,
        deviceOs: input.deviceOs || 'Android',
        deviceIdentifierHash: incomingDeviceHash,
        awaitingRebind: false,
        status: 'active',
        boundAt: now,
        lastActiveDate: now,
        reactivationCount: Number(existing.reactivationCount ?? 0),
        updatedAt: now,
      },
      { merge: true }
    );
    await studentRef.update({
      deviceStatus: 'activated',
      activeDeviceName: (input.deviceName || 'Android Device').trim(),
      activeDeviceModel: input.deviceModel || null,
      activeDeviceOs: input.deviceOs || 'Android',
      forceLogoutReason: null,
      lastActiveDate: now,
      ...(input.fcmToken ? { fcmToken: input.fcmToken } : {}),
      updatedAt: now,
    });
  } else {
    const binding = bindingSnap.data() ?? {};
    const storedHash = String(binding.deviceIdentifierHash || '');
    const isSameDevice = storedHash.length > 0 && storedHash === incomingDeviceHash;

    if (isSameDevice) {
      // Allow re-login on the same previously bound device without Admin reactivation.
      await bindingRef.update({
        status: 'active',
        deviceName: (input.deviceName || binding.deviceName || 'Android Device').trim(),
        deviceModel: input.deviceModel || binding.deviceModel || null,
        deviceOs: input.deviceOs || binding.deviceOs || 'Android',
        awaitingRebind: false,
        lastActiveDate: now,
        updatedAt: now,
      });
      await studentRef.update({
        deviceStatus: 'activated',
        activeDeviceName: (input.deviceName || binding.deviceName || 'Android Device').trim(),
        activeDeviceModel: input.deviceModel || binding.deviceModel || null,
        activeDeviceOs: input.deviceOs || binding.deviceOs || 'Android',
        forceLogoutReason: null,
        lastActiveDate: now,
        ...(input.fcmToken ? { fcmToken: input.fcmToken } : {}),
        updatedAt: now,
      });
    } else {
      const activeMobileName = String(
        binding.deviceName || 'Another Android Device'
      ).trim();
      throw new StudentApiError(
        403,
        `This account is already activated on ${activeMobileName}. Please contact the admin to reactivate your account.`,
        'alreadyActiveOnOtherDevice',
        activeMobileName
      );
    }
  }

  const customToken = await auth.createCustomToken(studentId, { role: 'student' });
  return {
    customToken,
    studentId,
    fullName: String(studentData.fullName || ''),
    mustChangePassword: Boolean(authData.mustChangePassword),
  };
}

export async function registerStudentWithMobilePassword(input: {
  fullName: string;
  mobileNumber: string;
  password: string;
  deviceIdentifier?: string;
  deviceName?: string;
  deviceModel?: string;
  deviceOs?: string;
  fcmToken?: string;
}) {
  const { db } = requireAdminServices();

  const settingsSnap = await db.collection(FIRESTORE_COLLECTIONS.APP_SETTINGS).doc('main').get();
  if (settingsSnap.exists && settingsSnap.data()?.maintenanceMode === true) {
    throw new StudentApiError(
      503,
      'Phone Fix Academy is temporarily under maintenance. Please check back shortly.',
      'maintenanceMode'
    );
  }
  if (settingsSnap.exists && settingsSnap.data()?.allowNewStudentRegistrations === false) {
    throw new StudentApiError(
      403,
      'New self-registrations are currently paused. Please contact the academy administrator.',
      'accountSuspended'
    );
  }

  const normalizedMobile = normalizeMobileNumber(input.mobileNumber);
  const existingSnap = await db
    .collection(FIRESTORE_COLLECTIONS.STUDENTS)
    .where('normalizedMobile', '==', normalizedMobile)
    .limit(1)
    .get();

  if (!existingSnap.empty) {
    throw new StudentApiError(
      409,
      'A student account with this mobile number already exists. Please login.',
      'mobileAlreadyRegistered'
    );
  }

  const now = new Date().toISOString();
  const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc();
  const studentId = studentRef.id;

  // Device binding stays unbound during registration so the student's 1st login binds their phone.
  const studentRecord = {
    fullName: input.fullName.trim(),
    mobileNumber: input.mobileNumber.trim(),
    normalizedMobile,
    email: null,
    status: 'active',
    enrolledBatch: 'New Registration (Pending Course Enrollment)',
    registrationDate: now,
    lastActiveDate: now,
    assignedCourseIds: [],
    courseProgress: {},
    readNotificationIds: [],
    deviceStatus: 'unbound',
    activeDeviceName: null,
    activeDeviceModel: null,
    activeDeviceOs: null,
    sessionVersion: 1,
    ...(input.fcmToken ? { fcmToken: input.fcmToken } : {}),
    updatedAt: now,
  };

  const batch = db.batch();
  batch.set(studentRef, studentRecord);
  batch.set(db.collection(FIRESTORE_COLLECTIONS.STUDENT_AUTH).doc(studentId), {
    studentId,
    normalizedMobile,
    passwordHash: hashPassword(input.password),
    updatedAt: now,
  });
  await batch.commit();

  return {
    ok: true,
    studentId,
    fullName: input.fullName.trim(),
  };
}

export async function logoutStudentDevice(uid: string) {
  const { db } = requireAdminServices();
  const now = new Date().toISOString();
  const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(uid);
  const bindingRef = db.collection(FIRESTORE_COLLECTIONS.DEVICE_BINDINGS).doc(uid);
  const [studentSnap, bindingSnap] = await Promise.all([studentRef.get(), bindingRef.get()]);

  const batch = db.batch();
  if (bindingSnap.exists) {
    batch.update(bindingRef, { status: 'deactivated', updatedAt: now });
  }
  if (studentSnap.exists) {
    const prevName = studentSnap.data()?.activeDeviceName;
    batch.update(studentRef, {
      deviceStatus: 'deactivated',
      activeDeviceName: prevName ? `Logged out (${prevName})` : 'Logged out',
      updatedAt: now,
    });
  }
  await batch.commit();
  return { ok: true };
}

export async function completeLessonForStudent(input: {
  uid: string;
  courseId: string;
  lessonId: string;
}) {
  const { db } = requireAdminServices();
  const { uid, courseId, lessonId } = input;

  const [studentSnap, deviceSnap, assignSnap, settingsSnap] = await Promise.all([
    db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(uid).get(),
    db.collection(FIRESTORE_COLLECTIONS.DEVICE_BINDINGS).doc(uid).get(),
    db.collection(FIRESTORE_COLLECTIONS.COURSE_ASSIGNMENTS).doc(`${uid}_${courseId}`).get(),
    db.collection(FIRESTORE_COLLECTIONS.APP_SETTINGS).doc('main').get(),
  ]);
  const sequentialUnlocking =
    !settingsSnap.exists || settingsSnap.data()?.sequentialLessonUnlocking !== false;

  if (!studentSnap.exists || studentSnap.data()?.status !== 'active') {
    throw new StudentApiError(403, 'Student account is inactive.');
  }
  if (!deviceSnap.exists || deviceSnap.data()?.status !== 'active') {
    throw new StudentApiError(403, 'Device is not activated.');
  }
  if (!assignSnap.exists || assignSnap.data()?.status !== 'active') {
    throw new StudentApiError(403, 'Course is not assigned to student.');
  }

  const lessonsSnap = await db
    .collection(FIRESTORE_COLLECTIONS.LESSONS)
    .where('courseId', '==', courseId)
    .get();

  const enabledLessons = lessonsSnap.docs
    .map((d) => ({
      id: d.id,
      ...(d.data() as { folderId?: string; sequenceOrder: number; status: string }),
    }))
    .filter((l) => l.status === 'enabled');

  const targetLesson = enabledLessons.find((l) => l.id === lessonId);
  if (!targetLesson) {
    throw new StudentApiError(404, 'Lesson not found in this course.');
  }

  const folderId = targetLesson.folderId || '_default';
  const assignment = assignSnap.data() ?? {};
  const completedIds: string[] = Array.isArray(assignment.completedLessonIds)
    ? assignment.completedLessonIds
    : [];
  const existingFolderOrders: Record<string, number> =
    (assignment.folderUnlockedOrders as Record<string, number>) ?? {};
  const currentFolderUnlocked = Number(existingFolderOrders[folderId] ?? 1);

  if (sequentialUnlocking && targetLesson.sequenceOrder > currentFolderUnlocked) {
    throw new StudentApiError(
      400,
      'Previous lesson in this folder must be completed before unlocking this lesson.'
    );
  }

  const updatedCompleted = Array.from(new Set([...completedIds, lessonId]));
  const nextFolderUnlocked = Math.max(
    currentFolderUnlocked,
    targetLesson.sequenceOrder + 1
  );
  const nextFolderOrders = {
    ...existingFolderOrders,
    [folderId]: nextFolderUnlocked,
  };
  const totalLessons = enabledLessons.length;
  const percentage =
    totalLessons > 0 ? Math.round((updatedCompleted.length / totalLessons) * 100) : 0;
  const now = new Date().toISOString();

  const batch = db.batch();
  batch.update(assignSnap.ref, {
    completedLessonIds: updatedCompleted,
    folderUnlockedOrders: nextFolderOrders,
    lastUnlockedOrder: nextFolderUnlocked,
    updatedAt: now,
  });
  batch.update(studentSnap.ref, {
    [`courseProgress.${courseId}`]: {
      courseId,
      completedLessonIds: updatedCompleted,
      folderUnlockedOrders: nextFolderOrders,
      totalLessons,
      percentage,
      lastUnlockedOrder: nextFolderUnlocked,
      updatedAt: now,
    },
    lastActiveDate: now,
    updatedAt: now,
  });
  await batch.commit();

  return {
    completedLessonIds: updatedCompleted,
    folderUnlockedOrders: nextFolderOrders,
    lastUnlockedOrder: nextFolderUnlocked,
    percentage,
  };
}

export async function changeStudentPassword(input: {
  uid: string;
  newPassword: string;
}) {
  const { db } = requireAdminServices();
  const { uid, newPassword } = input;

  if (newPassword.length < 6) {
    throw new StudentApiError(400, 'New password must be at least 6 characters.');
  }

  const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(uid);
  const authRef = db.collection(FIRESTORE_COLLECTIONS.STUDENT_AUTH).doc(uid);
  const [studentSnap, authSnap] = await Promise.all([studentRef.get(), authRef.get()]);

  if (!studentSnap.exists || !authSnap.exists) {
    throw new StudentApiError(404, 'Student account not found.');
  }

  const now = new Date().toISOString();
  const batch = db.batch();
  batch.update(authRef, {
    passwordHash: hashPassword(newPassword),
    mustChangePassword: false,
    tempPasswordExpiresAt: null,
    updatedAt: now,
  });
  batch.update(studentRef, {
    mustChangePassword: false,
    forceLogoutReason: null,
    passwordChangedAt: now,
    updatedAt: now,
  });
  await batch.commit();

  return { ok: true };
}

export async function resetStudentPasswordByAdmin(studentId: string) {
  const { db, auth } = requireAdminServices();
  const studentRef = db.collection(FIRESTORE_COLLECTIONS.STUDENTS).doc(studentId);
  const studentSnap = await studentRef.get();
  if (!studentSnap.exists) {
    throw new StudentApiError(404, 'Student not found.');
  }

  const studentData = studentSnap.data() ?? {};
  const studentName = String(studentData.fullName || 'Student');
  const mobileNumber = String(studentData.mobileNumber || '');
  const normalizedMobile = normalizeMobileNumber(mobileNumber);
  const temporaryPassword = generateSecureTempPassword(12);
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const tempPasswordExpiresAt = new Date(
    nowDate.getTime() + TEMP_PASSWORD_TTL_HOURS * 60 * 60 * 1000
  ).toISOString();
  const nextSessionVersion = Number(studentData.sessionVersion ?? 1) + 1;

  const batch = db.batch();
  batch.set(
    db.collection(FIRESTORE_COLLECTIONS.STUDENT_AUTH).doc(studentId),
    {
      studentId,
      normalizedMobile,
      passwordHash: hashPassword(temporaryPassword),
      mustChangePassword: true,
      tempPasswordExpiresAt,
      updatedAt: now,
    },
    { merge: true }
  );
  batch.update(studentRef, {
    sessionVersion: nextSessionVersion,
    passwordResetAt: now,
    mustChangePassword: true,
    forceLogoutReason:
      'Your password was reset by the Admin. Please log in again with your temporary password.',
    updatedAt: now,
  });
  await batch.commit();

  // Revoke any active Firebase Auth refresh tokens immediately
  await auth.revokeRefreshTokens(studentId).catch(() => undefined);

  return {
    studentId,
    studentName,
    mobileNumber,
    defaultPassword: temporaryPassword,
    expiresAt: tempPasswordExpiresAt,
    mustChangePassword: true,
    sessionVersion: nextSessionVersion,
  };
}
