import db from '@/lib/db';
import type { NewSponsor, Sponsor } from '@trylinky/db';
import { sponsor } from '@trylinky/db/schema';
import { and, asc, desc, eq, gt, lte } from 'drizzle-orm';

/** Public fields only: what the sponsor strip needs. */
export type PublicSponsor = Pick<
  Sponsor,
  'id' | 'name' | 'logo' | 'link' | 'package'
>;

/** Sponsors whose window contains `now` (see isSponsorActive). */
export async function listActiveSponsors(
  now: Date = new Date()
): Promise<PublicSponsor[]> {
  return db
    .select({
      id: sponsor.id,
      name: sponsor.name,
      logo: sponsor.logo,
      link: sponsor.link,
      package: sponsor.package,
    })
    .from(sponsor)
    .where(and(lte(sponsor.startDate, now), gt(sponsor.endDate, now)))
    .orderBy(asc(sponsor.startDate), asc(sponsor.name));
}

export async function listAllSponsors(): Promise<Sponsor[]> {
  return db.select().from(sponsor).orderBy(desc(sponsor.startDate));
}

export async function createSponsor(
  values: Pick<
    NewSponsor,
    'name' | 'logo' | 'link' | 'package' | 'startDate' | 'endDate'
  >
): Promise<Sponsor> {
  const [row] = await db.insert(sponsor).values(values).returning();
  return row;
}

/** Returns false when no sponsor had that id. */
export async function deleteSponsor(id: string): Promise<boolean> {
  const deleted = await db
    .delete(sponsor)
    .where(eq(sponsor.id, id))
    .returning({ id: sponsor.id });
  return deleted.length > 0;
}
