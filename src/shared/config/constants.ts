/**
 * Shared application constants for PharmaFinder Greece.
 */

/** Athens city centre — used as a safe default when GPS is unavailable. */
export const ATHENS_CENTER = {
  latitude: 37.9838,
  longitude: 23.7275,
} as const;

/** Default geospatial search radius in kilometres (matches pharmafinder.app). */
export const DEFAULT_RADIUS_KM = 5;

/** Supported radius steps used by pharmafinder.app. */
export const RADIUS_STEPS_KM = [2, 5, 10, 20] as const;

/** Brand accent used across map pins and chrome (matches Tailwind `brand`). */
export const BRAND_COLOR = '#0D9488';
