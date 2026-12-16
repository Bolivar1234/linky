import { EditPageSettingsDomain } from '@/app/components/EditPageSettingsDialog/EditPageSettingsDomain';
import { EditPageSettingsGeneral } from '@/app/components/EditPageSettingsDialog/EditPageSettingsGeneralForm';
import { internalApiFetcher } from '@trylinky/common';
import { Page } from '@trylinky/prisma';
import * as Catalyst from '@trylinky/ui/catalyst';
import useSWR, { useSWRConfig } from 'swr';

export function SidebarPageSettings() {
  const { cache } = useSWRConfig();

  const pageId = cache.get('pageId');

  const { data: pageSettings } = useSWR<Partial<Page>>(
    pageId ? `/pages/${pageId}/settings` : null,
    internalApiFetcher
  );

  return (
    <div className="flex w-full flex-col gap-12">
      <EditPageSettingsGeneral
        initialValues={{
          metaTitle: pageSettings?.metaTitle ?? '',
          pageSlug: pageSettings?.slug ?? '',
          published: pageSettings?.publishedAt ? true : false,
        }}
        pageId={pageSettings?.id ?? ''}
      />
      <Catalyst.Divider />
      <EditPageSettingsDomain pageId={pageSettings?.id ?? ''} />
    </div>
  );
}
