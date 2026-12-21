/**
 * Native dialer + maps deep-link helpers.
 */

import { Linking, Platform } from 'react-native';

/** Opens the device dialer with the given phone number. */
export async function openPhoneDialer(phone: string): Promise<void> {
  const sanitized = phone.replace(/[^\d+]/g, '');
  if (!sanitized) return;
  await Linking.openURL(`tel:${sanitized}`);
}

/**
 * Opens turn-by-turn navigation.
 * Prefers Apple Maps on iOS, Google Maps URL scheme elsewhere.
 */
export async function openDirections(
  latitude: number,
  longitude: number,
  label = 'Pharmacy',
): Promise<void> {
  const encodedLabel = encodeURIComponent(label);

  if (Platform.OS === 'ios') {
    const apple = `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodedLabel}`;
    const canOpen = await Linking.canOpenURL(apple);
    if (canOpen) {
      await Linking.openURL(apple);
      return;
    }
  }

  const google = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
  await Linking.openURL(google);
}
