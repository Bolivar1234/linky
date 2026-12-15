'use client';

import { LoginForm } from '@trylinky/common';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

/** Only same-site paths, so `redirectTo` can't send anyone off-site. */
function safeRedirectPath(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return null;
  }
  return value;
}

export function LoginPageForm() {
  const searchParams = useSearchParams();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const redirectPath = safeRedirectPath(searchParams.get('redirectTo'));
  const redirectTo = redirectPath
    ? `${process.env.NEXT_PUBLIC_APP_URL ?? ''}${redirectPath}`
    : undefined;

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
