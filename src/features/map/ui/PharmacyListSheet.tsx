/**
 * Draggable bottom-sheet list overlay for the Map tab.
 * Snap points: collapsed peek + expanded list (~55% height).
 */

import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  FlatList,
  PanResponder,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronUp } from 'lucide-react-native';

import type { PharmacyWithDistance } from '@/entities/pharmacy';
import { PharmacyListRow } from '@/entities/pharmacy/ui/PharmacyListRow';
import { useI18n } from '@/shared/i18n/I18nProvider';

const COLLAPSED = 112;

type Props = {
  pharmacies: PharmacyWithDistance[];
  radiusKm: number;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onSelect: (pharmacy: PharmacyWithDistance) => void;
  /** Extra bottom offset (e.g. when detail card is open). */
  bottomOffset?: number;
};

export function PharmacyListSheet({
  pharmacies,
  radiusKm,
  expanded,
  onExpandedChange,
  onSelect,
  bottomOffset = 0,
}: Props) {
  const { height: screenH } = useWindowDimensions();
  const expandedH = Math.round(screenH * 0.55);
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const heightAnim = useRef(new Animated.Value(COLLAPSED)).current;
  const dragStartH = useRef(COLLAPSED);

  const targetHeight = useMemo(
    () => (expanded ? expandedH : COLLAPSED) + insets.bottom,
    [expanded, expandedH, insets.bottom],
  );

  useEffect(() => {
    Animated.spring(heightAnim, {
      toValue: targetHeight,
      useNativeDriver: false,
      friction: 9,
      tension: 70,
    }).start();
  }, [targetHeight, heightAnim]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
        onPanResponderGrant: () => {
          heightAnim.stopAnimation((v) => {
            dragStartH.current = v;
          });
        },
        onPanResponderMove: (_, g) => {
          const next = Math.min(
            expandedH + insets.bottom,
            Math.max(COLLAPSED + insets.bottom, dragStartH.current - g.dy),
          );
          heightAnim.setValue(next);
        },
        onPanResponderRelease: (_, g) => {
          const shouldExpand =
            g.dy < -40 ||
            (expanded && g.dy < 40) ||
            (!expanded && g.vy < -0.4);
          onExpandedChange(shouldExpand);
        },
      }),
    [expanded, heightAnim, insets.bottom, onExpandedChange],
  );

  return (
    <Animated.View
      className="absolute left-0 right-0 z-20 overflow-hidden rounded-t-3xl border border-surface-border bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900"
      style={{
        bottom: bottomOffset,
        height: heightAnim,
      }}
    >
      <View {...pan.panHandlers} className="items-center pb-1 pt-2">
        <View className="mb-2 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        <TouchableOpacity
          onPress={() => onExpandedChange(!expanded)}
          className="mb-2 w-full flex-row items-center justify-between px-4"
          accessibilityRole="button"
          accessibilityLabel={expanded ? t('hideList') : t('showList')}
        >
          <Text className="text-xs font-bold text-ink-secondary dark:text-slate-300">
            {t('pharmaciesInRadius', {
              count: pharmacies.length,
              km: radiusKm,
            })}
          </Text>
          <View className="flex-row items-center gap-1">
            <Text className="text-[11px] font-semibold text-ink-muted">
              {expanded ? t('hideList') : t('dragForList')}
            </Text>
            {expanded ? (
              <ChevronDown size={16} color="#94A3B8" />
            ) : (
              <ChevronUp size={16} color="#94A3B8" />
            )}
          </View>
        </TouchableOpacity>
      </View>

      {expanded ? (
        <FlatList
          data={pharmacies}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingBottom: insets.bottom + 16,
          }}
          ListEmptyComponent={
            <View className="items-center px-6 py-10">
              <Text className="text-center text-sm text-ink-muted">
                {t('noPharmacies')}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <PharmacyListRow pharmacy={item} onPress={onSelect} />
          )}
        />
      ) : (
        <View className="px-3">
          {pharmacies[0] ? (
            <PharmacyListRow
              pharmacy={pharmacies[0]}
              onPress={onSelect}
            />
          ) : (
            <Text className="px-2 pb-3 text-center text-xs text-ink-muted">
              {t('noPharmacies')}
            </Text>
          )}
        </View>
      )}
    </Animated.View>
  );
}
