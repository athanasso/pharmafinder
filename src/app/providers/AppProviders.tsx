/**
 * App-wide providers: Safe Area, React Navigation, TanStack Query, i18n, Theme.
 */

import React, { useState } from 'react';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { I18nProvider } from '@/shared/i18n/I18nProvider';
import { ThemeProvider, useTheme } from '@/shared/theme/ThemeContext';

import { useOccasionalPlayReviewPrompt } from '@/shared/hooks/useOccasionalPlayReviewPrompt';

import { RootNavigator } from '../navigation/RootNavigator';

// Ad initialization & UMP consent (safe for Expo Go)
let mobileAdsInit: any = null;
let AdsConsentModule: any = null;
try {
  const ads = require('react-native-google-mobile-ads');
  mobileAdsInit = ads.default;
  AdsConsentModule = ads.AdsConsent;
} catch {}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 2 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        retry: 2,
        refetchOnReconnect: true,
        refetchOnWindowFocus: false,
      },
    },
  });
}

function AppContent() {
  const { isDark } = useTheme();
  useOccasionalPlayReviewPrompt();

  useEffect(() => {
    if (!mobileAdsInit) return;
    const initAds = async () => {
      try {
        await AdsConsentModule?.gatherConsent?.();
        await Promise.race([
          mobileAdsInit().initialize(),
          new Promise((resolve) => setTimeout(resolve, 4000)),
        ]);
      } catch (err: any) {
        console.warn('[AdMob UMP] Init failed:', err?.message);
      }
    };
    initAds();
  }, []);

  return (
    <NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

export function AppProviders() {
  const [queryClient] = useState(createQueryClient);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>
            <ThemeProvider>
              <AppContent />
            </ThemeProvider>
          </I18nProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
