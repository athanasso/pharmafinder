/**
 * Shared pharmacy row used by List tab and map bottom sheet.
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import type { PharmacyWithDistance } from '@/entities/pharmacy';
import { useI18n } from '@/shared/i18n/I18nProvider';
import type { TranslationKey } from '@/shared/i18n/translations';

type Props = {
  pharmacy: PharmacyWithDistance;
  onPress: (pharmacy: PharmacyWithDistance) => void;
};

function statusColor(status: PharmacyWithDistance['status']): string {
  switch (status) {
    case 'open':
      return '#16A34A';
    case 'closing_soon':
      return '#D97706';
    case 'scheduled':
      return '#0284C7';
    default:
      return '#DC2626';
  }
}

function statusKey(
  status: PharmacyWithDistance['status'],
): TranslationKey {
  switch (status) {
    case 'open':
      return 'openNow';
    case 'closing_soon':
      return 'soon';
    case 'scheduled':
      return 'onDuty';
    default:
      return 'closed';
  }
}

export function PharmacyListRow({ pharmacy, onPress }: Props) {
  const { t } = useI18n();

  return (
    <TouchableOpacity
      onPress={() => onPress(pharmacy)}
      className="mb-2 flex-row items-center justify-between rounded-2xl border border-surface-border bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <View className="mr-3 flex-1">
        <View className="mb-1 flex-row items-center gap-2">
          <View
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: statusColor(pharmacy.status) }}
          />
          <Text className="text-xs font-semibold text-ink-muted dark:text-slate-400">
            {pharmacy.distanceKm.toFixed(1)} km
          </Text>
        </View>
        <Text
          className="text-sm font-bold text-ink dark:text-slate-100"
          numberOfLines={1}
        >
          {pharmacy.name}
        </Text>
        <Text
          className="text-xs text-ink-secondary dark:text-slate-400"
          numberOfLines={1}
        >
          {pharmacy.address}
        </Text>
      </View>
      <Text
        className="text-xs font-extrabold"
        style={{ color: statusColor(pharmacy.status) }}
      >
        {t(statusKey(pharmacy.status))}
      </Text>
    </TouchableOpacity>
  );
}
