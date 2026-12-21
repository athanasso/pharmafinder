/**
 * React Query hooks for pharmacy data fetching & caching.
 */

import { useQuery } from '@tanstack/react-query';

import {
  fetchNearbyPharmacies,
  pharmacyQueryKeys,
} from '../api/pharmacyApi';
import type { NearbyPharmaciesParams } from '../model/types';

/**
 * Loads nearby pharmacies for a given lat/lng/radius/mode/query combo.
 *
 * Cache policy:
 * - `staleTime` 2 min — pharmacies change slowly within a duty window.
 * - `gcTime` 30 min — keeps prior map regions warm while panning.
 */
export function useNearbyPharmacies(
  params: NearbyPharmaciesParams | null,
  enabled = true,
) {
  return useQuery({
    queryKey: params
      ? pharmacyQueryKeys.nearby(params)
      : pharmacyQueryKeys.all,
    queryFn: ({ signal }) => {
      if (!params) {
        return Promise.resolve([]);
      }
      return fetchNearbyPharmacies(params, signal);
    },
    enabled: Boolean(params) && enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 2,
    refetchOnWindowFocus: false,
  });
}
