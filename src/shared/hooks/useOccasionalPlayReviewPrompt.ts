import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as StoreReview from 'expo-store-review';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REVIEW_MIN_LAUNCHES = 5;
const REVIEW_STORAGE_KEY = '@pharmafinder_play_review';

interface ReviewState {
  launchCount: number;
  reviewedAt?: number;
}

export function useOccasionalPlayReviewPrompt(enabled: boolean = true) {
  useEffect(() => {
    if (!enabled || Platform.OS !== 'android') return;

    let isMounted = true;

    async function checkAndPromptReview() {
      try {
        const stored = await AsyncStorage.getItem(REVIEW_STORAGE_KEY);
        const state: ReviewState = stored ? JSON.parse(stored) : { launchCount: 0 };
        const nextCount = state.launchCount + 1;

        if (nextCount >= REVIEW_MIN_LAUNCHES && !state.reviewedAt) {
          const isAvailable = await StoreReview.isAvailableAsync();
          if (isAvailable && isMounted) {
            await StoreReview.requestReview();
            await AsyncStorage.setItem(
              REVIEW_STORAGE_KEY,
              JSON.stringify({ launchCount: nextCount, reviewedAt: Date.now() })
            );
            return;
          }
        }

        await AsyncStorage.setItem(
          REVIEW_STORAGE_KEY,
          JSON.stringify({ ...state, launchCount: nextCount })
        );
      } catch (err) {
        console.warn('StoreReview prompt error:', err);
      }
    }

    checkAndPromptReview();

    return () => {
      isMounted = false;
    };
  }, [enabled]);
}
