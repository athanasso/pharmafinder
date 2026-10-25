/**
 * PharmaFinder Greece API service — CDN dataset client modeled after fuelGR:
 *
 *   Checks GitHub Release CDN for pharmacies_latest.min.json on startup,
 *   caches nationwide pharmacy registry in AsyncStorage, and performs instant
 *   local Haversine distance and duty-mode filtering without server rate limits.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

import { env } from '@/shared/config/env';
import { calculateHaversineDistance, roundCoord } from '@/shared/lib/geo';

import { MOCK_PHARMACIES } from './mockPharmacies';
import type {
  ApiNearbyItem,
  NearbyPharmaciesParams,
  Pharmacy,
  PharmacyDutyMode,
  PharmacyStatus,
  PharmacyWithDistance,
} from '../model/types';

const CDN_CACHE_KEY = 'pharmafinder_cdn_dataset_v1';
const DATASET_CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

const CACHE_FILE_PATH = FileSystem.cacheDirectory
  ? `${FileSystem.cacheDirectory}pharmafinder_dataset.json`
  : null;

type CachedDatasetPayload = {
  fetchedAt: number;
  pharmacies: Pharmacy[];
};

type RemoteDatasetResponse = {
  updated_at?: string;
  count?: number;
  on_duty_today?: number;
  on_duty_tomorrow?: number;
  pharmacies?: Pharmacy[];
};

let inMemoryDataset: Pharmacy[] | null = null;
let datasetSyncPromise: Promise<Pharmacy[]> | null = null;

async function readDatasetFromDisk(): Promise<CachedDatasetPayload | null> {
  if (!CACHE_FILE_PATH) return null;
  try {
    const info = await FileSystem.getInfoAsync(CACHE_FILE_PATH);
    if (!info.exists) return null;
    const raw = await FileSystem.readAsStringAsync(CACHE_FILE_PATH);
    if (!raw) return null;
    return JSON.parse(raw) as CachedDatasetPayload;
  } catch (err) {
    console.warn('[pharmacyApi] Disk cache read warning:', err);
    return null;
  }
}

async function writeDatasetToDisk(pharmacies: Pharmacy[]): Promise<void> {
  if (!CACHE_FILE_PATH) return;
  try {
    const payload: CachedDatasetPayload = {
      fetchedAt: Date.now(),
      pharmacies,
    };
    await FileSystem.writeAsStringAsync(CACHE_FILE_PATH, JSON.stringify(payload));
  } catch (err) {
    console.warn('[pharmacyApi] Disk cache write warning (non-fatal):', err);
  }
}

function dutyTimeFromMode(mode?: PharmacyDutyMode): PharmacyDutyMode {
  return mode ?? 'now';
}

function formatHours(
  periods: ApiNearbyItem['duty_summary']['periods'],
): string {
  if (!periods?.length) return '—';
  return periods
    .map((p) => {
      const open = p.opens_at?.slice(0, 5) ?? '—';
      const close = p.closes_at?.slice(0, 5) ?? '—';
      return `${open} – ${close}`;
    })
    .join(' · ');
}

function resolveStatus(
  item: ApiNearbyItem,
  mode: PharmacyDutyMode,
): PharmacyStatus {
  if (mode === 'today' || mode === 'tomorrow') return 'scheduled';
  if (item.duty_summary?.is_on_duty === true) return 'open';
  if (item.duty_summary?.is_on_duty === false) return 'closed';
  return 'scheduled';
}

/** Maps a decrypted nearby API item into the app domain model. */
export function mapApiItemToPharmacy(
  item: ApiNearbyItem,
  mode: PharmacyDutyMode,
): Pharmacy | null {
  if (item.latitude == null || item.longitude == null) return null;

  return {
    id: item.public_id || item.handle,
    handle: item.handle,
    name: item.name,
    address: item.address_short,
    city: item.city,
    municipality: item.city,
    postalCode: '',
    phone: item.phone,
    latitude: item.latitude,
    longitude: item.longitude,
    operatingHours: formatHours(item.duty_summary?.periods ?? []),
    status: resolveStatus(item, mode),
    isFrequentDuty: item.is_frequent_duty,
    closesAt: item.duty_summary?.closes_at ?? null,
  };
}

export function enrichWithDistance(
  pharmacies: Pharmacy[],
  origin: { latitude: number; longitude: number },
): PharmacyWithDistance[] {
  return pharmacies
    .map((pharmacy) => ({
      ...pharmacy,
      distanceKm: calculateHaversineDistance(
        origin.latitude,
        origin.longitude,
        pharmacy.latitude,
        pharmacy.longitude,
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Loads the pharmacy registry from memory, local filesystem cache, or GitHub Release CDN.
 */
export async function loadPharmacyDataset(
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<Pharmacy[]> {
  if (inMemoryDataset && !forceRefresh) {
    return inMemoryDataset;
  }

  if (datasetSyncPromise) {
    return datasetSyncPromise;
  }

  datasetSyncPromise = (async () => {
    // Purge legacy AsyncStorage entry to free SQLite database quota
    AsyncStorage.removeItem(CDN_CACHE_KEY).catch(() => {});

    // 1. Check local file cache
    let cachedPayload: CachedDatasetPayload | null = null;
    try {
      cachedPayload = await readDatasetFromDisk();
    } catch {
      // Non-fatal
    }

    if (
      cachedPayload &&
      Array.isArray(cachedPayload.pharmacies) &&
      cachedPayload.pharmacies.length > 0 &&
      Date.now() - cachedPayload.fetchedAt < DATASET_CACHE_TTL_MS &&
      !forceRefresh
    ) {
      inMemoryDataset = cachedPayload.pharmacies;
      return cachedPayload.pharmacies;
    }

    // 2. Fetch fresh dataset from GitHub Release CDN or web static file
    let pharmacies: Pharmacy[];
    try {
      const url =
        typeof window !== 'undefined'
          ? '/pharmacies_latest.min.json'
          : env.cdnDatasetUrl;
      const response = await fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`CDN fetch failed: HTTP ${response.status}`);
      }

      const data = (await response.json()) as RemoteDatasetResponse | Pharmacy[];
      pharmacies = Array.isArray(data)
        ? data
        : Array.isArray(data.pharmacies)
          ? data.pharmacies
          : [];

      if (!pharmacies.length) {
        throw new Error('CDN returned empty pharmacy payload');
      }

      inMemoryDataset = pharmacies;
    } catch (networkErr) {
      if (cachedPayload?.pharmacies?.length) {
        console.warn(
          '[pharmacyApi] CDN unreachable — using disk-cached dataset.',
          networkErr,
        );
        inMemoryDataset = cachedPayload.pharmacies;
        return cachedPayload.pharmacies;
      }

      console.warn(
        '[pharmacyApi] CDN unreachable and no cache — using bundled fallback.',
        networkErr,
      );
      inMemoryDataset = MOCK_PHARMACIES;
      return MOCK_PHARMACIES;
    }

    // 3. Persist to disk cache in background (isolated non-fatal write)
    writeDatasetToDisk(pharmacies).catch((cacheErr) => {
      console.warn('[pharmacyApi] Failed to write disk cache (non-fatal):', cacheErr);
    });

    return pharmacies;
  })().finally(() => {
    datasetSyncPromise = null;
  });

  return datasetSyncPromise;
}

/**
 * Filters the nationwide registry locally by distance, duty mode, and search query.
 */
export function filterPharmaciesLocally(
  all: Pharmacy[],
  params: NearbyPharmaciesParams,
): PharmacyWithDistance[] {
  const mode = dutyTimeFromMode(params.mode);
  const q = (params.query ?? '').trim().toLowerCase();

  return all
    .map((p) => {
      // Calculate Haversine distance
      const distanceKm = calculateHaversineDistance(
        params.lat,
        params.lng,
        p.latitude,
        p.longitude,
      );

      return { ...p, distanceKm };
    })
    .filter((p) => {
      // 1. Radius filter
      if (p.distanceKm > params.radiusKm) {
        return false;
      }

      // 2. Duty mode filter
      if (mode === 'now') {
        const isCurrentlyOpen =
          p.status === 'open' || p.duties?.today?.is_on_duty === true;
        if (!isCurrentlyOpen) return false;
      } else if (mode === 'today') {
        const hasDutyToday =
          p.status === 'open' ||
          p.status === 'scheduled' ||
          p.duties?.today?.is_on_duty === true;
        if (!hasDutyToday) return false;
      } else if (mode === 'tomorrow') {
        const hasDutyTomorrow =
          p.duties?.tomorrow?.is_on_duty === true ||
          p.status === 'scheduled' ||
          p.status === 'closed';
        if (!hasDutyTomorrow) return false;
      }

      // 3. Search query filter
      if (q) {
        const hay = `${p.name} ${p.address} ${p.city} ${p.municipality} ${p.postalCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Fetches nearby on-duty pharmacies: loads nationwide dataset from CDN/cache
 * and applies local Haversine distance and duty filtering.
 */
export async function fetchNearbyPharmacies(
  params: NearbyPharmaciesParams,
  signal?: AbortSignal,
): Promise<PharmacyWithDistance[]> {
  try {
    const dataset = await loadPharmacyDataset(signal);
    return filterPharmaciesLocally(dataset, params);
  } catch (error) {
    console.warn(
      '[pharmacyApi] Local filtering error — returning fallback.',
      error,
    );
    return filterPharmaciesLocally(MOCK_PHARMACIES, params);
  }
}

export const pharmacyQueryKeys = {
  all: ['pharmacies'] as const,
  nearby: (params: NearbyPharmaciesParams) =>
    [
      ...pharmacyQueryKeys.all,
      'nearby',
      roundCoord(params.lat),
      roundCoord(params.lng),
      params.radiusKm,
      dutyTimeFromMode(params.mode),
      (params.query ?? '').trim().toLowerCase(),
    ] as const,
};
