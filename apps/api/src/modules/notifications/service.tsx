import { validateEmail } from '@/lib/email';
import { createResendClient } from '@/lib/resend';
import { render } from '@react-email/render';
import { captureException } from '@sentry/cloudflare';
import {
  MagicLinkEmail,
  OrganizationInviteEmail,
  SubscriptionCancelledEmail,
  SubscriptionUpgradedEmail,
  TrialEndingSoonEmail,
  TrialFinishedEmailText,
  WelcomeEmail,
} from '@trylinky/notifications';
import React from 'react';
import type { CreateEmailOptions } from 'resend';

// EMAIL_FROM overrides every sender; set it to a Resend-verified address.
const DEFAULT_FROM = 'abtme.nyc <team@notifications.abtme.nyc>';

export function senderFor(fallback: string): string {
  return process.env.EMAIL_FROM || fallback;
}

export async function sendEmail({
  email,
  subject,
  from = senderFor(DEFAULT_FROM),
  react,
  text,
  replyTo = 'hello@abtme.nyc',
  scheduledAt,
}: {
  email: string;
  subject: string;
  from?: string;
  replyTo?: string;
  react?: React.ReactNode;
  text?: string;
  scheduledAt?: Date;
}) {
  const resend = createResendClient(email);

  if (!resend) {
    console.warn('Email delivery disabled or restricted, skipping send');
    return;
  }

  const isValidEmail = validateEmail(email);

  if (!isValidEmail) {
    console.warn('Invalid email, skipping email send');
    return;
  }

  try {
    const { error } = await resend.emails.send({
      from,
      to: [email],
      replyTo,
      subject,
      // Rendered here rather than handing Resend the `react` prop, so
      // react-dom/server resolution stays under our control on Workers.
      // Cast to CreateEmailOptions: Resend's type requires exactly one of
      // html/text/react as a *required* key, which a conditional spread
      // can't express statically even though callers always supply one.
      ...(react ? { html: await render(react as React.ReactElement) } : {}),
      ...(text ? { text } : {}),
      ...(scheduledAt ? { scheduledAt: scheduledAt.toISOString() } : {}),
    } as CreateEmailOptions);

    if (error) {
      console.error('Error sending email', error);
      captureException(error);
    }
  } catch (error) {
    console.error('Error sending email', error);
    captureException(error);
  }

  return;
}

export async function sendTrialReminderEmail(email: string) {
  return await sendEmail({
    email,
    subject: 'Your abtme.nyc Premium trial is ending soon',
    react: <TrialEndingSoonEmail />,
  });
}

export async function sendTrialEndedEmail(email: string) {
  return await sendEmail({
    email,
    subject: 'Your abtme.nyc Premium trial has ended',
    text: TrialFinishedEmailText,
  });
}

export async function sendSubscriptionDeletedEmail(email: string) {
  return await sendEmail({
    email,
    subject: 'Your abtme.nyc subscription has been cancelled',
    react: <SubscriptionCancelledEmail />,
  });
}

export async function sendOrganizationInvitationEmail({
  email,
  inviteLink,
}: {
  email: string;
  invitedByUsername: string;
  invitedByEmail: string;
  teamName: string;
  inviteLink: string;
}) {
  return await sendEmail({
    email,
    subject: "You've been invited to join a team on abtme.nyc",
    react: <OrganizationInviteEmail inviteUrl={inviteLink} />,
  });
}

export async function sendWelcomeEmail(email: string) {
  return await sendEmail({
    email,
    subject: 'Welcome to abtme.nyc',
    react: <WelcomeEmail />,
  });
}

export async function sendWelcomeFollowUpEmail(email: string) {
  const twentyThreeHoursFromNow = new Date(Date.now() + 23 * 60 * 60 * 1000);

  return await sendEmail({
    email,
    subject: 'Re: Welcome to abtme.nyc',
    scheduledAt: twentyThreeHoursFromNow,
    text: "Hey,\n\nWelcome to abtme.nyc!\n\nHow are you finding it so far? If you're looking for inspiration, the explore gallery (abtme.nyc/i/explore) has some of our favorite pages from around the city.\n\nIf you have any questions or run into any issues, just reply to this email.\n\nThe abtme.nyc team",
  });
}

export async function sendMagicLinkEmail({
  email,
  url,
}: {
  email: string;
  url: string;
}) {
  return await sendEmail({
    email,
    subject: 'Verify your abtme.nyc login',
    react: <MagicLinkEmail url={url} />,
  });
}

export async function sendSubscriptionUpgradedTeamEmail({
  email,
}: {
  email: string;
}) {
  return await sendEmail({
    email,
    subject: 'Your abtme.nyc subscription has been upgraded',
    react: <SubscriptionUpgradedEmail planName="team" />,
  });
}

export async function sendSubscriptionUpgradedPremiumEmail({
  email,
}: {
  email: string;
}) {
  return await sendEmail({
    email,
    subject: 'Your abtme.nyc subscription has been upgraded',
    react: <SubscriptionUpgradedEmail planName="premium" />,
  });
}
