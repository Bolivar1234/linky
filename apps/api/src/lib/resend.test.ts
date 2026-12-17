import { createContact } from './resend';
import { sendEmail } from '@/modules/notifications/service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { send, create } = vi.hoisted(() => ({
  send: vi.fn(async () => ({ error: null })),
  create: vi.fn(),
}));

vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
    contacts = { create };
  },
}));

const inbox = 'qa+linky@example.invalid';
const deliver = (email: string) =>
  sendEmail({ email, subject: 'Fixture', text: 'Fixture' });

describe('restricted test mail', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 'mock-only');
    vi.stubEnv('RESEND_AUDIENCE_ID', 'mock-audience');
    vi.stubEnv('LINKY_TEST_EMAIL_ONLY', inbox);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('delivers only to the exact test address and never redirects another login link', async () => {
    await deliver('other@example.invalid');
    await deliver('qa@example.invalid');
    await deliver(inbox);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: [inbox] }));
  });

  it.each(['', '  ', '*', inbox + ',other@example.invalid'])(
    'fails closed for %j',
    async (value) => {
      vi.stubEnv('LINKY_TEST_EMAIL_ONLY', value);
      await deliver(inbox);
      expect(send).not.toHaveBeenCalled();
    }
  );

  it('does not add even the test inbox to a marketing audience', async () => {
    await createContact(inbox);
    expect(create).not.toHaveBeenCalled();
  });

  it('preserves existing mail and audience behavior when unset', async () => {
    vi.stubEnv('LINKY_TEST_EMAIL_ONLY', undefined);
    await deliver('other@example.invalid');
    await createContact(inbox);
    expect(send).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
  });
});
