/**
 * Converts technical Firebase, Firestore, Auth, Network, or runtime errors
 * into clear, meaningful, user-friendly messages without leaking internal
 * stack traces, document paths, or SDK method names.
 */
export function getFriendlyErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : '';

  if (!raw.trim()) return fallback;

  const lower = raw.toLowerCase();

  // Firebase Auth errors
  if (
    lower.includes('auth/invalid-credential') ||
    lower.includes('auth/wrong-password') ||
    lower.includes('auth/user-not-found') ||
    lower.includes('invalid_login_credentials')
  ) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (lower.includes('auth/email-already-in-use')) {
    return 'This email address is already registered.';
  }
  if (lower.includes('auth/weak-password')) {
    return 'Password is too weak. Please choose a stronger password.';
  }
  if (lower.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (lower.includes('auth/requires-recent-login')) {
    return 'For security, please sign out and sign back in before retrying.';
  }
  if (lower.includes('auth/network-request-failed')) {
    return 'Network error. Please check your internet connection and try again.';
  }
  if (lower.includes('auth/user-disabled')) {
    return 'This account has been disabled. Please contact support.';
  }
  if (lower.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }

  // Firestore / Storage SDK technical errors
  if (lower.includes('unsupported field value: undefined')) {
    return 'Some optional fields were empty or invalid. Please review the form and try again.';
  }
  if (
    lower.includes('updatedoc()') ||
    lower.includes('setdoc()') ||
    lower.includes('adddoc()') ||
    lower.includes('invalid data.')
  ) {
    return 'Unable to save these details. Please check your inputs and try again.';
  }
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return 'You do not have permission to perform this action.';
  }
  if (
    lower.includes('unavailable') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('offline')
  ) {
    return 'Unable to connect to the server. Please check your internet connection and try again.';
  }
  if (lower.includes('deadline-exceeded') || lower.includes('timeout')) {
    return 'The request took too long. Please try again.';
  }
  if (lower.includes('not-found') || lower.includes('no document to update')) {
    return 'The requested record could not be found. Please refresh the page.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Service limit reached temporarily. Please try again shortly.';
  }
  if (lower.includes('already-exists')) {
    return 'A record with these details already exists.';
  }

  // Suppress any other raw Firebase/SDK/JSON/internal error strings
  if (
    /firebase:|firestore|functions\/|storage\/|syntaxerror|typeerror|referenceerror|unexpected token|stack|document\s+\w+\//i.test(
      raw
    )
  ) {
    return fallback;
  }

  // Keep concise, human-authored API / validation messages
  return raw.length > 180 ? fallback : raw;
}
