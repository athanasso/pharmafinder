/**
 * Global UI / filter state (Zustand).
 * Duty modes mirror pharmafinder.app: now / today / tomorrow.
 * Radius is hydrated from / persisted to AsyncStorage.
 */

import { create } from 'zustand';

import type { PharmacyDutyMode, PharmacyWithDistance } from '@/entities/pharmacy';
import { DEFAULT_RADIUS_KM } from '@/shared/config/constants';
import type { LatLng } from '@/shared/lib/geo';
import { loadRadiusPref, saveRadiusPref, loadMapLookPref, saveMapLookPref, type MapLookKey } from '@/shared/lib/userPrefs';

type FiltersState = {
  dutyMode: PharmacyDutyMode;
  radiusKm: number;
  prefsReady: boolean;
  searchQuery: string;
  searchCenter: LatLng | null;
  selectedPharmacy: PharmacyWithDistance | null;
  /** Collapsed / expanded map list sheet. */
  listSheetExpanded: boolean;
  mapLook: MapLookKey;

  hydratePrefs: () => Promise<void>;
  setDutyMode: (mode: PharmacyDutyMode) => void;
  setRadiusKm: (km: number) => void;
  setSearchQuery: (query: string) => void;
  setSearchCenter: (center: LatLng | null) => void;
  selectPharmacy: (pharmacy: PharmacyWithDistance | null) => void;
  setListSheetExpanded: (expanded: boolean) => void;
  setMapLook: (look: MapLookKey) => void;
};

export const useFiltersStore = create<FiltersState>((set, get) => ({
  dutyMode: 'now',
  radiusKm: DEFAULT_RADIUS_KM,
  prefsReady: false,
  searchQuery: '',
  searchCenter: null,
  selectedPharmacy: null,
  listSheetExpanded: false,
  mapLook: 'standard',

  hydratePrefs: async () => {
    if (get().prefsReady) return;
    const [radiusKm, mapLook] = await Promise.all([
      loadRadiusPref(DEFAULT_RADIUS_KM),
      loadMapLookPref(),
    ]);
    set({ radiusKm, mapLook, prefsReady: true });
  },

  setDutyMode: (dutyMode) => set({ dutyMode }),

  setRadiusKm: (radiusKm) => {
    set({ radiusKm });
    void saveRadiusPref(radiusKm);
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSearchCenter: (searchCenter) => set({ searchCenter }),
  selectPharmacy: (selectedPharmacy) =>
    set({
      selectedPharmacy,
      // Detail card takes focus — collapse the list sheet.
      listSheetExpanded: selectedPharmacy ? false : get().listSheetExpanded,
    }),
  setListSheetExpanded: (listSheetExpanded) => set({ listSheetExpanded }),
  setMapLook: (mapLook) => {
    set({ mapLook });
    void saveMapLookPref(mapLook);
  },
}));
