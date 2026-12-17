'use client';

import { auth, loginCallback } from '../auth/auth';
import { LoginProviderButton } from './login-provider-button';
import { Button, Input, toast } from '@trylinky/ui';
import { useState, useSyncExternalStore } from 'react';

// The server form has no native email endpoint. Until React attaches its
// submit handler, a tap would reload the page and discard the address.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

interface Props {
  onComplete?: () => void;
  redirectTo?: string;
  /**
   * Called once the magic link is sent. When given, the form stays on the
   * current page (e.g. /login shows its own "check your email" state)
   * instead of navigating to the marketing app's /i/auth/verify.
   */
  onEmailSent?: (email: string) => void;
}

export function LoginForm({
  onComplete,
  redirectTo = loginCallback(),
  onEmailSent,
}: Props) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email || email === '') {
      toast({
        title: 'Please enter your email',
      });
      return;
    }

    setIsSending(true);
    const { data, error } = await auth.signIn.magicLink({
      email,
      callbackURL: redirectTo,
    });
    setIsSending(false);

    if (error || !data.status) {
      toast({
        title: "We couldn't send your sign-in link",
        description: error?.message ?? 'Please try again.',
      });
      return;
    }

    if (onEmailSent) {
      onEmailSent(email);
    } else {
      window.location.href = '/i/auth/verify';
    }

    if (onComplete) {
      onComplete();
    }

    return;
  };

  return (
    <fieldset
      disabled={!ready}
      aria-busy={!ready}
      aria-label="Sign in options"
      className="min-w-0 flex flex-col gap-2 w-full"
    >
      <form onSubmit={handleEmailSubmit}>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          required
        />
        <Button
          size="lg"
          type="submit"
          className="w-full mt-4"
          disabled={isSending}
        >
          {isSending ? 'Sending…' : 'Continue with Email'}
        </Button>
      </form>
      <div className="flex items-center my-4">
        <span className="h-px w-full bg-zinc-200" />
        <span className="text-zinc-400 text-sm mx-4 uppercase font-semibold">
          Or
        </span>
        <span className="h-px w-full bg-zinc-200" />
      </div>

      <div className="flex flex-col md:flex-row gap-2">
        <LoginProviderButton
          provider="twitter"
          className="mt-2 md:mt-0"
          redirectTo={redirectTo}
        />
        <LoginProviderButton provider="google" redirectTo={redirectTo} />
        <LoginProviderButton provider="tiktok" redirectTo={redirectTo} />
      </div>
    </fieldset>
  );
}

export function LoginTicket({
  mode,
  children,
}: {
  mode: 'login' | 'signup' | 'verify';
  children?: React.ReactNode;
}) {
  const signingIn = mode === 'login';
  const verifying = mode === 'verify';
  return (
    <section
      style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}
      className={`grid min-h-screen place-items-center bg-[#faf6e9] px-4 text-[#151515] ${signingIn ? 'py-10' : 'pb-12 pt-28'}`}
    >
      <div className="w-full min-w-0 max-w-lg border-2 border-[#151515] bg-[#fffdf6] shadow-[5px_5px_0_#151515]">
        <header className="border-t-8 border-double border-[#fffdf6] bg-[#151515] px-5 pb-6 pt-4 text-white sm:px-8">
          <div className="flex items-center justify-between">
            <a href="/" className="text-2xl font-black tracking-[-0.06em]">
              abtme<span className="text-[#ffcb05]">.nyc</span>
            </a>
            <div aria-hidden="true" className="flex gap-1 font-black">
              <span className="grid size-8 place-items-center rounded-full bg-[#0054a6]">
                A
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-[#ff6319] text-black">
                B
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-[#00933c]">
                6
              </span>
            </div>
          </div>
          <h1 className="mt-7 text-[clamp(2.4rem,9vw,3.5rem)] font-black leading-none tracking-[-0.06em]">
            {signingIn
              ? 'Sign in'
              : verifying
                ? 'Check your inbox'
                : 'Create your page'}
          </h1>
        </header>
        <div className="px-5 py-6 sm:px-8">
          <p className="leading-snug">
            {verifying
              ? 'Open the link we sent to your email to finish setting up your page.'
              : 'Enter your email to get a sign-in link. No password needed.'}
          </p>
          {!signingIn && !verifying && (
            <p className="mt-3 text-sm leading-snug">
              Profiles are public when created. Read our{' '}
              <a className="underline" href="/i/privacy">
                privacy policy
              </a>{' '}
              and{' '}
              <a className="underline" href="/i/terms">
                terms
              </a>
              .
            </p>
          )}
          {(signingIn || (!signingIn && !verifying)) && (
            <noscript>Enable JavaScript to sign in.</noscript>
          )}
          {children && (
            <div className="mt-5 [&_input]:h-12 [&_input]:rounded-none [&_input]:border-2 [&_input]:border-[#151515] [&_input]:bg-white [&_input]:text-base [&_button]:min-h-11 [&_button]:rounded-none [&_button]:font-bold [&_form_button]:bg-[#ffcb05] [&_form_button]:text-base [&_form_button]:text-[#151515] [&_form_button:hover]:bg-[#ffd942] [&_button]:border [&_button]:border-[#151515]">
              {children}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#151515] bg-[#faf6e9] px-5 py-5 text-sm sm:px-8">
          <p>
            {signingIn
              ? 'New here?'
              : verifying
                ? 'Wrong address?'
                : 'Already have an account?'}{' '}
            <a
              href={signingIn || verifying ? '/signup' : '/login'}
              className="font-bold underline underline-offset-4"
            >
              {signingIn ? 'Sign up' : verifying ? 'Try again' : 'Sign in'}
            </a>
          </p>
          <span
            aria-hidden="true"
            className="h-6 w-16"
            style={{
              background:
                'repeating-linear-gradient(90deg,#151515 0 2px,transparent 2px 4px,#151515 4px 5px,transparent 5px 7px,#151515 7px 11px,transparent 11px 14px)',
            }}
          />
        </div>
      </div>
    </section>
  );
}
