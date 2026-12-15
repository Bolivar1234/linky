import { LoginPageForm } from './login-page-form';
import { LoginTicket } from '@trylinky/common';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default function LoginPage() {
  return (
    <main>
      <LoginTicket mode="login">
        <Suspense>
          <LoginPageForm />
        </Suspense>
      </LoginTicket>
    </main>
  );
}
