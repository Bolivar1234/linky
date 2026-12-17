import styles from './station.module.css';
import { RenderPageTheme } from '@/app/[domain]/[slug]/render-page-theme';
import { FreeDowngradeDialog } from '@/app/components/FreeDowngradeDialog';
import { LinkyProviders } from '@/app/components/LinkyProviders';
import { TrialBanner } from '@/app/components/TrialBanner';
import { UpgradeDialogProvider } from '@/app/components/UpgradeDialog';
import { EditModeContextProvider } from '@/app/contexts/Edit';
import { EditorMobileSidebar } from '@/app/e/[slug]/editor-mobile-sidebar';
import { EditorNavbar } from '@/app/e/[slug]/editor-navbar';
import { getEnabledBlocks } from '@/app/lib/actions/blocks';
import { getTeamIntegrations } from '@/app/lib/actions/integrations';
import {
  getPageBlocks,
  getPageIdBySlugOrDomain,
  getPageLayout,
  getPageSettings,
  getPageTheme,
} from '@/app/lib/actions/page-actions';
import { getSession } from '@/app/lib/auth';
import * as Catalyst from '@trylinky/ui/catalyst';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

export default async function EditorLayout(props: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const session = await getSession({
    fetchOptions: { headers: await headers() },
  });

  // Auth gate (Spec §F): signed-out users go to /login, carrying the return
  // path as `redirectTo` (the param name LoginForm already uses).
  if (!session?.data?.user) {
    redirect(`/login?redirectTo=/e/${slug}`);
  }

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN!;
  const page = await getPageIdBySlugOrDomain(slug, rootDomain);
  if (!page) notFound();

  if (session.data.session.activeOrganizationId !== page.organizationId) {
    redirect(`/${slug}`); // logged-in non-owner → public view
  }

  // Owner data (mirrors today's owner branch in app/[domain]/[slug]/layout.tsx)
  // All six reads are independent — fetch them in a single batch.
  const [
    integrations,
    enabledBlocks,
    pageSettings,
    { blocks },
    pageLayout,
    pageTheme,
  ] = await Promise.all([
    getTeamIntegrations(),
    getEnabledBlocks(),
    getPageSettings(page.id),
    getPageBlocks(page.id),
    getPageLayout(page.id),
    getPageTheme(page.id),
  ]);

  const initialData: Record<string, any> = {
    [`/pages/${page.id}/layout`]: pageLayout,
    [`/pages/${page.id}/theme`]: pageTheme,
    [`/integrations/me`]: integrations,
    [`/blocks/enabled-blocks`]: enabledBlocks,
    [`/pages/${page.id}/settings`]: pageSettings,
  };
  if (blocks && blocks.length > 0) {
    blocks.forEach((block: any) => {
      initialData[`/blocks/${block.id}`] = { blockData: block.data };
    });
  }

  return (
    <LinkyProviders
      currentUserIsOwner
      pageId={page.id}
      value={{ fallback: initialData }}
    >
      <UpgradeDialogProvider>
        <EditModeContextProvider>
          <RenderPageTheme pageId={page.id} />
          <FreeDowngradeDialog />
          <div className={styles.shell}>
            <TrialBanner />
            <Catalyst.StackedLayout
              navbar={<EditorNavbar slug={slug} />}
              sidebar={<EditorMobileSidebar slug={slug} />}
            >
              {props.children}
            </Catalyst.StackedLayout>
          </div>
        </EditModeContextProvider>
      </UpgradeDialogProvider>
    </LinkyProviders>
  );
}
