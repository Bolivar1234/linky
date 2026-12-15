'use client';

import styles from './station.module.css';
import { PageSwitcher } from '@/app/components/PageSwitcher';
import { TeamSwitcher } from '@/app/components/TeamSwitcher';
import { UserWidget } from '@/app/components/UserWidget';
import { useEditModeContext } from '@/app/contexts/Edit';
import { auth } from '@/app/lib/auth';
import {
  ComputerDesktopIcon,
  DevicePhoneMobileIcon,
} from '@heroicons/react/24/outline';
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

export function EditorNavbar({ slug }: { slug: string }) {
  const pathname = usePathname();
  const { data: orgs } = auth.useListOrganizations();
  const { data: teamPages } = useSWR<Partial<Page>[]>(
    '/pages/me',
    internalApiFetcher
  );
  const onBlocks = pathname === `/e/${slug}`;

  return (
    <Catalyst.Navbar className={styles.station} aria-label="Page editor">
      <Catalyst.NavbarSection>
        {orgs && orgs.length > 1 && <TeamSwitcher usersOrganizations={orgs} />}
        <PageSwitcher teamPages={teamPages} />
      </Catalyst.NavbarSection>
      <Catalyst.NavbarDivider className="max-lg:hidden bg-white/40!" />
      <Catalyst.NavbarSection className={`max-lg:hidden ${styles.stops}`}>
        {tabs(slug).map((t) => (
          <Catalyst.NavbarItem
            key={t.href}
            href={t.href}
            aria-current={pathname === t.href ? 'page' : undefined}
            current={pathname === t.href}
          >
            {t.label}
          </Catalyst.NavbarItem>
        ))}
      </Catalyst.NavbarSection>
      <Catalyst.NavbarSpacer />
      <Catalyst.NavbarSection>
        {onBlocks && <ScreenSizeSwitcher className="max-lg:hidden" />}
        <UserWidget usersOrganizations={orgs} />
      </Catalyst.NavbarSection>
    </Catalyst.Navbar>
  );
}

function ScreenSizeSwitcher({ className }: { className?: string }) {
  const { editLayoutMode, setEditLayoutMode } = useEditModeContext();
  const base =
    'inline-flex items-center justify-center rounded-md p-1.5 transition-colors';
  const active = 'bg-[#ffcb05] text-[#151515]';
  const inactive = 'text-white hover:bg-white/15';
  return (
    <span
      id="tour-screen-size-switcher"
      className={`inline-flex items-center gap-0.5 rounded-lg bg-white/10 p-0.5${className ? ` ${className}` : ''}`}
    >
      <button
        type="button"
        aria-label="Desktop preview"
        aria-pressed={editLayoutMode === 'desktop'}
        onClick={() => setEditLayoutMode('desktop')}
        className={`${base} ${editLayoutMode === 'desktop' ? active : inactive}`}
      >
        <ComputerDesktopIcon className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Mobile preview"
        aria-pressed={editLayoutMode === 'mobile'}
        onClick={() => setEditLayoutMode('mobile')}
        className={`${base} ${editLayoutMode === 'mobile' ? active : inactive}`}
      >
        <DevicePhoneMobileIcon className="size-5" />
      </button>
    </span>
  );
}
