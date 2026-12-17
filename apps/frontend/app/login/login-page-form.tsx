'use client';

import { LoginForm, loginCallback } from '@trylinky/common';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

export function LoginPageForm() {
  const searchParams = useSearchParams();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const redirectTo = loginCallback(searchParams.get('redirectTo'));

  if (sentTo) {
    return (
      <div role="status" className="text-center">
        <p className="text-base font-medium text-zinc-900">Check your email</p>
        <p className="mt-2 text-sm text-zinc-600">
          We sent a sign-in link to <strong>{sentTo}</strong>. Click it to
          continue.
        </p>
        <button
          type="button"
          className="mt-4 text-sm text-zinc-500 underline"
          onClick={() => setSentTo(null)}
        >
          Use a different email
        </button>
      </div>
    );
  }

  return <LoginForm redirectTo={redirectTo} onEmailSent={setSentTo} />;
}

export function SessionRetry() {
  return (
    <div role="alert" className="text-center">
      <p>We couldn’t check your sign-in status. Please try again.</p>
      <button
        type="button"
        className="mt-3 min-h-12 rounded-lg bg-zinc-900 px-6 text-white"
        onClick={() => window.location.reload()}
      >
        Try again
      </button>
    </div>
  );
}
