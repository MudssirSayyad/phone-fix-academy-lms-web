# Demo Learning Academy — Public Website & LMS Admin Panel

A full-stack, responsive company website and Learning Management System (LMS) Admin Panel built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **React Hook Form + Zod**, and **Firebase** (Authentication, Cloud Firestore, Firebase Storage, Cloud Functions, and Cloud Messaging).

This web project shares the same Firebase backend with a separate **Flutter Android Student Application**.

---

## 1. Key Features

### Public Company Website (No Login Required)
- **`/` (Home):** Hero section, promotional YouTube video, about preview, featured published courses, why choose us, features & benefits, Google Play Store app download section, social links, and dynamic footer.
- **`/about` (About Us):** Company introduction, background, mission, vision, offerings, why students choose us, and promotional images.
- **`/courses` & `/courses/[slug]`:** Publicly visible published courses with search, level filtering, and course detail view (lesson titles/durations only—private/unlisted YouTube URLs are never exposed publicly).
- **`/contact` (Contact Us):** Validated enquiry form (`Full Name`, `Mobile Number`, optional `Email`, `Subject`, `Message`) with duplicate-submission protection, stored directly in Firestore/mock store with status `New`.

### Protected Admin Panel (`/admin/*`)
- **`/admin/login`:** Email/password admin authentication (public registration is disabled; verified against `admins/{uid}` in Firestore).
- **`/admin/dashboard`:** Live KPI cards (Total/Active/Inactive Students, Total/Published Courses, Course Assignments, Total/New Enquiries), Recharts analytics, and recent registrations & enquiries.
- **`/admin/students`:** Search/filter/paginate students, add/edit students, activate/deactivate accounts, view course progress, and inspect/manage student device status (passwords are never exposed).
- **`/admin/devices`:** Single-device binding management (`Activate`, `Deactivate` with confirmation, `Reactivate on New Device`, `Reset Binding`). **Only device name, model, and OS are displayed—internal device IDs/fingerprints are strictly hidden from all UI.**
- **`/admin/courses` & `/admin/courses/[id]/lessons`:** Full course CRUD, thumbnail upload, publish/draft status, public website visibility toggle, plus full lesson CRUD with Unlisted YouTube links and up/down sequence reordering.
- **`/admin/notes`:** Upload, replace, enable/disable, and delete course PDF notes in Firebase Storage + Firestore metadata.
- **`/admin/assignments`:** Assign one or multiple courses to students (duplicate-safe) and inspect enrollments per course.
- **`/admin/contact-enquiries`:** Search, filter (`New`, `In Progress`, `Resolved`), sort, inspect messages, record internal admin notes, update status, and delete.
- **`/admin/notifications`:** Dispatch FCM push notifications to All Active Students, Course Enrollees, or Selected Students, plus full history log.
- **`/admin/announcements`:** Create, edit, publish/unpublish, and delete student app announcements.
- **`/admin/website-content`:** Edit all public website text, images, promo YouTube URL, contact details, social links, and footer without code changes.
- **`/admin/settings`:** Admin profile, secure password change, and shared LMS configuration flags.

---

## 2. Project Structure

```text
src/
  app/
    (website)/           # Public website routes (/, /about, /courses, /contact)
    admin/               # Protected admin routes (/admin/login, /admin/dashboard, etc.)
    api/                 # Server-side Next.js Route Handlers (Firebase Admin SDK)
  components/
    common/              # ConfirmDialog, EmptyState, StatusBadge, PaginationControls, Skeletons
    website/             # Website Navbar & Footer
    admin/               # AdminGuard & responsive AdminShell (sidebar, breadcrumbs, profile menu)
    ui/                  # shadcn/ui components
  features/auth/         # AuthProvider & useAdminAuth hook
  hooks/                 # Public data hooks
  lib/                   # Utilities & server-side Firebase Admin auth/password helpers
  mock/                  # Dedicated demo mock data (never hardcoded inside UI components)
  services/
    firebase/            # Firebase client & admin SDK initialization
    repositories/        # Repository pattern (mockRepositories & firebaseRepositories)
  types/                 # Shared TypeScript interfaces
functions/               # Firebase Cloud Functions v2 (student auth, sequential lessons, FCM, devices)
scripts/seed.ts          # Idempotent Firestore & Firebase Auth seed script
firestore.rules          # Firestore Security Rules
storage.rules            # Firebase Storage Security Rules
```

---

## 3. Running Locally in Demo Mock Mode (Default)

The application ships configured for **Mock Mode** out of the box so you can test every public page and admin CRUD workflow immediately without Firebase credentials.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` (optional for mock mode, since `mock` is the default):
   ```bash
   cp .env.example .env.local
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open:
   - Public Website: `http://localhost:3000`
   - Admin Panel: `http://localhost:3000/admin/login` (click **Fill Demo Admin Credentials** in Mock Mode)

> Mock edits persist in browser `localStorage`. You can restore the initial sample dataset anytime from **Admin → Settings → Reset Demo Data**.

---

## 4. Switching to Live Firebase Mode

1. Create a Firebase project and enable:
   - **Authentication** → Email/Password provider
   - **Cloud Firestore**
   - **Firebase Storage**
   - **Cloud Functions** & **Cloud Messaging (FCM)**
2. Fill in `.env.local`:
   ```env
   NEXT_PUBLIC_DATA_SOURCE=firebase
   NEXT_PUBLIC_USE_CLOUD_FUNCTIONS=false # Set to "true" after deploying functions/

   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   NEXT_PUBLIC_FIREBASE_APP_ID=...

   FIREBASE_PROJECT_ID=...
   FIREBASE_CLIENT_EMAIL=...
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   ```
3. Deploy Firestore & Storage Security Rules and Indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
4. Install & deploy Firebase Cloud Functions:
   ```bash
   cd functions
   npm install
   npm run build
   cd ..
   firebase deploy --only functions
   ```
5. Seed initial Admin account & sample data **idempotently** (existing documents are never overwritten):
   ```bash
   npm run seed
   ```
6. Restart Next.js (`npm run dev` or `npm run build && npm start`).

---

## 5. Flutter Student App Backend Contract

- **Mobile + Password Login (`studentLoginWithMobilePassword`):** Verifies mobile number + scrypt-hashed password in `studentAuth`, validates `students.status == 'active'`, enforces single-device binding using a SHA-256 hashed device identifier in `deviceBindings/{studentId}` (never exposed in Admin UI), and returns a Firebase Custom Token (`FirebaseAuth.instance.signInWithCustomToken(token)`).
- **Sequential Lesson Unlocking (`completeLessonAndUnlockNext`):** Lesson 1 is unlocked upon course assignment (`lastUnlockedOrder: 1`). Completing Lesson `N` atomically unlocks Lesson `N + 1` on the backend—no daily time-drip schedules.
- **Protected Notes & Lessons:** `firestore.rules` and `storage.rules` restrict `lessons`, `courseNotes`, and `course-notes/{courseId}/**` PDFs exclusively to admins and enrolled students whose account and bound device are both `active`.

---

## 6. Deployment on Vercel

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in **Vercel** and add all variables from `.env.example` in **Project Settings → Environment Variables**.
3. Ensure `NEXT_PUBLIC_DATA_SOURCE=firebase` is set for production.
4. Deploy.
