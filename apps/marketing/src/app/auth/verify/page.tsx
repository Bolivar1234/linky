'use client';

import { useIsLoggedIn } from '@/hooks/use-is-logged-in';
import { LoginTicket } from '@trylinky/common';
import { redirect } from 'next/navigation';

export default function VerifyLoginPage() {
  const isLoggedIn = useIsLoggedIn();

  if (isLoggedIn) {
    redirect('/');
  }

  return <LoginTicket mode="verify" />;
}
