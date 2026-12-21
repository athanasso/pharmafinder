/**
 * List Screen — nearby pharmacies sorted by distance, with shared filters.
 */

import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import type { RootTabParamList } from '@/app/navigation/types';
import {
  useNearbyPharmacies,
  type PharmacyWithDistance,
} from '@/entities/pharmacy';
import { PharmacyListRow } from '@/entities/pharmacy/ui/PharmacyListRow';
import { useFiltersStore } from '@/features/filters/model/filtersStore';
import { useUserLocation } from '@/features/map/model/useUserLocation';
import { LanguageToggle } from '@/features/search/ui/LanguageToggle';
import { RadiusChips } from '@/features/search/ui/RadiusChips';
import { SearchFilterBar } from '@/features/search/ui/SearchFilterBar';
import { ThemeToggle } from '@/features/search/ui/ThemeToggle';
import { BRAND_COLOR } from '@/shared/config/constants';
import { useI18n } from '@/shared/i18n/I18nProvider';
import { useTheme } from '@/shared/theme/ThemeContext';

export function ListScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { colors } = useTheme();
  const navigation =
    useNavigation<BottomTabNavigationProp<RootTabParamList>>();

  const {
    dutyMode,
    radiusKm,
    searchQuery,
    searchCenter,
    setDutyMode,
    setRadiusKm,
    setSearchQuery,
    selectPharmacy,
    hydratePrefs,
  } = useFiltersStore();

  const { coords, isLocating } = useUserLocation();

  useEffect(() => {
    void hydratePrefs();
  }, [hydratePrefs]);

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

  const { data: pharmacies = [], isLoading, isFetching } = useNearbyPharmacies(
    queryParams,
    !isLocating,
  );

  const handlePress = (pharmacy: PharmacyWithDistance) => {
    selectPharmacy(pharmacy);
    navigation.navigate('Map');
  };

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: colors.background, paddingTop: insets.top + 8 }}
    >
      <View className="px-4 pb-3">
        <View className="mb-2 flex-row items-center justify-between">
          <Text className="text-xl font-black" style={{ color: colors.text }}>
            {t('nearbyTitle')}{' '}
            <Text className="text-brand">{t('nearbyAccent')}</Text>
          </Text>
          <View className="flex-row items-center gap-2">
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
        <Text className="mt-2 text-xs font-semibold text-ink-muted">
          {t('pharmaciesInRadius', {
            count: pharmacies.length,
            km: radiusKm,
          })}
          {isFetching ? ` · ${t('refreshing')}` : ''}
        </Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={BRAND_COLOR} />
        </View>
      ) : (
        <FlatList
          data={pharmacies}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: insets.bottom + 24,
          }}
          ListEmptyComponent={
            <View className="items-center px-8 py-16">
              <Text className="text-center text-sm text-ink-muted">
                {t('noPharmacies')}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <PharmacyListRow pharmacy={item} onPress={handlePress} />
          )}
        />
      )}
    </View>
  );
}
