import { LoginGate, type SearchParams } from './login-gate';
import { LoginTicket } from '@trylinky/common';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Sign in',
};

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
