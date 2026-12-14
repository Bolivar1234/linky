import { isSponsorActive } from './active-window';
import {
  createSponsor,
  deleteSponsor,
  listActiveSponsors,
  listAllSponsors,
} from './service';
import db from '@/lib/db';
import { sponsor } from '@trylinky/db/schema';
import { inArray } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const suffix = randomUUID().slice(0, 8);
const now = new Date('2026-12-14T12:00:00.000Z');
const day = 24 * 60 * 60 * 1000;
const at = (offsetDays: number) => new Date(now.getTime() + offsetDays * day);

const fixtures = {
  active: { startDate: at(-1), endDate: at(1) },
  past: { startDate: at(-10), endDate: at(-2) },
  future: { startDate: at(2), endDate: at(10) },
  startsNow: { startDate: now, endDate: at(1) },
  endsNow: { startDate: at(-1), endDate: now },
};

const ids: Record<string, string> = {};

beforeAll(async () => {
  for (const [key, window] of Object.entries(fixtures)) {
    const row = await createSponsor({
      name: `Sponsor ${key} ${suffix}`,
      logo: `https://cdn.example.com/${key}.png`,
      link: `https://example.com/${key}`,
      package: 'gold',
      ...window,
    });
    ids[key] = row.id;
  }
});

afterAll(async () => {
  await db.delete(sponsor).where(inArray(sponsor.id, Object.values(ids)));
});

const ours = (rows: { id: string }[]) =>
  rows.map((r) => r.id).filter((id) => Object.values(ids).includes(id));

describe('sponsors service (database)', () => {
  it('createSponsor persists every field and stamps timestamps', async () => {
    const [row] = (await listAllSponsors()).filter((s) => s.id === ids.active);

    expect(row).toMatchObject({
      name: `Sponsor active ${suffix}`,
      logo: 'https://cdn.example.com/active.png',
      link: 'https://example.com/active',
      package: 'gold',
      startDate: fixtures.active.startDate,
      endDate: fixtures.active.endDate,
    });
    expect(row.createdAt).toBeInstanceOf(Date);
    expect(row.updatedAt).toBeInstanceOf(Date);
  });

  it('listActiveSponsors returns only sponsors whose window contains now', async () => {
    const active = ours(await listActiveSponsors(now));

    expect(active.sort()).toEqual([ids.active, ids.startsNow].sort());
  });

  it('agrees with isSponsorActive for every fixture', async () => {
    const active = new Set(ours(await listActiveSponsors(now)));

    for (const [key, window] of Object.entries(fixtures)) {
      expect(active.has(ids[key]), key).toBe(isSponsorActive(window, now));
    }
  });

  it('exposes only public fields', async () => {
    const [row] = (await listActiveSponsors(now)).filter(
      (s) => s.id === ids.active
    );

    expect(Object.keys(row).sort()).toEqual(
      ['id', 'link', 'logo', 'name', 'package'].sort()
    );
  });

  it('deleteSponsor removes the row and reports a missing id', async () => {
    const extra = await createSponsor({
      name: `Sponsor extra ${suffix}`,
      logo: 'https://cdn.example.com/x.png',
      link: 'https://example.com/x',
      package: 'silver',
      startDate: at(-1),
      endDate: at(1),
    });

    expect(await deleteSponsor(extra.id)).toBe(true);
    expect(await deleteSponsor(extra.id)).toBe(false);
    expect(ours(await listAllSponsors())).not.toContain(extra.id);
  });
});
