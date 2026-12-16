'use client';

import posthog from 'posthog-js';
import {
  PostHogProvider as OGPostHogProvider,
  usePostHog,
} from 'posthog-js/react';
import { useEffect } from 'react';

if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
    api_host: 'https://eu.i.posthog.com',
    person_profiles: 'identified_only',
  });
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  return <OGPostHogProvider client={posthog}>{children}</OGPostHogProvider>;
}

export function PostHogIdentify({
  userId,
  organizationId,
}: {
  userId: string;
  organizationId: string;
}) {
  const _posthog = usePostHog();

  useEffect(() => {
    if (userId && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
      _posthog?.identify(userId);
      _posthog?.group('team', organizationId);
    }
  }, [_posthog, userId, organizationId]);

  return null;
}
