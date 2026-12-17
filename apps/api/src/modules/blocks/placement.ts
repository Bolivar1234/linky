import { type AnyColumn, sql } from 'drizzle-orm';

// Existing blocks predate the two-step add protocol and remain placed.
export function isPlaced(config: AnyColumn) {
  return sql`(${config}->>'pendingPlacement') is distinct from 'true'`;
}

export function pendingPlacement(block: { config?: unknown }) {
  const config = block.config;
  return (
    !!config &&
    typeof config === 'object' &&
    'pendingPlacement' in config &&
    config.pendingPlacement === true
  );
}

// These templates include demonstration copy, locations, media or third-party
// accounts. Placement alone is not evidence that the creator chose that data.
export const sampleFields = new Map<string, string[]>([
  ['content', ['content']],
  ['header', ['title', 'description']],
  ['stack', ['items']],
  ['image', ['src']],
  ['github-commits-this-month', ['githubUsername']],
  ['spotify-embed', ['spotifyAssetUrl']],
  ['map', ['coords']],
  ['link-box', ['link']],
  ['link-bar', ['links']],
  ['waitlist-email', ['waitlistId']],
]);

// Compare against the registry, not the previous autosave. Changing a title or
// toggling a style must not publish sample copy or a demonstration URL.
export function hasCreatorContent(
  type: string,
  data: unknown,
  defaults: Record<string, unknown>
) {
  if (!data || typeof data !== 'object') return false;
  const values = data as Record<string, unknown>;
  const fields = sampleFields.get(type);
  if (!fields) return false;
  return fields.every((key) => {
    const value = values[key];
    if (value == null || value === '') return false;
    if (Array.isArray(value) && Array.isArray(defaults[key])) {
      const examples = defaults[key] as { link?: string }[];
      return (
        value.length > 0 &&
        !value.some(
          (item) =>
            item?.link && examples.some((example) => example.link === item.link)
        )
      );
    }
    if (type === 'map' && key === 'coords') {
      const coords = value as { long: number; lat: number };
      const example = defaults[key] as { long: number; lat: number };
      return coords.long !== example.long || coords.lat !== example.lat;
    }
    return value !== defaults[key];
  });
}

export function isPublicBlock(config: AnyColumn) {
  return sql`${isPlaced(config)} and (${config}->>'pendingContent') is distinct from 'true'`;
}

export function privateBlock(block: { config?: unknown }) {
  const config = block.config;
  return (
    pendingPlacement(block) ||
    (!!config &&
      typeof config === 'object' &&
      'pendingContent' in config &&
      config.pendingContent === true)
  );
}
