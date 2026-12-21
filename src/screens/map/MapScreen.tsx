/**
 * Map Screen — primary PharmaFinder experience.
 *
 * Flow (mirrors fuelGR/index.tsx):
 * 1. Request GPS via expo-location (last-known → balanced fix).
 * 2. Sync search centre into Zustand.
 * 3. Fetch nearby pharmacies with React Query.
 * 4. Render MapLibre pins + bottom-sheet list + detail callout.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Navigation, Layers } from 'lucide-react-native';

import { useNearbyPharmacies } from '@/entities/pharmacy';
import { useFiltersStore } from '@/features/filters/model/filtersStore';
import { useUserLocation } from '@/features/map/model/useUserLocation';
import { PharmacyListSheet } from '@/features/map/ui/PharmacyListSheet';
import {
  PharmaMap,
  type PharmaMapRef,
} from '@/features/map/ui/PharmaMap';
import { MapLayersModal } from '@/features/map/ui/MapLayersModal';
import { PharmacyDetailCard } from '@/features/pharmacy-details/ui/PharmacyDetailCard';
import { LanguageToggle } from '@/features/search/ui/LanguageToggle';
import { RadiusChips } from '@/features/search/ui/RadiusChips';
import { SearchFilterBar } from '@/features/search/ui/SearchFilterBar';
import { ThemeToggle } from '@/features/search/ui/ThemeToggle';
import { BRAND_COLOR } from '@/shared/config/constants';
import { useI18n } from '@/shared/i18n/I18nProvider';
import { calculateHaversineDistance } from '@/shared/lib/geo';
import { useTheme } from '@/shared/theme/ThemeContext';

export function MapScreen() {
  const { height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { isDark, colors } = useTheme();
  const mapRef = useRef<PharmaMapRef>(null);
  const skipRegionUntilRef = useRef(0);

  const [layersModalVisible, setLayersModalVisible] = useState(false);

  const {
    dutyMode,
    radiusKm,
    searchQuery,
    searchCenter,
    selectedPharmacy,
    listSheetExpanded,
    mapLook,
    setDutyMode,
    setRadiusKm,
    setSearchQuery,
    setSearchCenter,
    selectPharmacy,
    setListSheetExpanded,
    hydratePrefs,
  } = useFiltersStore();

  const { coords, hasGps, permissionDenied, isLocating, refresh } =
    useUserLocation();

  useEffect(() => {
    void hydratePrefs();
  }, [hydratePrefs]);

  useEffect(() => {
    if (!hasGps) return;
    setSearchCenter(coords);
    skipRegionUntilRef.current = Date.now() + 1500;
    mapRef.current?.centerOnLocation(coords.latitude, coords.longitude, 14);
  }, [hasGps, coords, setSearchCenter]);

  const queryParams = useMemo(() => {
    const center = searchCenter ?? coords;
    return {
      lat: center.latitude,
      lng: center.longitude,
      radiusKm,
      mode: dutyMode,
      query: searchQuery.trim() || undefined,
    };
  }, [searchCenter, coords, radiusKm, dutyMode, searchQuery]);

  const {
    data: pharmacies = [],
    isLoading,
    isFetching,
    isError,
    error,
  } = useNearbyPharmacies(queryParams, !isLocating);

  const handleRegionChange = useCallback(
    (region: { latitude: number; longitude: number; zoom: number }) => {
      if (Date.now() < skipRegionUntilRef.current) return;

      const prev = searchCenter ?? coords;
      const movedKm = calculateHaversineDistance(
        prev.latitude,
        prev.longitude,
        region.latitude,
        region.longitude,
      );
      if (movedKm < 0.15) return;

      setSearchCenter({
        latitude: region.latitude,
        longitude: region.longitude,
      });
    },
    [searchCenter, coords, setSearchCenter],
  );

  const handlePharmacySelect = useCallback(
    (id: string) => {
      const found = pharmacies.find((p) => p.id === id);
      if (!found) return;
      selectPharmacy(found);
      skipRegionUntilRef.current = Date.now() + 800;
      mapRef.current?.centerOnLocation(found.latitude, found.longitude, 15);
      mapRef.current?.selectPharmacy(found.id);
    },
    [pharmacies, selectPharmacy],
  );

  const handleListSelect = useCallback(
    (pharmacy: (typeof pharmacies)[number]) => {
      selectPharmacy(pharmacy);
      skipRegionUntilRef.current = Date.now() + 800;
      mapRef.current?.centerOnLocation(
        pharmacy.latitude,
        pharmacy.longitude,
        15,
      );
      mapRef.current?.selectPharmacy(pharmacy.id);
    },
    [selectPharmacy],
  );

  const handleCenterOnUser = useCallback(() => {
    if (hasGps) {
      skipRegionUntilRef.current = Date.now() + 1500;
      setSearchCenter(coords);
      mapRef.current?.centerOnLocation(coords.latitude, coords.longitude, 14);
    } else {
      void refresh();
    }
  }, [hasGps, coords, setSearchCenter, refresh]);

  const fabBottom = selectedPharmacy
    ? insets.bottom + 220
    : listSheetExpanded
      ? Math.round(screenH * 0.55) + insets.bottom + 16
      : insets.bottom + 128;

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      <View style={StyleSheet.absoluteFill}>
        <PharmaMap
          ref={mapRef}
          center={searchCenter ?? coords}
          pharmacies={pharmacies}
          userLocation={hasGps ? coords : null}
          searchCenter={searchCenter ?? coords}
          radiusKm={radiusKm}
          selectedPharmacyId={selectedPharmacy?.id}
          onRegionChange={handleRegionChange}
          onPharmacySelect={handlePharmacySelect}
          darkMode={isDark}
          mapLook={mapLook}
        />
      </View>

      <View
        className="absolute left-3 right-3 z-20"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View
          className="mb-2 rounded-3xl px-4 py-3 shadow-md"
          style={{
            backgroundColor: colors.cardBg,
            borderColor: colors.surfaceBorder,
            borderWidth: 1,
          }}
        >
          <View className="mb-2 flex-row items-center justify-between">
            <Text
              className="text-xl font-black tracking-tight"
              style={{ color: colors.text }}
            >
              {t('brandName')}{' '}
              <Text className="text-brand">{t('brandAccent')}</Text>
            </Text>
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={() => setLayersModalVisible(true)}
                className={`h-8 px-2 flex-row items-center gap-1 rounded-xl ${
                  mapLook === 'gta6' ? 'bg-pink-950/60 border border-pink-500' : (isDark ? 'bg-slate-800' : 'bg-slate-100')
                }`}
                accessibilityRole="button"
                accessibilityLabel="Map Theme"
              >
                <Layers size={15} color={mapLook === 'gta6' ? '#FF007F' : (isDark ? '#cbd5e1' : '#475569')} />
                {mapLook === 'gta6' && (
                  <Text className="text-[10px] font-extrabold text-pink-500">GTA</Text>
                )}
              </TouchableOpacity>
              <ThemeToggle />
              <LanguageToggle />
            </View>
          </View>
          <SearchFilterBar
            dutyMode={dutyMode}
            searchQuery={searchQuery}
            onDutyModeChange={setDutyMode}
            onSearchChange={setSearchQuery}
          />
          <View className="mt-2">
            <RadiusChips radiusKm={radiusKm} onChange={setRadiusKm} />
          </View>
          {(isLoading || isFetching) && (
            <View className="mt-2 flex-row items-center gap-2">
              <ActivityIndicator size="small" color={BRAND_COLOR} />
              <Text className="text-xs font-semibold text-ink-muted">
                {t('loadingPharmacies')}
              </Text>
            </View>
          )}
          {permissionDenied && Platform.OS !== 'web' && (
            <Text className="mt-2 text-xs font-semibold text-status-closed">
              {t('locationDenied')}
            </Text>
          )}
          {isError && (
            <Text className="mt-2 text-xs font-semibold text-status-closed">
              {error instanceof Error ? error.message : t('loadError')}
            </Text>
          )}
        </View>
      </View>

      <TouchableOpacity
        onPress={handleCenterOnUser}
        className="absolute right-4 z-20 h-12 w-12 items-center justify-center rounded-full shadow-md"
        style={{
          bottom: fabBottom,
          backgroundColor: colors.surface,
          borderColor: colors.surfaceBorder,
          borderWidth: 1,
        }}
        accessibilityRole="button"
        accessibilityLabel={t('centerOnMe')}
      >
        <Navigation size={20} color={BRAND_COLOR} />
      </TouchableOpacity>

      {!selectedPharmacy && (
        <PharmacyListSheet
          pharmacies={pharmacies}
          radiusKm={radiusKm}
          expanded={listSheetExpanded}
          onExpandedChange={setListSheetExpanded}
          onSelect={handleListSelect}
        />
      )}

      {selectedPharmacy && (
        <View
          className="absolute left-4 right-4 z-30"
          style={{ bottom: insets.bottom + 16 }}
        >
          <PharmacyDetailCard
            pharmacy={selectedPharmacy}
            onClose={() => selectPharmacy(null)}
          />
        </View>
      )}

      <MapLayersModal
        visible={layersModalVisible}
        onClose={() => setLayersModalVisible(false)}
      />
    </View>
  );
}
