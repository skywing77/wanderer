/**
 * Pure helpers for the Pathfinder-theme Routes security strip (P4-8).
 *
 * The Routes payload (`Route.mapped_systems`) already carries each hop's raw
 * `security` string (e.g. "0.5", "-0.3") via the existing static-system data
 * fetched for the strip - the same data `getBackgroundClass` uses to color
 * each segment. Average security is therefore computed here purely from that
 * existing field; nothing is fabricated.
 */

export type RouteSecuritySystem = { security?: string | null } | null | undefined;

/**
 * Parses a system's raw `security` string into a finite number.
 * Returns undefined when the value is missing, empty, or not a valid number.
 */
export const parseSystemSecurity = (security: string | null | undefined): number | undefined => {
  if (security === undefined || security === null || security === '') {
    return undefined;
  }

  const parsed = Number.parseFloat(security);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/**
 * Computes the arithmetic mean security of the systems that make up a route strip.
 *
 * Only entries with resolved static data and a parseable `security` value are
 * counted - unresolved (`undefined`) hops are skipped rather than treated as 0,
 * so the average never fabricates a value for data that hasn't loaded yet.
 * Returns undefined when there is nothing to average.
 */
export const getAverageRouteSecurity = (systems: RouteSecuritySystem[] | undefined): number | undefined => {
  if (!systems || systems.length === 0) {
    return undefined;
  }

  const values = systems
    .map(system => (system ? parseSystemSecurity(system.security) : undefined))
    .filter((value): value is number => value !== undefined);

  if (values.length === 0) {
    return undefined;
  }

  const sum = values.reduce((acc, value) => acc + value, 0);
  return sum / values.length;
};

/**
 * Formats an average security value the way Pathfinder displays it
 * (2 decimal places, e.g. "0.45"). Returns an empty string when there is
 * nothing to show, so callers can render it directly without extra branching.
 */
export const formatAverageSecurity = (avg: number | undefined): string => {
  if (avg === undefined || !Number.isFinite(avg)) {
    return '';
  }

  return avg.toFixed(2);
};
