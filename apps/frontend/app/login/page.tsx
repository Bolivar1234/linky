import { LoginPageForm } from './login-page-form';
import { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-center text-3xl font-bold tracking-tight text-zinc-900">
          Sign in
        </h1>
        <p className="mt-2 text-center text-sm text-zinc-500">
          Enter your email and we&apos;ll send you a sign-in link.
        </p>
        <div className="mt-6 rounded-lg border bg-white px-6 py-8 shadow-xs">
          <Suspense>
            <LoginPageForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-sm text-zinc-500">
          Don&apos;t have an account?{' '}
          <Link
            href="/i/auth/signup"
            className="font-medium text-zinc-900 underline"
          >
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
