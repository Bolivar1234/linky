import { getSession } from '@/app/lib/auth';
import prisma from '@/lib/prisma';
import { resolveEditorEntry } from '@trylinky/common/editor';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function EditorIndex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // `/edit?showBilling=true` (emails, Stripe's cancel_url, getReturnUrl) lands
  // here on its way to the page editor; the query string has to survive both
  // hops or the dialog it asks for never opens.
  const incoming = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        incoming.append(key, item);
      }
    } else if (value !== undefined) {
      incoming.set(key, value);
    }
  }
  const qs = incoming.toString();

  const session = await getSession({
    fetchOptions: { headers: await headers() },
  });
  const { user, session: s } = session?.data ?? {};

  const pages =
    user && s?.activeOrganizationId
      ? await prisma.page.findMany({
          where: {
            organizationId: s.activeOrganizationId,
            deletedAt: null,
          },
          orderBy: { createdAt: 'asc' },
          select: { slug: true },
          take: 1,
        })
      : [];

  // A brand-new account has no page yet: send it to page creation rather
  // than an editor with nothing to load.
  redirect(
    resolveEditorEntry({
      isSignedIn: !!user,
      activeOrganizationId: s?.activeOrganizationId,
      pageSlugs: pages.map((p) => p.slug),
      query: qs,
    })
  );
}
