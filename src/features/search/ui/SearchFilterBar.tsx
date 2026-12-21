/**
 * Duty-mode toggle + search field shared by Map and List screens.
 * Modes match pharmafinder.app: Now / Today / Tomorrow.
 */

import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Search } from 'lucide-react-native';

import type { PharmacyDutyMode } from '@/entities/pharmacy';
import { useI18n } from '@/shared/i18n/I18nProvider';
import type { TranslationKey } from '@/shared/i18n/translations';

type Props = {
  dutyMode: PharmacyDutyMode;
  searchQuery: string;
  onDutyModeChange: (mode: PharmacyDutyMode) => void;
  onSearchChange: (query: string) => void;
};

const MODES: { key: PharmacyDutyMode; labelKey: TranslationKey }[] = [
  { key: 'now', labelKey: 'now' },
  { key: 'today', labelKey: 'today' },
  { key: 'tomorrow', labelKey: 'tomorrow' },
];

export function SearchFilterBar({
  dutyMode,
  searchQuery,
  onDutyModeChange,
  onSearchChange,
}: Props) {
  const { t } = useI18n();

  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2 rounded-2xl border border-surface-border bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <Search size={16} color="#94A3B8" />
        <TextInput
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor="#94A3B8"
          className="flex-1 text-sm font-medium text-ink dark:text-slate-100"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>

      <View className="flex-row rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        {MODES.map((mode) => {
          const active = dutyMode === mode.key;
          return (
            <TouchableOpacity
              key={mode.key}
              onPress={() => onDutyModeChange(mode.key)}
              className={`flex-1 items-center rounded-xl py-2 ${
                active ? 'bg-brand' : ''
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  active ? 'text-white' : 'text-ink-secondary dark:text-slate-400'
                }`}
              >
                {t(mode.labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
