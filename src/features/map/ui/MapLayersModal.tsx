import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import { X, Check, Layers, Sparkles } from 'lucide-react-native';
import { useFiltersStore } from '@/features/filters/model/filtersStore';
import { useTheme } from '@/shared/theme/ThemeContext';
import { useI18n } from '@/shared/i18n/I18nProvider';
import type { MapLookKey } from '@/shared/lib/userPrefs';

interface MapLayersModalProps {
  visible: boolean;
  onClose: () => void;
}

interface MapOption {
  key: MapLookKey;
  labelEn: string;
  labelEl: string;
  descEn: string;
  descEl: string;
  accent: string;
}

const MAP_OPTIONS: MapOption[] = [
  {
    key: 'standard',
    labelEn: 'Standard',
    labelEl: 'Βασικός',
    descEn: 'Clean OSM / MapTiler street palette',
    descEl: 'Κλασικό καθαρό στυλ δρόμων',
    accent: '#0D9488',
  },
  {
    key: 'gta6',
    labelEn: 'GTA VI (Vice City)',
    labelEl: 'GTA VI (Vice City)',
    descEn: 'Neon dusk & synthwave vibes',
    descEl: 'Νέον αισθητική Vice City',
    accent: '#FF007F',
  },
];

export function MapLayersModal({ visible, onClose }: MapLayersModalProps) {
  const { colors } = useTheme();
  const { locale } = useI18n();
  const isGreek = locale === 'el';
  const { mapLook, setMapLook } = useFiltersStore();

  const handleSelect = (key: MapLookKey) => {
    setMapLook(key);
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.surfaceBorder,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Layers size={20} color={colors.text} />
              <Text style={[styles.title, { color: colors.text }]}>
                {isGreek ? 'Στυλ Χάρτη' : 'Map Theme'}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView style={styles.optionsList}>
            {MAP_OPTIONS.map((opt) => {
              const selected = mapLook === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => handleSelect(opt.key)}
                  style={[
                    styles.optionCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: selected ? opt.accent : colors.surfaceBorder,
                      borderWidth: selected ? 2 : 1,
                    },
                  ]}
                >
                  <View style={styles.optionLeft}>
                    <View
                      style={[
                        styles.indicator,
                        { backgroundColor: opt.accent },
                      ]}
                    />
                    <View style={styles.textWrap}>
                      <View style={styles.row}>
                        <Text style={[styles.optionTitle, { color: colors.text }]}>
                          {isGreek ? opt.labelEl : opt.labelEn}
                        </Text>
                        {opt.key === 'gta6' && (
                          <View style={styles.gtaBadge}>
                            <Sparkles size={11} color="#FF007F" />
                            <Text style={styles.gtaBadgeText}>GTA VI</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[styles.optionDesc, { color: colors.textMuted }]}
                      >
                        {isGreek ? opt.descEl : opt.descEn}
                      </Text>
                    </View>
                  </View>
                  {selected && (
                    <View
                      style={[
                        styles.checkCircle,
                        { backgroundColor: opt.accent },
                      ]}
                    >
                      <Check size={14} color="#fff" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeBtn: {
    padding: 4,
  },
  optionsList: {
    marginTop: 4,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  indicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  textWrap: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  gtaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 0, 127, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  gtaBadgeText: {
    color: '#FF007F',
    fontSize: 10,
    fontWeight: '800',
  },
  optionDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
});
