'use client';

import { internalApiFetcher, type Entitlements } from '@trylinky/common';
import useSWR from 'swr';

export function useEntitlements() {
  const { data, isLoading, error, mutate } = useSWR<Entitlements>(
    '/billing/entitlements',
    internalApiFetcher
  );

  return { entitlements: data, isLoading, error, mutate };
}
