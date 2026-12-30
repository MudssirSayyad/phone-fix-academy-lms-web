/**
 * Idempotent Firestore & Firebase Auth Seed Script
 *
 * Usage:
 *   npm run seed
 *
 * Behaviour:
 * - Reads Firebase Admin SDK credentials from environment variables (.env.local).
 * - Creates the initial Admin user in Firebase Auth + `admins/{uid}` if not already present.
 * - Inserts demo courses, lessons, notes, students, deviceBindings, assignments, enquiries,
 *   notifications, announcements, websiteContent, and appSettings ONLY if each target document
 *   does not already exist — never overwrites existing production records.
 */

import fs from 'fs';
import path from 'path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { hashPassword } from '../src/lib/server/passwordHash';
import { normalizeMobileNumber } from '../src/lib/utils';
import {
  mockAnnouncements,
  mockAppSettings,
  mockAssignments,
  mockContactEnquiries,
  mockCourses,
  mockDeviceBindings,
  mockFaultBrands,
  mockFaultModels,
  mockFaultPdfs,
  mockFolders,
  mockLessons,
  mockNotes,
  mockNotifications,
  mockStudents,
  mockTestimonials,
  mockWebsiteContent,
} from '../src/mock';

function loadEnv() {
  // Support running via `tsx scripts/seed.ts` without requiring dotenv package
  // if user exports env vars or places them in .env.local
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function createIfNotExists(
  db: FirebaseFirestore.Firestore,
  collectionName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<boolean> {
  const ref = db.collection(collectionName).doc(docId);
  const snap = await ref.get();
  if (snap.exists) return false;
  await ref.set(data);
  return true;
}

async function runSeed() {
  loadEnv();

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    console.error(
      'Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY in environment.'
    );
    process.exit(1);
  }

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }

  const db = getFirestore();
  const auth = getAuth();

  // 1. Seed initial Admin user (idempotent)
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL || 'admin@phonefixacademy.in';
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD || 'ChangeMeStrongPassword!123';
  const adminName = process.env.SEED_ADMIN_NAME || 'Phone Fix Academy Admin';

  let adminUid: string;
  try {
    const existingUser = await auth.getUserByEmail(adminEmail);
    adminUid = existingUser.uid;
    console.log(`[Admin] Auth user already exists (${adminEmail})`);
  } catch {
    const created = await auth.createUser({
      email: adminEmail,
      password: adminPassword,
      displayName: adminName,
    });
    adminUid = created.uid;
    console.log(`[Admin] Created Firebase Auth admin (${adminEmail})`);
  }

  const now = new Date().toISOString();
  const adminDocCreated = await createIfNotExists(db, 'admins', adminUid, {
    email: adminEmail,
    displayName: adminName,
    role: 'super_admin',
    createdAt: now,
    updatedAt: now,
  });
  console.log(
    adminDocCreated
      ? `[Admin] Created admins/${adminUid}`
      : `[Admin] admins/${adminUid} already exists`
  );

  // 2. Website Content & App Settings
  await createIfNotExists(
    db,
    'websiteContent',
    'main',
    mockWebsiteContent as unknown as Record<string, unknown>
  );
  await createIfNotExists(
    db,
    'appSettings',
    'main',
    mockAppSettings as unknown as Record<string, unknown>
  );

  // 3. Courses (include publicFolders + publicCurriculum without private YouTube URLs)
  for (const course of mockCourses) {
    const courseFolders = mockFolders
      .filter((f) => f.courseId === course.id)
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    const enabledLessons = mockLessons
      .filter((l) => l.courseId === course.id && l.status === 'enabled')
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

    const publicFolders = courseFolders.map((f) => ({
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
    }));

    const publicCurriculum = enabledLessons.map((l) => ({
      title: l.title,
      durationMinutes: l.durationMinutes,
      sequenceOrder: l.sequenceOrder,
    }));

    await createIfNotExists(db, 'courses', course.id, {
      ...course,
      publicFolders,
      publicCurriculum,
    });
  }

  // 3b. Course Folders
  for (const folder of mockFolders) {
    await createIfNotExists(
      db,
      'courseFolders',
      folder.id,
      folder as unknown as Record<string, unknown>
    );
  }

  // 4. Lessons
  for (const lesson of mockLessons) {
    await createIfNotExists(
      db,
      'lessons',
      lesson.id,
      lesson as unknown as Record<string, unknown>
    );
  }

  // 5. Course Notes
  for (const note of mockNotes) {
    await createIfNotExists(
      db,
      'courseNotes',
      note.id,
      note as unknown as Record<string, unknown>
    );
  }

  // 5b. Fault Findings (Brand -> Model -> PDFs)
  for (const brand of mockFaultBrands) {
    await createIfNotExists(
      db,
      'faultBrands',
      brand.id,
      brand as unknown as Record<string, unknown>
    );
  }
  for (const model of mockFaultModels) {
    await createIfNotExists(
      db,
      'faultModels',
      model.id,
      model as unknown as Record<string, unknown>
    );
  }
  for (const pdf of mockFaultPdfs) {
    await createIfNotExists(
      db,
      'faultPdfs',
      pdf.id,
      pdf as unknown as Record<string, unknown>
    );
  }

  // 6. Students + Private studentAuth credentials (demo password: "Password@123")
  const defaultStudentDemoHash = hashPassword('Password@123');
  for (const stu of mockStudents) {
    const normalizedMobile = normalizeMobileNumber(stu.mobileNumber);
    await createIfNotExists(db, 'students', stu.id, {
      ...stu,
      normalizedMobile,
    });
    await createIfNotExists(db, 'studentAuth', stu.id, {
      studentId: stu.id,
      normalizedMobile,
      passwordHash: defaultStudentDemoHash,
      updatedAt: now,
    });
  }

  // 7. Device Bindings
  for (const dev of mockDeviceBindings) {
    await createIfNotExists(db, 'deviceBindings', dev.studentId, {
      ...dev,
      deviceIdentifierHash: null,
      awaitingRebind: true,
    });
  }

  // 8. Assignments
  for (const assign of mockAssignments) {
    await createIfNotExists(
      db,
      'courseAssignments',
      assign.id,
      assign as unknown as Record<string, unknown>
    );
  }

  // 9. Contact Enquiries
  for (const enq of mockContactEnquiries) {
    await createIfNotExists(db, 'contactEnquiries', enq.id, {
      ...enq,
      normalizedMobile: normalizeMobileNumber(enq.mobileNumber),
    });
  }

  // 10. Notifications & Announcements
  for (const notif of mockNotifications) {
    await createIfNotExists(
      db,
      'notifications',
      notif.id,
      notif as unknown as Record<string, unknown>
    );
  }

  for (const ann of mockAnnouncements) {
    await createIfNotExists(
      db,
      'announcements',
      ann.id,
      ann as unknown as Record<string, unknown>
    );
  }

  for (const t of mockTestimonials) {
    await createIfNotExists(
      db,
      'testimonials',
      t.id,
      t as unknown as Record<string, unknown>
    );
  }

  console.log('Seed completed idempotently (existing records preserved).');
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
