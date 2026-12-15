type TeamLike = { id?: string | null; name?: string | null } | null | undefined;
type UserLike =
  | { name?: string | null; email?: string | null }
  | null
  | undefined;

// UUIDs (Drizzle's default ids) and cuids (Prisma's) — names that are really
// ids, which some organizations were created with.
const ID_LIKE = [
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  /^c[a-z0-9]{20,}$/,
];

function looksLikeId(value: string): boolean {
  return ID_LIKE.some((re) => re.test(value));
}

/**
 * The label shown for a team (organization) in menus. Falls back to the
 * user's name, then their email, when the team has no usable name.
 */
export function getTeamDisplayName(team: TeamLike, user?: UserLike): string {
  const name = team?.name?.trim();
  if (name && name !== team?.id && !looksLikeId(name)) {
    return name;
  }

  return user?.name?.trim() || user?.email?.trim() || 'Personal';
}

/**
 * The name a new organization is created with. A personal organization takes
 * its owner's name, or the part of their email before the @ (magic-link
 * sign-ups have no name), so the team menu shows something recognizable.
 */
export function defaultTeamName({
  type,
  owner,
}: {
  type: 'personal' | 'team';
  owner?: UserLike;
}): string {
  if (type === 'team') {
    return 'My Team';
  }

  const name = owner?.name?.trim();
  if (name) {
    return name;
  }

  const emailLocalPart = owner?.email?.split('@')[0]?.trim();
  return emailLocalPart || 'Personal';
}
