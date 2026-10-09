/**
 * Theme Context with persistent light/dark/system mode toggle.
 * Modeled after Vehiclo's ThemeContext, integrated with NativeWind.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';
import { useColorScheme as useNativeWindColorScheme } from 'nativewind';

import {
  loadThemePref,
  saveThemePref,
  type ThemeMode,
} from '@/shared/lib/userPrefs';

export type { ThemeMode };

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceSubtle: string;
  surfaceBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  brand: string;
  cardBg: string;
}

const LIGHT_COLORS: ThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSubtle: '#F1F5F9',
  surfaceBorder: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  brand: '#0D9488',
  cardBg: 'rgba(255, 255, 255, 0.92)',
};

const DARK_COLORS: ThemeColors = {
  background: '#0B0F19',
  surface: '#111827',
  surfaceSubtle: '#1E293B',
  surfaceBorder: '#1F293D',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  brand: '#14B8A6',
  cardBg: 'rgba(17, 24, 39, 0.92)',
};

interface ThemeContextType {
  colorScheme: 'dark' | 'light';
  themeMode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const { setColorScheme } = useNativeWindColorScheme();

  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void (async () => {
      const saved = await loadThemePref();
      setThemeModeState(saved);
      setLoaded(true);
    })();
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    void saveThemePref(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode(themeMode === 'dark' ? 'light' : 'dark');
  }, [themeMode, setThemeMode]);

  const colorScheme: 'dark' | 'light' =
    themeMode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : themeMode;

  const isDark = colorScheme === 'dark';

  useEffect(() => {
    setColorScheme(colorScheme);
  }, [colorScheme, setColorScheme]);

  const colors = useMemo(() => (isDark ? DARK_COLORS : LIGHT_COLORS), [isDark]);

  if (!loaded) return null;

  return (
    <ThemeContext.Provider
      value={{
        colorScheme,
        themeMode,
        isDark,
        colors,
        setThemeMode,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
