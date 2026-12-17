import { readOptionalSession } from '../lib/optional-session';
import { LoginPageForm, SessionRetry } from './login-page-form';
import { postLoginPath } from '@trylinky/common';
import { redirect } from 'next/navigation';

export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/**
 * Shared by /login and /signup (one magic-link flow creates the account on
 * first use). A signed-in user has nothing to do here: send them on instead.
 */
export async function LoginGate({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await readOptionalSession();

  if (!session) {
    return <SessionRetry />;
  }

  if (session.data?.user) {
    const { redirectTo } = await searchParams;
    redirect(postLoginPath(typeof redirectTo === 'string' ? redirectTo : null));
  }

  return <LoginPageForm />;
}
