import { LoginPageForm } from './login-page-form';
import { getSession } from '@/app/lib/auth';
import { postLoginPath } from '@trylinky/common';
import { headers } from 'next/headers';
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
  const session = await getSession({
    fetchOptions: { headers: await headers() },
  });

  if (session?.data?.user) {
    const { redirectTo } = await searchParams;
    redirect(postLoginPath(typeof redirectTo === 'string' ? redirectTo : null));
  }

  return <LoginPageForm />;
}
