/** Where a signed-in user goes when no (usable) `redirectTo` is given. */
export const DEFAULT_POST_LOGIN_PATH = '/edit';

/**
 * Returns `value` only when it is a same-site path, so `redirectTo` can't
 * send anyone off-site. Browsers treat `\` like `/`, so `/\evil.com` is a
 * protocol-relative URL just like `//evil.com` and is rejected too.
 */
export function safeRedirectPath(
  value: string | null | undefined
): string | null {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return null;
  }
  return value;
}

/**
 * Where to send a user who is already signed in and lands on /login:
 * their `redirectTo` when it is a safe path other than /login itself
 * (which would loop), otherwise the editor.
 */
export function postLoginPath(redirectTo: string | null | undefined): string {
  const path = safeRedirectPath(redirectTo);
  if (!path || /^\/login(?=[/?#]|$)/.test(path)) {
    return DEFAULT_POST_LOGIN_PATH;
  }
  return path;
}

/** Both email and social sign-in must return to the frontend origin. */
export function loginCallback(path?: string | null) {
  const base =
    process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_BASE_URL || '';
  return base.replace(/\/+$/, '') + postLoginPath(path);
}
