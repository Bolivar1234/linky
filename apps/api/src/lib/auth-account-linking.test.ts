import { createAuth } from '@/lib/auth';
import db from '@/lib/db';
import { createTestPage } from '@/test/fixtures';
import {
  account,
  member,
  organization,
  page,
  session,
  subscription,
  user,
  userFlag,
} from '@trylinky/db/schema';
import { handleOAuthUserInfo } from 'better-auth/oauth2';
import { eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it, vi } from 'vitest';

// LINKY-11: a Google sign-in whose email already belonged to a user created
// by an X sign-in must link to that user. These tests drive the function
// every OAuth callback goes through (`handleOAuthUserInfo`) against the test
// database, as if the provider's token exchange had already succeeded.

// Every side effect of the user.create.after hook that would reach the network.
vi.mock('@/lib/resend', () => ({ createContact: vi.fn() }));
vi.mock('@/modules/notifications/service', () => ({
  sendMagicLinkEmail: vi.fn(),
  sendOrganizationInvitationEmail: vi.fn(),
  sendWelcomeEmail: vi.fn(),
  sendWelcomeFollowUpEmail: vi.fn(),
}));
vi.mock('@/modules/slack/service', () => ({
  sendNewUserSlackMessage: vi.fn(),
  sendSlackMessage: vi.fn(),
}));

const auth = createAuth();
const emails: string[] = [];

function freshEmail(label: string) {
  const email = `linking-${label}-${randomUUID().slice(0, 8)}@example.com`;
  emails.push(email);
  return email;
}

async function oauthSignIn(input: {
  providerId: 'google' | 'twitter' | 'tiktok';
  email: string;
  emailVerified: boolean;
}) {
  const context = await auth.$context;
  const accountId = `${input.providerId}-${input.email}`;
  return handleOAuthUserInfo({ context } as never, {
    userInfo: {
      id: accountId,
      email: input.email,
      emailVerified: input.emailVerified,
      name: 'Linking Test',
    },
    account: { providerId: input.providerId, accountId },
    callbackURL: '/',
  });
}

async function usersWithEmail(email: string) {
  return db.select({ id: user.id }).from(user).where(eq(user.email, email));
}

async function providersOf(userId: string) {
  const rows = await db
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, userId));
  return rows.map((r) => r.providerId).sort();
}

afterAll(async () => {
  const users = await db
    .select({ id: user.id })
    .from(user)
    .where(inArray(user.email, emails));
  const userIds = users.map((u) => u.id);
  if (!userIds.length) return;

  const memberships = await db
    .select({ organizationId: member.organizationId })
    .from(member)
    .where(inArray(member.userId, userIds));
  const organizationIds = memberships.map((m) => m.organizationId);

  await db.delete(session).where(inArray(session.userId, userIds));
  await db.delete(account).where(inArray(account.userId, userIds));
  await db.delete(userFlag).where(inArray(userFlag.userId, userIds));
  if (organizationIds.length) {
    await db
      .delete(subscription)
      .where(inArray(subscription.referenceId, organizationIds));
    await db
      .delete(member)
      .where(inArray(member.organizationId, organizationIds));
    await db
      .delete(organization)
      .where(inArray(organization.id, organizationIds));
  }
  await db.delete(user).where(inArray(user.id, userIds));
});

describe('account linking config', () => {
  it('is enabled and trusts exactly Google', () => {
    const linking = auth.options.account?.accountLinking;

    expect(linking?.enabled).toBe(true);
    expect(linking?.trustedProviders).toEqual(['google']);
    expect(linking).not.toHaveProperty('allowDifferentEmails');
  });

  it('does not trust X or TikTok', () => {
    const trusted = auth.options.account?.accountLinking?.trustedProviders;

    expect(trusted).not.toContain('twitter');
    expect(trusted).not.toContain('tiktok');
  });
});

describe('OAuth sign-in with an email that already has a user', () => {
  it('links a Google sign-in to the user an X sign-in created', async () => {
    const email = freshEmail('x-then-google');

    const viaX = await oauthSignIn({
      providerId: 'twitter',
      email,
      emailVerified: true,
    });
    expect(viaX.error).toBeNull();

    const viaGoogle = await oauthSignIn({
      providerId: 'google',
      email,
      emailVerified: true,
    });

    expect(viaGoogle.error).toBeNull();
    expect(viaGoogle.data?.user.id).toBe(viaX.data?.user.id);
    expect(await usersWithEmail(email)).toHaveLength(1);
    expect(await providersOf(viaX.data!.user.id)).toEqual([
      'google',
      'twitter',
    ]);
  });

  // What trusting Google changes: Google's own email_verified claim is not
  // required for it to link.
  it('links Google as a trusted provider even without its verified claim', async () => {
    const email = freshEmail('x-then-google-unverified');

    const viaX = await oauthSignIn({
      providerId: 'twitter',
      email,
      emailVerified: true,
    });
    const viaGoogle = await oauthSignIn({
      providerId: 'google',
      email,
      emailVerified: false,
    });

    expect(viaGoogle.error).toBeNull();
    expect(viaGoogle.data?.user.id).toBe(viaX.data?.user.id);
    expect(await usersWithEmail(email)).toHaveLength(1);
  });

  it('keeps the published page and active organization across repeat Google sign-ins after X', async () => {
    const email = freshEmail('returning-owner');
    const viaX = await oauthSignIn({
      providerId: 'twitter',
      email,
      emailVerified: true,
    });
    expect(viaX.error).toBeNull();
    const userId = viaX.data!.user.id;
    const memberships = () =>
      db
        .select({ organizationId: member.organizationId })
        .from(member)
        .where(eq(member.userId, userId));
    const original = await memberships();
    expect(original).toHaveLength(1);
    const { organizationId } = original[0];
    const published = await createTestPage({
      organizationId,
      suffix: randomUUID().slice(0, 8),
    });

    try {
      const { internalAdapter } = await auth.$context;
      let previous = viaX.data!.session;
      // Revoke each prior session so a cached sign-in cannot mask a lost membership.
      for (let attempt = 0; attempt < 2; attempt++) {
        await internalAdapter.deleteSession(previous.token);
        expect(await internalAdapter.findSession(previous.token)).toBeNull();
        const google = await oauthSignIn({
          providerId: 'google',
          email,
          emailVerified: true,
        });
        expect(google.error).toBeNull();
        expect(google.data!.user.id).toBe(userId);
        previous = google.data!.session;
        const current = await db.query.session.findFirst({
          columns: { activeOrganizationId: true },
          where: eq(session.id, previous.id),
        });
        expect(current?.activeOrganizationId).toBe(organizationId);
        expect(await memberships()).toEqual(original);
        expect(await usersWithEmail(email)).toHaveLength(1);
        expect(await providersOf(userId)).toEqual(['google', 'twitter']);
        const pages = await db
          .select({ id: page.id, publishedAt: page.publishedAt })
          .from(page)
          .where(eq(page.organizationId, organizationId));
        expect(pages).toEqual([
          { id: published.id, publishedAt: published.publishedAt },
        ]);
      }
    } finally {
      await db.delete(page).where(eq(page.id, published.id));
    }
  });

  it('keeps X and Google accounts with different emails separate', async () => {
    const viaX = await oauthSignIn({
      providerId: 'twitter',
      email: freshEmail('separate-x'),
      emailVerified: true,
    });
    const google = await oauthSignIn({
      providerId: 'google',
      email: freshEmail('separate-google'),
      emailVerified: true,
    });
    expect(viaX.error).toBeNull();
    expect(google.error).toBeNull();
    expect(google.data!.user.id).not.toBe(viaX.data!.user.id);
    expect(await providersOf(viaX.data!.user.id)).toEqual(['twitter']);
    expect(await providersOf(google.data!.user.id)).toEqual(['google']);
  });

  it.each(['twitter', 'tiktok'] as const)(
    'does not link an unverified %s email onto an existing user',
    async (providerId) => {
      const email = freshEmail(`google-then-${providerId}`);

      const viaGoogle = await oauthSignIn({
        providerId: 'google',
        email,
        emailVerified: true,
      });
      const untrusted = await oauthSignIn({
        providerId,
        email,
        emailVerified: false,
      });

      expect(untrusted.error).toBe('account not linked');
      expect(untrusted.data).toBeNull();
      expect(await providersOf(viaGoogle.data!.user.id)).toEqual(['google']);
    }
  );
});
