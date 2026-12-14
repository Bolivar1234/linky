/**
 * A sponsor is active from `startDate` (inclusive) until `endDate`
 * (exclusive). The service's SQL filter (`startDate <= now AND endDate >
 * now`) must stay in step with this function; the service tests pin both.
 */
export function isSponsorActive(
  sponsor: { startDate: Date; endDate: Date },
  now: Date = new Date()
): boolean {
  const t = now.getTime();
  return sponsor.startDate.getTime() <= t && t < sponsor.endDate.getTime();
}
