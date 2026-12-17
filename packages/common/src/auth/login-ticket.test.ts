import { LoginTicket, LoginForm } from './login-form';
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

it('prevents native submission before the sign-in handlers are ready', () => {
  const html = renderToStaticMarkup(
    createElement(LoginForm, { redirectTo: '/edit' })
  );
  const fieldset = html.split('</fieldset>')[0];
  expect(fieldset).toMatch(/<fieldset[^>]*disabled=""/);
  expect(fieldset).toContain('aria-busy="true"');
  expect(fieldset).toContain('aria-label="Sign in options"');
  expect(fieldset).toContain('type="email"');
  expect(fieldset).toContain('type="submit"');
  expect(fieldset).not.toContain('<noscript>');
});

it('shows the JavaScript fallback outside the streamed form on login and signup', () => {
  for (const mode of ['login', 'signup'] as const) {
    const html = renderToStaticMarkup(createElement(LoginTicket, { mode }));
    expect(html).toContain(
      '<noscript>Enable JavaScript to sign in.</noscript>'
    );
  }
});

it('does not show the JavaScript sign-in fallback on the verify screen', () => {
  const html = renderToStaticMarkup(
    createElement(LoginTicket, { mode: 'verify' })
  );
  expect(html).not.toContain('<noscript>');
});
