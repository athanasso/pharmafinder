/**
 * User preference persistence (radius, locale).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_RADIUS_KM,
  RADIUS_STEPS_KM,
} from '@/shared/config/constants';
import {
  getDeviceLocale,
  type AppLocale,
} from '@/shared/i18n/translations';

const KEY_RADIUS = 'pharmafinder_pref_radius_km_v1';
const KEY_LOCALE = 'pharmafinder_pref_locale_v1';
const KEY_THEME = 'pharmafinder_pref_theme_v1';

export type ThemeMode = 'system' | 'dark' | 'light';

function snapRadius(km: number): number {
  let best: number = RADIUS_STEPS_KM[0];
  let bestDist = Math.abs(km - best);
  for (let i = 1; i < RADIUS_STEPS_KM.length; i++) {
    const step = RADIUS_STEPS_KM[i];
    const d = Math.abs(km - step);
    if (d < bestDist) {
      best = step;
      bestDist = d;
    }
  }
  return best;
}

export async function loadRadiusPref(
  fallback = DEFAULT_RADIUS_KM,
): Promise<number> {
  try {
    const v = await AsyncStorage.getItem(KEY_RADIUS);
    if (v) {
      const n = Number(v);
      if (!Number.isNaN(n) && n > 0) return snapRadius(n);
    }
  } catch {
    // ignore
  }
  return snapRadius(fallback);
}

export async function saveRadiusPref(radiusKm: number): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_RADIUS, String(snapRadius(radiusKm)));
  } catch {
    // ignore
  }
}

export async function loadLocalePref(): Promise<AppLocale> {
  try {
    const v = await AsyncStorage.getItem(KEY_LOCALE);
    if (v === 'el' || v === 'en') return v;
  } catch {
    // ignore
  }
  return getDeviceLocale();
}

export async function saveLocalePref(locale: AppLocale): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_LOCALE, locale);
  } catch {
    // ignore
  }
}

export async function loadThemePref(): Promise<ThemeMode> {
  try {
    const v = await AsyncStorage.getItem(KEY_THEME);
    if (v === 'system' || v === 'dark' || v === 'light') return v;
  } catch {
    // ignore
  }
  return 'system';
}

export async function saveThemePref(mode: ThemeMode): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_THEME, mode);
  } catch {
    // ignore
  }
}

export type MapLookKey = 'standard' | 'gta6';
const KEY_MAP_LOOK = 'pharmafinder_pref_map_look_v1';

export async function loadMapLookPref(): Promise<MapLookKey> {
  try {
    const v = await AsyncStorage.getItem(KEY_MAP_LOOK);
    if (v === 'standard' || v === 'gta6') return v;
  } catch {
    // ignore
  }
  return 'standard';
}

export async function saveMapLookPref(look: MapLookKey): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_MAP_LOOK, look);
  } catch {
    // ignore
  }
}
