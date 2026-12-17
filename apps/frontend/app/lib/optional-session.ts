import { getSession } from './auth';
import { headers } from 'next/headers';

// Only for the public login UI and optional analytics. An unavailable
// session must never be treated as authorization for a protected route.
export async function readOptionalSession() {
  const requestHeaders = await headers();
  const session = await getSession({
    fetchOptions: { headers: requestHeaders, timeout: 8000 },
  }).catch(() => null);
  return session?.error && session.error.status >= 500 ? null : session;
}
