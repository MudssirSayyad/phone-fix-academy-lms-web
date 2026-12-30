import { getFirebaseAuth } from '@/services/firebase/client';

/**
 * Triggers Next.js cache revalidation after an admin modifies public-facing
 * courses, website content, or testimonials. Safe no-op in mock mode.
 */
export async function revalidatePublicWebsite(paths?: string[]): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!user) return;
    const token = await user.getIdToken();
    await fetch('/api/admin/revalidate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(paths ? { paths } : {}),
    });
  } catch {
    // Non-blocking: periodic ISR revalidation still refreshes public pages.
  }
}
