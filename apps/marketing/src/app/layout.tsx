import './globals.css';
import MarketingFooter from '@/components/marketing-footer';
import MarketingNavigation from '@/components/marketing-navigation';
import { SITE_DESCRIPTION } from '@/lib/seo-metadata';
import {
  buildOrganizationSchema,
  buildWebSiteSchema,
  serializeJsonLd,
} from '@trylinky/seo';
import { Analytics } from '@vercel/analytics/react';
import { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import { ReactNode } from 'react';

const seasonFont = localFont({
  src: './ssn.woff2',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'abtme.nyc - About me, made in New York.',
  description: SITE_DESCRIPTION,
  metadataBase: new URL('https://abtme.nyc'),
  openGraph: {
    images: [
      {
        url: 'https://abtme.nyc/assets/og.png',
      },
    ],
    type: 'website',
    title: 'abtme.nyc',
    description: SITE_DESCRIPTION,
    siteName: 'abtme.nyc',
  },
  twitter: {
    card: 'summary_large_image',
    images: 'https://abtme.nyc/assets/og.png',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(
              buildOrganizationSchema({
                name: 'abtme.nyc',
                url: 'https://abtme.nyc',
                logo: 'https://abtme.nyc/assets/logo.png',
                description:
                  'abtme.nyc is a link-in-bio and one-page website builder for New Yorkers: live content blocks, custom themes and your own .nyc domain.',
                sameAs: ['https://github.com/Bolivar1234/linky'],
              })
            ),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(
              buildWebSiteSchema({
                name: 'abtme.nyc',
                url: 'https://abtme.nyc',
              })
            ),
          }}
        />
      </head>
      <body className="min-h-screen antialiased bg-[#FBFAF7]">
        <MarketingNavigation />
        <main className="min-h-full">{children}</main>
        <MarketingFooter />

        <Script
          src="https://aside.so/s.js"
          data-id="5c0xpxpjkfdf"
          strategy="afterInteractive"
        />
      </body>

      {process.env.VERCEL === '1' && <Analytics />}
    </html>
  );
}
