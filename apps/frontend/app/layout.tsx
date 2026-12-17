import './globals.css';
import './react-grid-layout.scss';
import { getSession } from '@/app/lib/auth';
import { PostHogIdentify, PostHogProvider } from '@/app/posthog-provider';
import { ROOT_URL } from '@/lib/root-domain';
import { Toaster } from '@trylinky/ui';
import { Analytics } from '@vercel/analytics/react';
import { Metadata } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import Script from 'next/script';
import { Suspense } from 'react';

const seasonFont = localFont({
  src: './ssn.woff2',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'abtme.nyc - About me, made in New York.',
  description:
    "abtme.nyc is the link-in-bio for New Yorkers. Build your page from blocks - your portfolio, Instagram, Spotify and more - on a .nyc address that says you're from here.",
  metadataBase: new URL(ROOT_URL),
  openGraph: {
    images: [
      {
        url: `${ROOT_URL}/assets/og.png`,
      },
    ],
    type: 'website',
    url: ROOT_URL,
    title: 'abtme.nyc',
    description:
      "abtme.nyc is the link-in-bio for New Yorkers. Build your page from blocks - your portfolio, Instagram, Spotify and more - on a .nyc address that says you're from here.",
    siteName: 'abtme.nyc',
  },
  twitter: {
    card: 'summary_large_image',
    images: `${ROOT_URL}/assets/og.png`,
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

// Session is only needed to identify the user in PostHog. Resolving it in a
// Suspense-wrapped island keeps the (cookie-reading, DB-touching) session
// lookup off the critical path of every route — public pages render their
// shell without waiting for auth.
async function PostHogIdentifyFromSession() {
  const session = await getSession({
    fetchOptions: { headers: await headers() },
  });

  const sessionData = session.data;
  const { user } = sessionData ?? {};

  if (!user) {
    return null;
  }

  return (
    <PostHogIdentify
      userId={user.id}
      organizationId={sessionData?.session.activeOrganizationId ?? ''}
    />
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={seasonFont.className}>
      <head>
        {process.env.NODE_ENV === 'production' && (
          <Script
            src="https://analytics.ahrefs.com/analytics.js"
            data-key="uOVisnglxzaKbI/UovGA7w"
            defer={true}
          />
        )}
      </head>
      <PostHogProvider>
        <body className="bg-stone-50 min-h-screen relative">
          {children}
          <Toaster />
        </body>
        <Suspense fallback={null}>
          <PostHogIdentifyFromSession />
        </Suspense>
      </PostHogProvider>
      <Script
        src="https://aside.so/s.js"
        data-id="5c0xpxpjkfdf"
        strategy="afterInteractive"
      />
      {process.env.VERCEL === '1' && <Analytics />}
    </html>
  );
}
