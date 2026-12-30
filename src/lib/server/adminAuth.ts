import { NextRequest } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

export interface VerifiedAdminContext {
  uid: string;
  email: string;
  role: 'super_admin' | 'admin';
}

export async function verifyAdminRequest(
  req: NextRequest
): Promise<VerifiedAdminContext> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Unauthorized: Missing bearer token.');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();
  if (!adminAuth || !adminDb) {
    throw new Error('Firebase Admin SDK is not configured on the server.');
  }

  const decoded = await adminAuth.verifyIdToken(token);
  const adminSnap = await adminDb
    .collection(FIRESTORE_COLLECTIONS.ADMINS)
    .doc(decoded.uid)
    .get();

  if (!adminSnap.exists) {
    throw new Error('Forbidden: Account is not an authorized administrator.');
  }

  const data = adminSnap.data() ?? {};
  return {
    uid: decoded.uid,
    email: String(data.email || decoded.email || ''),
    role: data.role === 'super_admin' ? 'super_admin' : 'admin',
  };
}
