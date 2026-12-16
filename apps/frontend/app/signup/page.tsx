import { LoginGate, type SearchParams } from '../login/login-gate';
import { LoginTicket } from '@trylinky/common';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Create your page',
};

/** Same magic-link flow as /login; new emails land on /new to set up a page. */
export default function SignupPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main>
      <LoginTicket mode="signup">
        <Suspense>
          <LoginGate searchParams={searchParams} />
        </Suspense>
      </LoginTicket>
    </main>
  );
}
