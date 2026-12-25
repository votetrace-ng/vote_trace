/**
 * Seasonal holiday theme window for VoteTrace Nigeria.
 * Automatically active through January 2, 2027 (23:59:59 WAT) and reverts
 * automatically to standard civic branding on January 3, 2027 (00:00 WAT).
 */
export const HOLIDAY_SEASON_END_MS = Date.parse("2027-01-03T00:00:00+01:00");

export function isHolidaySeason(nowMs: number = Date.now()): boolean {
  return nowMs < HOLIDAY_SEASON_END_MS;
}
