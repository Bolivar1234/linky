import { LoginTicket } from './login-form';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

function footerLink(mode: 'login' | 'signup' | 'verify') {
  const html = renderToStaticMarkup(createElement(LoginTicket, { mode }));
  const match = /<a href="([^"]+)" class="font-bold[^"]*">([^<]+)<\/a>/.exec(
    html
  );
  return { href: match?.[1], label: match?.[2] };
}

describe('LoginTicket footer link', () => {
  // It pointed at the marketing app's /i/auth/signup, which 404s / hits
  // Cloudflare 1000 when that app isn't deployed. /signup is served by the
  // main app and runs the same magic-link flow.
  it('sends "Sign up" from /login to the app signup route', () => {
    expect(footerLink('login')).toEqual({ href: '/signup', label: 'Sign up' });
  });

  it('sends "Try again" from the verify screen to /signup', () => {
    expect(footerLink('verify')).toEqual({
      href: '/signup',
      label: 'Try again',
    });
  });

  it('sends "Sign in" from the signup screen to /login', () => {
    expect(footerLink('signup')).toEqual({ href: '/login', label: 'Sign in' });
  });
});
