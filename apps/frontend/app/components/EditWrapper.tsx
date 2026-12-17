'use client';

import { PageConfig } from '@/app/[domain]/[slug]/grid';
import { useEditModeContext } from '@/app/contexts/Edit';
import { CoreBlock } from '@/components/CoreBlock';
import { enableDragDropTouch } from '@/lib/polyfills/drag-drop-touch.esm.min.js';
import { captureException } from '@sentry/nextjs';
import { InternalApi, internalApiFetcher } from '@trylinky/common';
import { uniqueById } from '@trylinky/common/editor';
import { Skeleton, useToast, cn } from '@trylinky/ui';
import { useParams, useRouter } from 'next/navigation';
import {
  Children,
  ReactElement,
  ReactNode,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Layout,
  Layouts,
  Responsive,
  ResponsiveProps,
  WidthProvider,
} from 'react-grid-layout';
import useSWR, { useSWRConfig } from 'swr';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  children: ReactNode[];
  layoutProps: ResponsiveProps;
}

// Enable touch support for drag and drop
enableDragDropTouch();
export function EditWrapper({ children, layoutProps }: Props) {
  const { draggingItem, editLayoutMode, nextToAddBlock, setNextToAddBlock } =
    useEditModeContext();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();

  const { cache, mutate } = useSWRConfig();

  const pageId = cache.get(`pageId`);

  const { data: layout, mutate: mutateLayout } = useSWR<PageConfig>(
    `/pages/${pageId}/layout`,
    internalApiFetcher
  );

  const ResponsiveReactGridLayout = useMemo(
    () => WidthProvider(Responsive),
    []
  );

  // Skeletons for blocks that have been dropped but whose real React
  // element hasn't yet arrived from the server (post `router.refresh`).
  // Stored separately from `useOptimistic` so the skeleton survives until
  // the real block lands in `children`, instead of vanishing the moment
  // the transition resolves.
  const [pendingAdds, setPendingAdds] = useState<Map<string, ReactElement>>(
    () => new Map()
  );

  // Drop a pending skeleton as soon as the real block appears in children.
  useEffect(() => {
    if (pendingAdds.size === 0) return;
    const childKeys = new Set<string>();
    Children.forEach(children, (child) => {
      if (isValidElement(child) && child.key != null) {
        childKeys.add(String(child.key));
      }
    });
    let changed = false;
    const next = new Map(pendingAdds);
    for (const key of pendingAdds.keys()) {
      if (childKeys.has(key)) {
        next.delete(key);
        changed = true;
      }
    }
    if (changed) setPendingAdds(next);
  }, [children, pendingAdds]);

  // Block handleLayoutChange while a drop is in flight so its debounced
  // POST can't race with the drop's authoritative POST and persist a
  // half-baked layout.
  const dropInFlightRef = useRef(false);

  useEffect(() => {
    if (nextToAddBlock && layout && pageId && !dropInFlightRef.current) {
      setNextToAddBlock(undefined);
      handleAddNewBlock([], nextToAddBlock, null, true);
    }
    // handleAddNewBlock is intentionally omitted: it is redefined on every
    // render, so depending on it would re-run this effect - and add the block
    // again - on renders where nextToAddBlock has not changed. This should
    // fire only when a new block is queued.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextToAddBlock, layout, pageId]);

  // Every save failure ends here, so none of them can be silent: the user
  // gets a toast and the console gets the status for debugging.
  const reportSaveFailure = (
    action: string,
    error: { message?: string; status?: number; code?: string } | undefined
  ) => {
    console.error(
      `[editor] ${action} failed` +
        (error?.status !== undefined ? ` (HTTP ${error.status})` : ''),
      error
    );
    // 402 UPGRADE_REQUIRED opens the UpgradeDialog via InternalApi's
    // listener; don't stack a toast on top of it.
    if (error?.code === 'UPGRADE_REQUIRED') return;
    toast({
      variant: 'error',
      title:
        error?.code === 'BLOCK_ADD_UNCONFIRMED'
          ? "We couldn't confirm the new block"
          : "Your change wasn't saved",
      description: error?.message ?? 'Please try again.',
    });
  };

  const removePendingAdd = (id: string) => {
    setPendingAdds((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  };

  const handleAddNewBlock = async (
    _newLayout: Layout[],
    layoutItem: any,
    _event: Event | null,
    isMobile?: boolean
  ) => {
    if (!layout || !pageId || !Array.isArray(layout.sm)) {
      reportSaveFailure('Adding a block', {
        message:
          'The editor has not finished loading this page. Refresh and try again.',
      });
      return;
    }
    if (dropInFlightRef.current) {
      toast({
        variant: 'error',
        title: 'Please wait for the previous block to save.',
      });
      return;
    }

    const newItemId = uuidv4();
    const blockType = isMobile ? layoutItem.type : draggingItem.type;

    const newItemConfig: Layout = {
      h: isMobile ? layoutItem.h : draggingItem.h,
      i: newItemId,
      w: isMobile ? layoutItem.w : draggingItem.w,
      x: isMobile ? 0 : layoutItem.x,
      y: isMobile ? 0 : layoutItem.y - 1,
      minW: 4,
      minH: 2,
    };

    // Build the post-add layout for both breakpoints up front so the
    // server save and the optimistic cache stay in lockstep.
    const layoutWithNewBlock = {
      sm: [...layout.sm, newItemConfig],
      xxs: [...layout.xxs, newItemConfig],
    };

    // Cancel any pending resize-debounce save — the drop save below is
    // authoritative for the layout while the drop is in flight.
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    dropInFlightRef.current = true;

    // Optimistically place the block in the SWR cache so the grid renders
    // it immediately at the dropped position.
    mutateLayout(layoutWithNewBlock, { revalidate: false });

    const skeleton = (
      <div key={newItemId} data-grid={newItemConfig} className="w-full h-14">
        <CoreBlock
          blockId={newItemId}
          blockType="default"
          pageId="tmp-unknown"
          isEditable={false}
        >
          <div className="flex items-center space-x-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[150px]" />
              <Skeleton className="h-4 w-[100px]" />
            </div>
          </div>
        </CoreBlock>
      </div>
    );

    setPendingAdds((prev) => {
      const next = new Map(prev);
      next.set(newItemId, skeleton);
      return next;
    });

    try {
      const blockResponse = await InternalApi.addBlock(String(pageId), {
        block: { id: newItemId, type: blockType },
        pageSlug: params.slug,
      });

      if (
        blockResponse?.error ||
        blockResponse?.data?.block?.id !== newItemId
      ) {
        reportSaveFailure(
          'Adding a block',
          blockResponse?.error ?? {
            message: 'Could not save the block. Please try again.',
          }
        );
        // Roll back optimistic state so the ghost block doesn't linger.
        mutateLayout(layout, { revalidate: false });
        removePendingAdd(newItemId);
        return;
      }

      // Persist the layout with the new block BEFORE router.refresh() so
      // the server-rendered children and the saved layout agree about
      // which blocks exist on this page.
      const layoutResponse = await InternalApi.post(`/pages/${pageId}/layout`, {
        newLayout: layoutWithNewBlock,
      });

      if (
        layoutResponse?.error ||
        !layoutResponse?.sm?.some((item: Layout) => item.i === newItemId) ||
        !layoutResponse?.xxs?.some((item: Layout) => item.i === newItemId)
      ) {
        reportSaveFailure(
          'Saving the layout',
          layoutResponse?.error ?? {
            message:
              'Could not confirm the block position. Check the refreshed page before trying again.',
          }
        );
        // The block row exists but the saved layout doesn't reference it, so
        // it won't render after a reload. Roll back to the pre-drop layout so
        // the editor shows what is actually saved.
        mutateLayout(layout, { revalidate: false });
        removePendingAdd(newItemId);
        void mutateLayout();
        router.refresh();
        return;
      }

      mutateLayout(
        (current) => ({
          sm: layoutResponse.sm ?? current?.sm ?? layoutWithNewBlock.sm,
          xxs: layoutResponse.xxs ?? current?.xxs ?? layoutWithNewBlock.xxs,
        }),
        { revalidate: false }
      );

      void mutate(`/pages/${pageId}/blocks`);
      if (blockResponse.data.block.config?.pendingContent) {
        toast({
          title: 'Only visible in the editor',
          description:
            'Replace the sample content to show this block on your public page.',
        });
      }
      router.refresh();
    } catch (error) {
      captureException(error);
      reportSaveFailure('Adding a block', {
        message: "We couldn't add that block",
      });
      mutateLayout(layout, { revalidate: false });
      removePendingAdd(newItemId);
    } finally {
      dropInFlightRef.current = false;
    }
  };

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const handleLayoutChange = (
    newLayout: Layout[],
    _currentLayouts: Layouts
  ) => {
    if (newLayout.length === 0 || !layout) return;
    if (newLayout.some((block) => block.i === 'tmp-block')) return;
    // While a drop is mid-flight, handleAddNewBlock owns the layout save.
    // Skipping here prevents a stale-closure POST from clobbering it.
    if (dropInFlightRef.current) return;

    const sortAndNormalizeLayout = (layout: Layout[]) => {
      return [...layout]
        .sort((a, b) => a.i.localeCompare(b.i))
        .map((obj) =>
          Object.keys(obj)
            .sort()
            .reduce((result: Layout, key: string) => {
              // @ts-ignore
              result[key] = obj[key];
              return result;
            }, {} as Layout)
        );
    };

    const sortedNewLayout = JSON.stringify(sortAndNormalizeLayout(newLayout));
    const sortedLayout = JSON.stringify(
      sortAndNormalizeLayout(
        editLayoutMode === 'mobile' ? layout.xxs : layout.sm
      )
    );

    if (sortedNewLayout === sortedLayout) return;

    const nextLayout = {
      xxs: editLayoutMode === 'mobile' ? newLayout : layout.xxs,
      sm: editLayoutMode === 'desktop' ? newLayout : layout.sm,
    };

    if (newLayout.length !== (layout.xxs.length || layout.sm.length)) {
      const difference = newLayout.filter((item) => {
        if (editLayoutMode === 'mobile') {
          return !layout.xxs.some((item2) => item2.i === item.i);
        }
        return !layout.sm.some((item2) => item2.i === item.i);
      });

      if (difference.length === 1) {
        if (editLayoutMode === 'mobile') {
          nextLayout.sm.push(difference[0]);
        } else {
          nextLayout.xxs.push(difference[0]);
        }
      }
    }

    // Update the cache immediately so react-grid-layout keeps the user's
    // new positions on the next render and doesn't snap back while we wait
    // to save.
    mutateLayout(nextLayout, { revalidate: false });

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        const response = await InternalApi.post(`/pages/${pageId}/layout`, {
          newLayout: nextLayout,
        });

        if (
          response?.error ||
          !Array.isArray(response?.sm) ||
          !Array.isArray(response?.xxs)
        ) {
          reportSaveFailure(
            'Saving the layout',
            response?.error ?? {
              message: 'Could not save the layout. Please try again.',
            }
          );
          // Snap back to the last saved layout, so the editor doesn't show
          // positions that will be gone on reload.
          mutateLayout(layout, { revalidate: false });
          void mutateLayout();
          return;
        }

        // Reconcile with the server's canonical layout, but keep the
        // existing values if the response is missing them so we don't
        // clobber the optimistic update with undefined.
        mutateLayout(
          (current) => ({
            sm: response.sm ?? current?.sm ?? nextLayout.sm,
            xxs: response.xxs ?? current?.xxs ?? nextLayout.xxs,
          }),
          { revalidate: false }
        );
      } catch (error) {
        captureException(error);
        reportSaveFailure('Saving the layout', {
          message: "We couldn't update your page layout",
        });
        mutateLayout(layout, { revalidate: false });
      }
    }, 500);
  };

  const editableLayoutProps: ResponsiveProps = {
    ...layoutProps,
    onDrop: handleAddNewBlock,
    onLayoutChange: handleLayoutChange,
    droppingItem: draggingItem,
    draggableCancel: '.noDrag',
    useCSSTransforms: true,
    resizeHandles: ['se'],
  };

  // One entry and one element per block id: a duplicated layout entry or a
  // skeleton that outlived its real block must not hand the grid duplicate
  // keys (LINKY-14).
  const smLayout = uniqueById(layout?.sm ?? [], (item) => item.i);
  const xxsLayout = uniqueById(layout?.xxs ?? [], (item) => item.i);
  // Keys are kept as-is (no Children.toArray re-keying): the grid matches
  // each child to its layout entry by key.
  const gridChildren = uniqueById(
    [...children, ...pendingAdds.values()],
    (child) =>
      isValidElement(child) && child.key != null ? String(child.key) : null
  );

  return (
    <>
      <div
        className={cn(
          'min-h-screen bg-black/0 transition-colors hover:bg-black/5 w-full mx-auto pb-24 md:pb-0',
          editLayoutMode === 'mobile' ? 'max-w-[400px]' : 'max-w-[624px]'
        )}
      >
        <ResponsiveReactGridLayout
          {...editableLayoutProps}
          className="overflow-auto! w-full min-h-screen"
          layouts={{
            lg: smLayout,
            md: smLayout,
            sm: smLayout,
            xs: smLayout,
            xxs: xxsLayout,
          }}
        >
          {gridChildren}
        </ResponsiveReactGridLayout>
      </div>
    </>
  );
}
