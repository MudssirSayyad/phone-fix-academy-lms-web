import { getDataSourceMode, isFirebaseClientConfigured } from '@/services/firebase/config';
import { firebaseRepositories } from './firebaseRepositories';
import type { LmsRepositories } from './interfaces';
import { mockRepositories } from './mockRepositories';

export function getRepositories(): LmsRepositories {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PUBLIC_DATA_SOURCE === 'firebase' &&
    !isFirebaseClientConfigured()
  ) {
    throw new Error(
      'Firebase client environment variables are missing in production. Mock fallback is disabled.'
    );
  }
  return getDataSourceMode() === 'firebase' ? firebaseRepositories : mockRepositories;
}

export const repositories: LmsRepositories = getRepositories();

export * from './interfaces';
