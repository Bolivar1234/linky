import { LoginPageForm } from './login-page-form';
import { getSession } from '@/app/lib/auth';
import { LoginTicket, postLoginPath } from '@trylinky/common';
import { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Sign in',
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** A signed-in user has nothing to do here: send them on instead. */
async function LoginGate({ searchParams }: { searchParams: SearchParams }) {
  const session = await getSession({
    fetchOptions: { headers: await headers() },
  });

  if (session?.data?.user) {
    const { redirectTo } = await searchParams;
    redirect(postLoginPath(typeof redirectTo === 'string' ? redirectTo : null));
  }

  return <LoginPageForm />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main>
      <LoginTicket mode="login">
        <Suspense>
          <LoginGate searchParams={searchParams} />
        </Suspense>
      </LoginTicket>
    </main>
  );
}
