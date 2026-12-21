/**
 * Bottom callout card shown when a pharmacy pin / list row is selected.
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Navigation, Phone, X } from 'lucide-react-native';

import type { PharmacyWithDistance } from '@/entities/pharmacy';
import { useI18n } from '@/shared/i18n/I18nProvider';
import type { TranslationKey } from '@/shared/i18n/translations';
import { openDirections, openPhoneDialer } from '@/shared/lib/linking';
import { useTheme } from '@/shared/theme/ThemeContext';

type Props = {
  pharmacy: PharmacyWithDistance;
  onClose: () => void;
};

function statusKey(
  status: PharmacyWithDistance['status'],
): TranslationKey {
  switch (status) {
    case 'open':
      return 'openNow';
    case 'closing_soon':
      return 'closingSoon';
    case 'scheduled':
      return 'onDuty';
    default:
      return 'closed';
  }
}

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

export function PharmacyDetailCard({ pharmacy, onClose }: Props) {
  const { t } = useI18n();
  const { isDark } = useTheme();

  return (
    <View className="rounded-3xl border border-surface-border bg-white/95 p-4 shadow-lg dark:border-slate-800 dark:bg-slate-900/95">
      <View className="mb-2 flex-row items-start justify-between">
        <View className="mr-3 flex-1">
          <View className="mb-1 flex-row items-center gap-2">
            <View
              className="rounded-full px-2 py-0.5"
              style={{ backgroundColor: `${statusColor(pharmacy.status)}18` }}
            >
              <Text
                className="text-xs font-bold"
                style={{ color: statusColor(pharmacy.status) }}
              >
                {t(statusKey(pharmacy.status))}
              </Text>
            </View>
            <Text className="text-xs font-semibold text-ink-muted dark:text-slate-400">
              {pharmacy.distanceKm.toFixed(1)} km
            </Text>
          </View>

          <Text
            className="text-base font-extrabold text-ink dark:text-slate-100"
            numberOfLines={2}
          >
            {pharmacy.name}
          </Text>
          <Text
            className="mt-0.5 text-xs text-ink-secondary dark:text-slate-400"
            numberOfLines={2}
          >
            {pharmacy.address}
            {pharmacy.city ? `, ${pharmacy.city}` : ''}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onClose}
          className="h-7 w-7 items-center justify-center rounded-full bg-surface-subtle dark:bg-slate-800"
          accessibilityRole="button"
          accessibilityLabel={t('closeDetails')}
        >
          <X size={16} color={isDark ? '#94A3B8' : '#64748B'} />
        </TouchableOpacity>
      </View>

      <Text className="mb-3 text-xs font-medium text-ink-secondary dark:text-slate-400">
        {t('hours')}: {pharmacy.operatingHours || '—'}
      </Text>

      <View className="flex-row gap-2">
        <TouchableOpacity
          disabled={!pharmacy.phone}
          onPress={() => pharmacy.phone && openPhoneDialer(pharmacy.phone)}
          className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-brand py-2.5 disabled:opacity-40"
          accessibilityRole="button"
          accessibilityLabel={t('call')}
        >
          <Phone size={15} color="#FFFFFF" />
          <Text className="text-xs font-extrabold text-white">{t('call')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() =>
            openDirections(pharmacy.latitude, pharmacy.longitude, pharmacy.name)
          }
          className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-surface-border bg-surface-subtle py-2.5 dark:border-slate-800 dark:bg-slate-800"
          accessibilityRole="button"
          accessibilityLabel={t('directions')}
        >
          <Navigation size={15} color={isDark ? '#F8FAFC' : '#0F172A'} />
          <Text className="text-xs font-extrabold text-ink dark:text-slate-100">
            {t('directions')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
