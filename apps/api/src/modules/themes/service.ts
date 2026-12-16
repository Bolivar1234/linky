import db from '@/lib/db';
import { freshRead } from '@/lib/db-predicates';

const themeFields = {
  id: true,
  isDefault: true,
  name: true,
  font: true,
  backgroundImage: true,
  colorBgBase: true,
  colorBgPrimary: true,
  colorBgSecondary: true,
  colorBorderPrimary: true,
  colorLabelPrimary: true,
  colorLabelSecondary: true,
  colorLabelTertiary: true,
  colorTitlePrimary: true,
  colorTitleSecondary: true,
} as const;

// Both reads use freshRead(): the editor re-fetches this list right after
// creating/updating a theme, and Hyperdrive's query cache (not invalidated
// by writes) would otherwise hand back the pre-save rows for ~75s.
export async function getThemesForOrganization(orgId: string) {
  const themes = await db.query.theme.findMany({
    where: (t, { and, eq }) =>
      and(eq(t.organizationId, orgId), eq(t.isDefault, false), freshRead()),
    columns: themeFields,
  });

  const defaultThemes = await db.query.theme.findMany({
    where: (t, { and, eq }) => and(eq(t.isDefault, true), freshRead()),
    columns: themeFields,
  });

  return [...defaultThemes, ...themes];
}
