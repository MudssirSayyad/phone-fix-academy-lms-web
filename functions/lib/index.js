"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminResetStudentPassword = exports.adminSendPushNotification = exports.adminRemoveAssignment = exports.adminAssignCourses = exports.adminUpdateStudentStatus = exports.adminUpdateStudent = exports.adminCreateStudent = exports.adminManageDeviceBinding = exports.completeLessonAndUnlockNext = exports.studentLogout = exports.studentRegisterWithMobilePassword = exports.studentLoginWithMobilePassword = void 0;
const crypto_1 = require("crypto");
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const messaging_1 = require("firebase-admin/messaging");
const https_1 = require("firebase-functions/v2/https");
(0, app_1.initializeApp)();
const db = (0, firestore_1.getFirestore)();
const auth = (0, auth_1.getAuth)();
const messaging = (0, messaging_1.getMessaging)();
function normalizeMobile(mobile) {
    return mobile.replace(/[^\d+]/g, '').trim();
}
function hashPassword(password) {
    const salt = (0, crypto_1.randomBytes)(16).toString('hex');
    const derived = (0, crypto_1.scryptSync)(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
    const [salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex)
        return false;
    const derived = (0, crypto_1.scryptSync)(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length)
        return false;
    return (0, crypto_1.timingSafeEqual)(derived, expected);
}
function hashDeviceIdentifier(rawIdentifier) {
    return (0, crypto_1.createHash)('sha256').update(rawIdentifier.trim()).digest('hex');
}
const TEMP_PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#%&*';
const TEMP_PASSWORD_TTL_HOURS = 24;
function generateSecureTempPassword(length = 12) {
    const bytes = (0, crypto_1.randomBytes)(length);
    let out = '';
    for (let i = 0; i < length; i++) {
        out += TEMP_PASSWORD_CHARS[bytes[i] % TEMP_PASSWORD_CHARS.length];
    }
    const pick = (pool, byte) => pool[byte % pool.length];
    const extra = (0, crypto_1.randomBytes)(4);
    return `${pick('ABCDEFGHJKLMNPQRSTUVWXYZ', extra[0])}${pick('abcdefghjkmnpqrstuvwxyz', extra[1])}${pick('23456789', extra[2])}${pick('@#%&*', extra[3])}${out.slice(4)}`;
}
async function assertAdmin(uid) {
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    const snap = await db.collection('admins').doc(uid).get();
    if (!snap.exists) {
        throw new https_1.HttpsError('permission-denied', 'Admin privileges required.');
    }
    const data = snap.data() ?? {};
    return { uid, email: String(data.email || '') };
}
/**
 * Flutter Student App Login: Mobile Number + Password + Single-Device Binding.
 * Returns a Firebase Custom Token for `FirebaseAuth.instance.signInWithCustomToken(token)`.
 */
exports.studentLoginWithMobilePassword = (0, https_1.onCall)(async (request) => {
    const { mobileNumber, password, deviceIdentifier, deviceName, deviceModel, deviceOs, fcmToken } = (request.data ?? {});
    if (!mobileNumber || !password || !deviceIdentifier) {
        throw new https_1.HttpsError('invalid-argument', 'Mobile number, password, and device identifier are required.');
    }
    const normalizedMobile = normalizeMobile(mobileNumber);
    const authSnap = await db
        .collection('studentAuth')
        .where('normalizedMobile', '==', normalizedMobile)
        .limit(1)
        .get();
    if (authSnap.empty) {
        throw new https_1.HttpsError('unauthenticated', 'Invalid mobile number or password.');
    }
    const authDoc = authSnap.docs[0];
    const authData = authDoc.data();
    if (!verifyPassword(password, String(authData.passwordHash || ''))) {
        throw new https_1.HttpsError('unauthenticated', 'Invalid mobile number or password.');
    }
    const studentId = authDoc.id;
    const studentRef = db.collection('students').doc(studentId);
    const studentSnap = await studentRef.get();
    if (!studentSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Student profile not found.');
    }
    const studentData = studentSnap.data() ?? {};
    if (studentData.status !== 'active') {
        throw new https_1.HttpsError('permission-denied', 'Your student account is inactive. Please contact the academy administrator.');
    }
    const incomingDeviceHash = hashDeviceIdentifier(deviceIdentifier);
    const bindingRef = db.collection('deviceBindings').doc(studentId);
    const bindingSnap = await bindingRef.get();
    const now = new Date().toISOString();
    if (!bindingSnap.exists || bindingSnap.data()?.awaitingRebind === true) {
        // First-time login or admin-approved reactivation on new device
        const existing = bindingSnap.exists ? bindingSnap.data() ?? {} : {};
        await bindingRef.set({
            studentId,
            studentName: String(studentData.fullName || ''),
            studentMobile: String(studentData.mobileNumber || ''),
            deviceName: (deviceName || 'Android Device').trim(),
            deviceModel: deviceModel || null,
            deviceOs: deviceOs || 'Android',
            deviceIdentifierHash: incomingDeviceHash,
            awaitingRebind: false,
            status: 'active',
            boundAt: now,
            lastActiveDate: now,
            reactivationCount: Number(existing.reactivationCount ?? 0),
            updatedAt: now,
        }, { merge: true });
        await studentRef.update({
            deviceStatus: 'activated',
            activeDeviceName: (deviceName || 'Android Device').trim(),
            activeDeviceModel: deviceModel || null,
            activeDeviceOs: deviceOs || 'Android',
            lastActiveDate: now,
            ...(fcmToken ? { fcmToken } : {}),
            updatedAt: now,
        });
    }
    else {
        const binding = bindingSnap.data() ?? {};
        if (binding.status !== 'active') {
            throw new https_1.HttpsError('permission-denied', 'Your account requires Admin reactivation after logging out or switching devices. Contact the Admin to unlock your access.', {
                reason: 'reactivationRequired',
                deviceLabel: String(binding.deviceName || ''),
            });
        }
        if (binding.deviceIdentifierHash !== incomingDeviceHash) {
            const activeMobileName = String(binding.deviceName || 'Another Android Device').trim();
            throw new https_1.HttpsError('permission-denied', `This account is already activated on ${activeMobileName}. Please contact the admin to reactivate your account.`, {
                reason: 'alreadyActiveOnOtherDevice',
                deviceLabel: activeMobileName,
            });
        }
        await bindingRef.update({ lastActiveDate: now, updatedAt: now });
        await studentRef.update({
            lastActiveDate: now,
            ...(fcmToken ? { fcmToken } : {}),
            updatedAt: now,
        });
    }
    const customToken = await auth.createCustomToken(studentId, { role: 'student' });
    return {
        customToken,
        studentId,
        fullName: String(studentData.fullName || ''),
    };
});
/**
 * Flutter Student App Self-Registration: Full Name + Mobile Number + Password.
 * Account stays unbound until the student's 1st login binds their phone.
 */
exports.studentRegisterWithMobilePassword = (0, https_1.onCall)(async (request) => {
    const { fullName, mobileNumber, password, fcmToken, } = (request.data ?? {});
    if (!fullName || !mobileNumber || !password) {
        throw new https_1.HttpsError('invalid-argument', 'Full name, mobile number, and password are required.');
    }
    const settingsSnap = await db.collection('appSettings').doc('main').get();
    if (settingsSnap.exists && settingsSnap.data()?.allowNewStudentRegistrations === false) {
        throw new https_1.HttpsError('failed-precondition', 'New self-registrations are currently paused. Please contact the academy administrator.');
    }
    const normalizedMobile = normalizeMobile(mobileNumber);
    const existingSnap = await db
        .collection('students')
        .where('normalizedMobile', '==', normalizedMobile)
        .limit(1)
        .get();
    if (!existingSnap.empty) {
        throw new https_1.HttpsError('already-exists', 'A student account with this mobile number already exists. Please login.');
    }
    const now = new Date().toISOString();
    const studentRef = db.collection('students').doc();
    const studentId = studentRef.id;
    const studentRecord = {
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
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
        ...(fcmToken ? { fcmToken } : {}),
        updatedAt: now,
    };
    const batch = db.batch();
    batch.set(studentRef, studentRecord);
    batch.set(db.collection('studentAuth').doc(studentId), {
        studentId,
        normalizedMobile,
        passwordHash: hashPassword(password),
        updatedAt: now,
    });
    await batch.commit();
    return {
        ok: true,
        studentId,
        fullName: fullName.trim(),
    };
});
/**
 * Flutter Student App Logout: marks the device binding deactivated so Admin reactivation is required.
 */
exports.studentLogout = (0, https_1.onCall)(async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        return { ok: true };
    }
    const now = new Date().toISOString();
    const studentRef = db.collection('students').doc(uid);
    const bindingRef = db.collection('deviceBindings').doc(uid);
    const [studentSnap, bindingSnap] = await Promise.all([studentRef.get(), bindingRef.get()]);
    const batch = db.batch();
    if (bindingSnap.exists) {
        batch.update(bindingRef, {
            status: 'deactivated',
            updatedAt: now,
        });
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
});
/**
 * Enforces independent per-folder sequential lesson completion & unlocking.
 * Video #1 of each folder starts unlocked; Video N+1 in a folder unlocks when Video N completes.
 */
exports.completeLessonAndUnlockNext = (0, https_1.onCall)(async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'Student login required.');
    }
    const { courseId, lessonId } = (request.data ?? {});
    if (!courseId || !lessonId) {
        throw new https_1.HttpsError('invalid-argument', 'courseId and lessonId are required.');
    }
    const [studentSnap, deviceSnap, assignSnap] = await Promise.all([
        db.collection('students').doc(uid).get(),
        db.collection('deviceBindings').doc(uid).get(),
        db.collection('courseAssignments').doc(`${uid}_${courseId}`).get(),
    ]);
    if (!studentSnap.exists || studentSnap.data()?.status !== 'active') {
        throw new https_1.HttpsError('permission-denied', 'Student account is inactive.');
    }
    if (!deviceSnap.exists || deviceSnap.data()?.status !== 'active') {
        throw new https_1.HttpsError('permission-denied', 'Device is not activated.');
    }
    if (!assignSnap.exists || assignSnap.data()?.status !== 'active') {
        throw new https_1.HttpsError('permission-denied', 'Course is not assigned to student.');
    }
    const lessonsSnap = await db
        .collection('lessons')
        .where('courseId', '==', courseId)
        .get();
    const enabledLessons = lessonsSnap.docs
        .map((d) => ({
        id: d.id,
        ...d.data(),
    }))
        .filter((l) => l.status === 'enabled');
    const targetLesson = enabledLessons.find((l) => l.id === lessonId);
    if (!targetLesson) {
        throw new https_1.HttpsError('not-found', 'Lesson not found in this course.');
    }
    const folderId = targetLesson.folderId || '_default';
    const assignment = assignSnap.data() ?? {};
    const completedIds = Array.isArray(assignment.completedLessonIds)
        ? assignment.completedLessonIds
        : [];
    const existingFolderOrders = assignment.folderUnlockedOrders ?? {};
    const currentFolderUnlocked = Number(existingFolderOrders[folderId] ?? 1);
    if (targetLesson.sequenceOrder > currentFolderUnlocked) {
        throw new https_1.HttpsError('failed-precondition', 'Previous lesson in this folder must be completed before unlocking this lesson.');
    }
    const updatedCompleted = Array.from(new Set([...completedIds, lessonId]));
    const nextFolderUnlocked = Math.max(currentFolderUnlocked, targetLesson.sequenceOrder + 1);
    const nextFolderOrders = {
        ...existingFolderOrders,
        [folderId]: nextFolderUnlocked,
    };
    const totalLessons = enabledLessons.length;
    const percentage = totalLessons > 0 ? Math.round((updatedCompleted.length / totalLessons) * 100) : 0;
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
});
/**
 * Admin Callable: Activate, Deactivate, Reactivate, or Reset a student's device binding.
 */
exports.adminManageDeviceBinding = (0, https_1.onCall)(async (request) => {
    await assertAdmin(request.auth?.uid);
    const { action, studentId, deviceInfo } = (request.data ?? {});
    if (!studentId || !action) {
        throw new https_1.HttpsError('invalid-argument', 'action and studentId are required.');
    }
    const studentRef = db.collection('students').doc(studentId);
    const studentSnap = await studentRef.get();
    if (!studentSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Student not found.');
    }
    const studentData = studentSnap.data() ?? {};
    const bindingRef = db.collection('deviceBindings').doc(studentId);
    const bindingSnap = await bindingRef.get();
    const existing = bindingSnap.exists ? bindingSnap.data() ?? {} : null;
    const now = new Date().toISOString();
    if (action === 'reset') {
        const batch = db.batch();
        if (bindingSnap.exists)
            batch.delete(bindingRef);
        batch.update(studentRef, {
            deviceStatus: 'unbound',
            activeDeviceName: null,
            activeDeviceModel: null,
            activeDeviceOs: null,
            updatedAt: now,
        });
        await batch.commit();
        return { ok: true };
    }
    if (action === 'deactivate') {
        if (!existing)
            throw new https_1.HttpsError('not-found', 'No device binding found.');
        const batch = db.batch();
        batch.update(bindingRef, { status: 'deactivated', updatedAt: now });
        batch.update(studentRef, { deviceStatus: 'deactivated', updatedAt: now });
        await batch.commit();
        return {
            id: studentId,
            studentId,
            studentName: String(existing.studentName || studentData.fullName || ''),
            studentMobile: String(existing.studentMobile || studentData.mobileNumber || ''),
            deviceName: String(existing.deviceName || 'Registered Android Device'),
            deviceModel: existing.deviceModel ?? undefined,
            deviceOs: existing.deviceOs ?? undefined,
            status: 'deactivated',
            boundAt: String(existing.boundAt || now),
            lastActiveDate: String(existing.lastActiveDate || now),
            reactivationCount: Number(existing.reactivationCount ?? 0),
        };
    }
    const isReactivate = action === 'reactivate';
    const nextReactivations = isReactivate
        ? Number(existing?.reactivationCount ?? 0) + 1
        : Number(existing?.reactivationCount ?? 0);
    const nextRecord = {
        studentId,
        studentName: String(studentData.fullName || ''),
        studentMobile: String(studentData.mobileNumber || ''),
        deviceName: deviceInfo?.deviceName ||
            (isReactivate
                ? 'Awaiting Next Student Login'
                : String(existing?.deviceName || 'Registered Android Device')),
        deviceModel: deviceInfo?.deviceModel || existing?.deviceModel || null,
        deviceOs: deviceInfo?.deviceOs || existing?.deviceOs || null,
        deviceIdentifierHash: isReactivate ? null : existing?.deviceIdentifierHash ?? null,
        awaitingRebind: isReactivate,
        status: 'active',
        boundAt: isReactivate ? now : String(existing?.boundAt || now),
        lastActiveDate: now,
        reactivationCount: nextReactivations,
        updatedAt: now,
    };
    const batch = db.batch();
    batch.set(bindingRef, nextRecord, { merge: true });
    batch.update(studentRef, {
        deviceStatus: 'activated',
        activeDeviceName: nextRecord.deviceName,
        activeDeviceModel: nextRecord.deviceModel,
        activeDeviceOs: nextRecord.deviceOs,
        updatedAt: now,
    });
    await batch.commit();
    return {
        id: studentId,
        studentId,
        studentName: nextRecord.studentName,
        studentMobile: nextRecord.studentMobile,
        deviceName: nextRecord.deviceName,
        deviceModel: nextRecord.deviceModel ?? undefined,
        deviceOs: nextRecord.deviceOs ?? undefined,
        status: 'active',
        boundAt: nextRecord.boundAt,
        lastActiveDate: nextRecord.lastActiveDate,
        reactivationCount: nextRecord.reactivationCount,
    };
});
/**
 * Admin Callable: Create student + hashed password in private studentAuth collection.
 */
exports.adminCreateStudent = (0, https_1.onCall)(async (request) => {
    await assertAdmin(request.auth?.uid);
    const { fullName, mobileNumber, email, password, status } = (request.data ?? {});
    if (!fullName || !mobileNumber) {
        throw new https_1.HttpsError('invalid-argument', 'fullName and mobileNumber are required.');
    }
    const normalizedMobile = normalizeMobile(mobileNumber);
    const dup = await db
        .collection('students')
        .where('normalizedMobile', '==', normalizedMobile)
        .limit(1)
        .get();
    if (!dup.empty) {
        throw new https_1.HttpsError('already-exists', 'A student with this mobile number already exists.');
    }
    const now = new Date().toISOString();
    const studentRef = db.collection('students').doc();
    const record = {
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        normalizedMobile,
        email: email?.trim() || null,
        status: status === 'inactive' ? 'inactive' : 'active',
        registrationDate: now,
        assignedCourseIds: [],
        courseProgress: {},
        deviceStatus: 'unbound',
        updatedAt: now,
    };
    const batch = db.batch();
    batch.set(studentRef, record);
    if (password) {
        batch.set(db.collection('studentAuth').doc(studentRef.id), {
            studentId: studentRef.id,
            normalizedMobile,
            passwordHash: hashPassword(password),
            updatedAt: now,
        });
    }
    await batch.commit();
    return { id: studentRef.id, ...record, email: record.email ?? undefined };
});
/**
 * Admin Callable: Update student status or profile fields.
 */
exports.adminUpdateStudent = (0, https_1.onCall)(async (request) => {
    await assertAdmin(request.auth?.uid);
    const { studentId, fullName, mobileNumber, email, status } = (request.data ?? {});
    if (!studentId)
        throw new https_1.HttpsError('invalid-argument', 'studentId is required.');
    const ref = db.collection('students').doc(studentId);
    const snap = await ref.get();
    if (!snap.exists)
        throw new https_1.HttpsError('not-found', 'Student not found.');
    const patch = { updatedAt: new Date().toISOString() };
    if (fullName !== undefined)
        patch.fullName = fullName.trim();
    if (mobileNumber !== undefined) {
        patch.mobileNumber = mobileNumber.trim();
        patch.normalizedMobile = normalizeMobile(mobileNumber);
    }
    if (email !== undefined)
        patch.email = email.trim() || null;
    if (status !== undefined)
        patch.status = status;
    await ref.update(patch);
    const updated = (await ref.get()).data() ?? {};
    return { id: studentId, ...updated };
});
exports.adminUpdateStudentStatus = exports.adminUpdateStudent;
/**
 * Admin Callable: Assign courses without duplicates.
 */
exports.adminAssignCourses = (0, https_1.onCall)(async (request) => {
    const admin = await assertAdmin(request.auth?.uid);
    const { studentId, courseIds } = (request.data ?? {});
    if (!studentId || !Array.isArray(courseIds) || courseIds.length === 0) {
        throw new https_1.HttpsError('invalid-argument', 'studentId and courseIds are required.');
    }
    const studentRef = db.collection('students').doc(studentId);
    const studentSnap = await studentRef.get();
    if (!studentSnap.exists)
        throw new https_1.HttpsError('not-found', 'Student not found.');
    const studentData = studentSnap.data() ?? {};
    const existingIds = Array.isArray(studentData.assignedCourseIds)
        ? studentData.assignedCourseIds
        : [];
    const progressMap = studentData.courseProgress ?? {};
    const now = new Date().toISOString();
    const batch = db.batch();
    const added = [];
    for (const courseId of courseIds) {
        const id = `${studentId}_${courseId}`;
        const assignRef = db.collection('courseAssignments').doc(id);
        const snap = await assignRef.get();
        if (snap.exists && snap.data()?.status === 'active')
            continue;
        const lessonsSnap = await db
            .collection('lessons')
            .where('courseId', '==', courseId)
            .get();
        const record = {
            studentId,
            courseId,
            assignedAt: now,
            assignedBy: admin.email,
            status: 'active',
            completedLessonIds: [],
            lastUnlockedOrder: 1,
        };
        batch.set(assignRef, record);
        added.push({ id, ...record });
        if (!progressMap[courseId]) {
            progressMap[courseId] = {
                courseId,
                completedLessonIds: [],
                totalLessons: lessonsSnap.size,
                percentage: 0,
                lastUnlockedOrder: 1,
                updatedAt: now,
            };
        }
    }
    batch.update(studentRef, {
        assignedCourseIds: Array.from(new Set([...existingIds, ...courseIds])),
        courseProgress: progressMap,
        updatedAt: now,
    });
    await batch.commit();
    return added;
});
exports.adminRemoveAssignment = (0, https_1.onCall)(async (request) => {
    await assertAdmin(request.auth?.uid);
    const { studentId, courseId } = (request.data ?? {});
    if (!studentId || !courseId) {
        throw new https_1.HttpsError('invalid-argument', 'studentId and courseId are required.');
    }
    const batch = db.batch();
    batch.delete(db.collection('courseAssignments').doc(`${studentId}_${courseId}`));
    batch.update(db.collection('students').doc(studentId), {
        assignedCourseIds: firestore_1.FieldValue.arrayRemove(courseId),
        [`courseProgress.${courseId}`]: firestore_1.FieldValue.delete(),
        updatedAt: new Date().toISOString(),
    });
    await batch.commit();
    return { ok: true };
});
/**
 * Admin Callable: Dispatch FCM push notifications & record history.
 */
exports.adminSendPushNotification = (0, https_1.onCall)(async (request) => {
    const admin = await assertAdmin(request.auth?.uid);
    const { title, message, type, targetType, targetStudentIds, targetCourseId } = (request.data ?? {});
    if (!title || !message || !type || !targetType) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required notification fields.');
    }
    let studentIds = [];
    if (targetType === 'all_students') {
        const snap = await db.collection('students').where('status', '==', 'active').get();
        studentIds = snap.docs.map((d) => d.id);
    }
    else if (targetType === 'selected_students') {
        studentIds = targetStudentIds ?? [];
    }
    else if (targetType === 'course_students' && targetCourseId) {
        const snap = await db
            .collection('courseAssignments')
            .where('courseId', '==', targetCourseId)
            .where('status', '==', 'active')
            .get();
        studentIds = snap.docs.map((d) => String(d.data().studentId));
    }
    const tokens = [];
    for (let i = 0; i < studentIds.length; i += 30) {
        const chunk = studentIds.slice(i, i + 30);
        const snap = await db.collection('students').where('__name__', 'in', chunk).get();
        snap.docs.forEach((d) => {
            const fcm = d.data().fcmToken;
            if (typeof fcm === 'string' && fcm.trim())
                tokens.push(fcm.trim());
        });
    }
    let sentCount = studentIds.length;
    let status = 'sent';
    try {
        if (targetType === 'all_students' && tokens.length === 0) {
            await messaging.send({
                topic: 'all_students',
                notification: { title, body: message },
                data: { type },
            });
        }
        else if (tokens.length > 0) {
            const resp = await messaging.sendEachForMulticast({
                tokens,
                notification: { title, body: message },
                data: { type },
            });
            sentCount = resp.successCount;
        }
    }
    catch {
        status = 'failed';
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
        createdBy: admin.email,
    };
    const docRef = await db.collection('notifications').add(record);
    return { id: docRef.id, ...record };
});
exports.adminResetStudentPassword = (0, https_1.onCall)(async (request) => {
    await assertAdmin(request.auth?.uid);
    const { studentId } = (request.data ?? {});
    if (!studentId) {
        throw new https_1.HttpsError('invalid-argument', 'studentId is required.');
    }
    const studentRef = db.collection('students').doc(studentId);
    const studentSnap = await studentRef.get();
    if (!studentSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Student not found.');
    }
    const data = studentSnap.data() ?? {};
    const studentName = String(data.fullName || 'Student');
    const mobileNumber = String(data.mobileNumber || '');
    const normalizedMobile = normalizeMobile(mobileNumber);
    const temporaryPassword = generateSecureTempPassword(12);
    const nowDate = new Date();
    const now = nowDate.toISOString();
    const tempPasswordExpiresAt = new Date(nowDate.getTime() + TEMP_PASSWORD_TTL_HOURS * 60 * 60 * 1000).toISOString();
    const nextSessionVersion = Number(data.sessionVersion ?? 1) + 1;
    const batch = db.batch();
    batch.set(db.collection('studentAuth').doc(studentId), {
        studentId,
        normalizedMobile,
        passwordHash: hashPassword(temporaryPassword),
        mustChangePassword: true,
        tempPasswordExpiresAt,
        updatedAt: now,
    }, { merge: true });
    batch.update(studentRef, {
        sessionVersion: nextSessionVersion,
        passwordResetAt: now,
        mustChangePassword: true,
        forceLogoutReason: 'Your password was reset by the Admin. Please log in again with your temporary password.',
        updatedAt: now,
    });
    await batch.commit();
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
});
//# sourceMappingURL=index.js.map