'use client';

import { useUpgradeDialog } from '@/app/components/UpgradeDialog';
import { ROOT_DOMAIN } from '@/lib/root-domain';
import { captureException } from '@sentry/nextjs';
import { InternalApi, internalApiFetcher } from '@trylinky/common';
import { useToast } from '@trylinky/ui';
import * as Catalyst from '@trylinky/ui/catalyst';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import useSWR from 'swr';

type DnsRecord = {
  type: 'CNAME' | 'TXT';
  name: string;
  value: string;
  purpose: 'traffic' | 'ownership' | 'certificate';
};

type DomainState = {
  hostname: string;
  status: 'PENDING' | 'ACTIVE' | 'ERROR' | 'PAUSED';
  hostnameStatus: string | null;
  sslStatus: string | null;
  ownershipVerified: boolean;
  cnameTarget: string | null;
  records: DnsRecord[];
  errors: string[];
  entitled: boolean;
};

type DomainResponse = {
  domain?: DomainState | null;
  error?: { code?: string; message?: string };
};

function StatusRow({
  label,
  ok,
  text,
}: {
  label: string;
  ok: boolean;
  text: string;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-zinc-500">{label}</span>
      <span
        className={
          ok
            ? 'font-medium text-green-600 dark:text-green-500'
            : 'font-medium text-amber-600 dark:text-amber-500'
        }
      >
        {ok ? '✓ ' : '… '}
        {text}
      </span>
    </div>
  );
}

function RecordsTable({ records }: { records: DnsRecord[] }) {
  const copy = (value: string) => {
    void navigator.clipboard?.writeText(value);
  };
  const label = {
    traffic: 'Point your domain',
    ownership: 'Verify ownership',
    certificate: 'Certificate validation',
  } as const;
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-950/10 dark:border-white/10">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-xs text-zinc-500 dark:bg-white/5">
          <tr>
            <th className="px-3 py-2">Type</th>
            <th className="px-3 py-2">Name</th>
            <th className="px-3 py-2">Value</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr
              key={`${r.type}-${r.name}-${r.value}`}
              className="border-t border-zinc-950/10 dark:border-white/10"
            >
              <td className="px-3 py-2 font-mono">{r.type}</td>
              <td
                className="px-3 py-2 font-mono break-all"
                title={label[r.purpose]}
              >
                {r.name}
              </td>
              <td className="px-3 py-2 font-mono break-all">{r.value}</td>
              <td className="px-3 py-2">
                <button
                  type="button"
                  className="text-xs text-zinc-500 underline"
                  onClick={() => copy(r.value)}
                >
                  Copy
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EditPageSettingsDomain({ pageId }: { pageId: string }) {
  const { toast } = useToast();
  const { open } = useUpgradeDialog();
  const [hostname, setHostname] = useState('');
  const [busy, setBusy] = useState(false);

  const key = pageId ? `/pages/${pageId}/domain` : null;
  const { data, mutate } = useSWR<DomainResponse>(key, internalApiFetcher, {
    // Poll while Cloudflare is still validating.
    refreshInterval: (latest) =>
      latest?.domain?.status === 'PENDING' ? 10000 : 0,
  });

  const notConfigured = data?.error?.code === 'NOT_CONFIGURED';
  const domain = data?.domain ?? null;

  const connect = async () => {
    setBusy(true);
    try {
      const res = await InternalApi.post(`/pages/${pageId}/domain`, {
        hostname,
      });
      if (res?.error) {
        if (res.error.code !== 'UPGRADE_REQUIRED') {
          toast({
            variant: 'error',
            title: 'Could not connect domain',
            description: res.error.message,
          });
        }
        return;
      }
      setHostname('');
      await mutate(res, { revalidate: false });
    } catch (error) {
      captureException(error);
      toast({ variant: 'error', title: 'Something went wrong' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await InternalApi.delete(`/pages/${pageId}/domain`);
      if (res?.error) {
        toast({
          variant: 'error',
          title: 'Could not remove domain',
          description: res.error.message,
        });
        return;
      }
      await mutate({ domain: null }, { revalidate: false });
    } catch (error) {
      captureException(error);
      toast({ variant: 'error', title: 'Something went wrong' });
    } finally {
      setBusy(false);
    }
  };

  const traffic = domain?.records.find((r) => r.purpose === 'traffic');
  const extra = domain?.records.filter((r) => r.purpose !== 'traffic') ?? [];

  return (
    <section className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Catalyst.Subheading>Custom domain</Catalyst.Subheading>
        <Catalyst.Text className="mt-1">
          Serve this page from your own domain.
        </Catalyst.Text>
      </div>

      <div className="md:col-span-2">
        {!data ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : notConfigured ? (
          <Catalyst.Text>
            Custom domains are not enabled on this instance.
          </Catalyst.Text>
        ) : !domain ? (
          <div>
            <Catalyst.Input
              value={hostname}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setHostname(e.target.value)
              }
              placeholder="links.yourdomain.com"
              aria-label="Custom domain"
            />
            <Catalyst.Text className="mt-2">
              Use a subdomain like links.yourdomain.com.
            </Catalyst.Text>
            <Catalyst.Button
              type="button"
              className="mt-4"
              disabled={busy || !hostname.trim()}
              onClick={connect}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Connect domain
            </Catalyst.Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="text-sm font-medium">{domain.hostname}</div>

            <div className="flex flex-col gap-1 rounded-lg border border-zinc-950/10 p-3 dark:border-white/10">
              <StatusRow
                label="Domain"
                ok={domain.hostnameStatus === 'active'}
                text={domain.hostnameStatus ?? 'pending'}
              />
              <StatusRow
                label="Ownership verification"
                ok={domain.ownershipVerified}
                text={domain.ownershipVerified ? 'verified' : 'pending'}
              />
              <StatusRow
                label="TLS certificate"
                ok={domain.sslStatus === 'active'}
                text={(domain.sslStatus ?? 'pending').replace(/_/g, ' ')}
              />
            </div>

            {domain.status === 'PAUSED' && (
              <Catalyst.Text>
                Paused on Free. Visitors are sent to the {ROOT_DOMAIN} link.{' '}
                <button
                  type="button"
                  className="underline"
                  onClick={() => open('customDomain', 'settings-custom-domain')}
                >
                  Upgrade
                </button>
              </Catalyst.Text>
            )}

            {domain.status !== 'ACTIVE' && domain.status !== 'PAUSED' && (
              <div>
                <Catalyst.Text>
                  At your DNS provider, create a CNAME record pointing{' '}
                  <strong>{domain.hostname}</strong> to{' '}
                  <code className="font-mono">
                    {traffic?.value ?? domain.cnameTarget}
                  </code>
                  . DNS changes can take up to an hour.
                </Catalyst.Text>
                {domain.records.length > 0 && (
                  <RecordsTable
                    records={traffic ? [traffic, ...extra] : domain.records}
                  />
                )}
              </div>
            )}

            {domain.status === 'ACTIVE' && (
              <Catalyst.Text>
                Live at{' '}
                <a
                  className="underline"
                  href={`https://${domain.hostname}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  https://{domain.hostname}
                </a>
              </Catalyst.Text>
            )}

            {domain.status === 'ERROR' && (
              <Catalyst.ErrorMessage>
                {domain.errors[0] ??
                  'We could not verify this domain. Remove it and try again.'}
              </Catalyst.ErrorMessage>
            )}

            <div>
              <Catalyst.Button
                type="button"
                outline
                disabled={busy}
                onClick={remove}
              >
                Remove domain
              </Catalyst.Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
