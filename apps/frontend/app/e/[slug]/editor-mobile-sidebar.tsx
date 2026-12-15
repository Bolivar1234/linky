'use client';

import styles from './station.module.css';
import { PageSwitcher } from '@/app/components/PageSwitcher';
import { TeamSwitcher } from '@/app/components/TeamSwitcher';
import { UserWidget } from '@/app/components/UserWidget';
import { auth } from '@/app/lib/auth';
import { internalApiFetcher } from '@trylinky/common';
import type { Page } from '@trylinky/prisma';
import * as Catalyst from '@trylinky/ui/catalyst';
import { usePathname } from 'next/navigation';
import useSWR from 'swr';

const tabs = (slug: string) => [
  { label: 'Editor', href: `/e/${slug}` },
  { label: 'Themes', href: `/e/${slug}/themes` },
  { label: 'Settings', href: `/e/${slug}/settings` },
  { label: 'Integrations', href: `/e/${slug}/integrations` },
  { label: 'Analytics', href: `/e/${slug}/analytics` },
  { label: 'Forms', href: `/e/${slug}/forms` },
];

export function EditorMobileSidebar({ slug }: { slug: string }) {
  const pathname = usePathname();
  const { data: orgs } = auth.useListOrganizations();
  const { data: teamPages } = useSWR<Partial<Page>[]>(
    '/pages/me',
    internalApiFetcher
  );

  return (
    <Catalyst.Sidebar className={styles.drawer}>
      <Catalyst.SidebarHeader>
        {orgs && orgs.length > 1 && <TeamSwitcher usersOrganizations={orgs} />}
        <PageSwitcher teamPages={teamPages} />
      </Catalyst.SidebarHeader>
      <Catalyst.SidebarBody className={styles.stops + ' bg-[#151515]'}>
        <div className="mb-4 border-t-4 border-white pt-2 text-2xl font-black tracking-tighter text-white">
          abtme<span className="text-[#ffcb05]">.nyc</span>
        </div>
        <Catalyst.SidebarSection>
          {tabs(slug).map((t) => (
            <Catalyst.SidebarItem
              key={t.href}
              href={t.href}
              aria-current={pathname === t.href ? 'page' : undefined}
              current={pathname === t.href}
            >
              <Catalyst.SidebarLabel>{t.label}</Catalyst.SidebarLabel>
            </Catalyst.SidebarItem>
          ))}
        </Catalyst.SidebarSection>
      </Catalyst.SidebarBody>
      <Catalyst.SidebarFooter>
        <UserWidget usersOrganizations={orgs} />
      </Catalyst.SidebarFooter>
    </Catalyst.Sidebar>
  );
}
