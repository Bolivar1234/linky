'use client';

import { useIsLoggedIn } from '@/hooks/use-is-logged-in';
import { LoginForm, LoginTicket } from '@trylinky/common';
import { redirect } from 'next/navigation';

export default function SignupPage() {
  const isLoggedIn = useIsLoggedIn();

  if (isLoggedIn) {
    redirect('/');
  }

  return (
    <LoginTicket mode="signup">
      <LoginForm />
    </LoginTicket>
  );
}
