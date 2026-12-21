/**
 * Compact EL / EN language toggle.
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useI18n } from '@/shared/i18n/I18nProvider';
import type { AppLocale } from '@/shared/i18n/translations';

const OPTIONS: { key: AppLocale; label: string }[] = [
  { key: 'el', label: 'EL' },
  { key: 'en', label: 'EN' },
];

export function LanguageToggle() {
  const { locale, setLocale } = useI18n();

  return (
    <View className="flex-row rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
      {OPTIONS.map((opt) => {
        const active = locale === opt.key;
        return (
          <TouchableOpacity
            key={opt.key}
            onPress={() => setLocale(opt.key)}
            className={`rounded-lg px-2.5 py-1 ${active ? 'bg-brand' : ''}`}
            accessibilityRole="button"
            accessibilityLabel={opt.key === 'el' ? 'Ελληνικά' : 'English'}
          >
            <Text
              className={`text-[11px] font-extrabold ${
                active ? 'text-white' : 'text-ink-muted dark:text-slate-400'
              }`}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
