/**
 * User geolocation hook — mirrors the fuelGR GPS strategy:
 * 1. Request foreground permission.
 * 2. Prefer last-known (instant) position.
 * 3. Refine with a balanced-accuracy GPS fix.
 */

import { useCallback, useEffect, useState } from 'react';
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
  const [coords, setCoords] = useState<LatLng>(ATHENS_CENTER);
  const [hasGps, setHasGps] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isLocating, setIsLocating] = useState(true);

  const refresh = useCallback(async () => {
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
