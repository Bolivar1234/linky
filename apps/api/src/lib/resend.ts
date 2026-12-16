import { validateEmail } from './email';
import { config } from '@/modules/features';
import { Resend } from 'resend';

export const createResendClient = (recipient?: string) => {
  // Set only on an isolated test Worker. Never forward another user's
  // login link to the test inbox. Audience writes have no recipient.
  const testInbox = process.env.LINKY_TEST_EMAIL_ONLY;
  if (
    testInbox !== undefined &&
    (!validateEmail(testInbox) || recipient !== testInbox)
  ) {
    return null;
  }

  if (!config.resend.enabled) {
    console.info('Resend is not enabled, skipping client creation');
    return null;
  }

  if (!process.env.RESEND_API_KEY) {
    console.warn('RESEND API KEY is not set');
    return null;
  }

  return new Resend(process.env.RESEND_API_KEY);
};

export const createContact = async (email: string) => {
  const resend = createResendClient();

  if (!resend) {
    return;
  }

  if (!process.env.RESEND_AUDIENCE_ID) {
    console.warn('RESEND AUDIENCE ID is not set');
    return;
  }

  return resend.contacts.create({
    email,
    unsubscribed: false,
    audienceId: process.env.RESEND_AUDIENCE_ID as string,
  });
};
