/**
 * Environment-backed configuration.
 * Secrets and keys live in `.env` only — never hardcode them in source.
 */

export const env = {
  /** PharmaFinder BFF proxy base, e.g. https://www.pharmafinder.app/api/proxy */
  apiBaseUrl:
    process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ??
    'https://www.pharmafinder.app/api/proxy',
  cdnDatasetUrl:
    process.env.EXPO_PUBLIC_PHARMACIES_CDN_URL ??
    'https://github.com/athanasso/pharmafinder-scraper/releases/latest/download/pharmacies_latest.min.json',
  mapTilerApiKey: process.env.EXPO_PUBLIC_MAPTILER_API_KEY ?? '',
  encryptionSecret: process.env.EXPO_PUBLIC_ENCRYPTION_SECRET ?? '',
  encryptionSalt: process.env.EXPO_PUBLIC_ENCRYPTION_SALT ?? '',
} as const;
