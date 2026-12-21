/**
 * Radius chip selector (2 / 5 / 10 / 20 km) — persists via filters store.
 */

import React from 'react';
import { Text, ScrollView, TouchableOpacity } from 'react-native';

import { RADIUS_STEPS_KM } from '@/shared/config/constants';
import { useI18n } from '@/shared/i18n/I18nProvider';

type Props = {
  radiusKm: number;
  onChange: (km: number) => void;
};

export function RadiusChips({ radiusKm, onChange }: Props) {
  const { t } = useI18n();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 6, alignItems: 'center' }}
    >
      <Text className="mr-1 text-[10px] font-bold uppercase text-ink-muted">
        {t('radius')}
      </Text>
      {RADIUS_STEPS_KM.map((km) => {
        const active = km === radiusKm;
        return (
          <TouchableOpacity
            key={km}
            onPress={() => onChange(km)}
            className={`rounded-full border px-3 py-1.5 ${
              active
                ? 'border-brand bg-brand'
                : 'border-surface-border bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <Text
              className={`text-xs font-extrabold ${
                active ? 'text-white' : 'text-ink-secondary dark:text-slate-300'
              }`}
            >
              {km} km
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
