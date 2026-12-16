import { getThemesForOrganization } from './service';
import { theme } from '@trylinky/db/schema';
import { and, eq, type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const findMany = vi.fn();
vi.mock('@/lib/db', () => ({
  default: {
    query: {
      theme: { findMany: (...args: unknown[]) => findMany(...args) },
    },
  },
}));

const dialect = new PgDialect();

function whereSql(call: unknown[]): string {
  const { where } = call[0] as {
    where: (t: typeof theme, ops: { and: typeof and; eq: typeof eq }) => SQL;
  };
  return dialect.sqlToQuery(where(theme, { and, eq })).sql;
}

beforeEach(() => {
  findMany.mockReset();
  findMany.mockResolvedValue([]);
});

describe('getThemesForOrganization', () => {
  it('opts both reads out of the Hyperdrive query cache', async () => {
    await getThemesForOrganization('org-1');

    expect(findMany).toHaveBeenCalledTimes(2);
    for (const call of findMany.mock.calls) {
      expect(whereSql(call)).toContain('now() is not null');
    }
  });

  it('returns default themes first, then the organization themes', async () => {
    findMany
      .mockResolvedValueOnce([{ id: 'custom' }])
      .mockResolvedValueOnce([{ id: 'default' }]);

    await expect(getThemesForOrganization('org-1')).resolves.toEqual([
      { id: 'default' },
      { id: 'custom' },
    ]);
  });
});
