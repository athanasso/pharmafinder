/**
 * User geolocation hook — mirrors the fuelGR GPS strategy:
 * 1. Request foreground permission.
 * 2. Prefer last-known (instant) position.
 * 3. Refine with a balanced-accuracy GPS fix.
 */

import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';

import { ATHENS_CENTER } from '@/shared/config/constants';
import type { LatLng } from '@/shared/lib/geo';

export type UserLocationState = {
  coords: LatLng;
  hasGps: boolean;
  permissionDenied: boolean;
  isLocating: boolean;
  refresh: () => Promise<void>;
};

export function useUserLocation(): UserLocationState {
  const isDemo =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    typeof window.location?.search === 'string' &&
    new URLSearchParams(window.location.search).has('demo');

  const [coords, setCoords] = useState<LatLng>(ATHENS_CENTER);
  const [hasGps, setHasGps] = useState(isDemo || Platform.OS === 'web');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isLocating, setIsLocating] = useState(!isDemo && Platform.OS !== 'web');

  const refresh = useCallback(async () => {
    if (isDemo) {
      setCoords(ATHENS_CENTER);
      setHasGps(true);
      setIsLocating(false);
      return;
    }
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        setHasGps(false);
        return;
      }

      setPermissionDenied(false);

      // Fast cached location first (instant on Android).
      const lastKnown = await Location.getLastKnownPositionAsync().catch(
        () => null,
      );
      if (lastKnown?.coords) {
        const quick: LatLng = {
          latitude: lastKnown.coords.latitude,
          longitude: lastKnown.coords.longitude,
        };
        setCoords(quick);
        setHasGps(true);
      }

      // Accurate GPS fix.
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      setHasGps(true);
    } catch (error) {
      console.warn('[useUserLocation] GPS error:', error);
    } finally {
      setIsLocating(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    coords,
    hasGps,
    permissionDenied,
    isLocating,
    refresh,
  };
}
