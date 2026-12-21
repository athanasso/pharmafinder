/**
 * App locale strings (Greek / English) — same approach as fuelGR.
 */

export type AppLocale = 'el' | 'en';

type Dict = Record<string, string>;

const el: Dict = {
  map: 'Χάρτης',
  list: 'Λίστα',
  brandName: 'Pharma',
  brandAccent: 'Finder',
  nearbyTitle: 'Κοντινά',
  nearbyAccent: 'Φαρμακεία',
  searchPlaceholder: 'Πόλη, δήμος ή Τ.Κ.',
  now: 'Τώρα',
  today: 'Σήμερα',
  tomorrow: 'Αύριο',
  radius: 'Ακτίνα',
  loadingPharmacies: 'Φόρτωση φαρμακείων…',
  locationDenied: 'Άδεια τοποθεσίας απορρίφθηκε — προβολή Αθήνας.',
  loadError: 'Αποτυχία φόρτωσης φαρμακείων.',
  centerOnMe: 'Κέντρο στην τοποθεσία μου',
  pharmaciesInRadius: '{count} σε ακτίνα {km} km',
  refreshing: 'ανανέωση…',
  noPharmacies: 'Δεν βρέθηκαν εφημερεύοντα φαρμακεία. Δοκιμάστε μεγαλύτερη ακτίνα ή άλλο φίλτρο.',
  openNow: 'Ανοιχτό',
  closingSoon: 'Κλείνει σύντομα',
  onDuty: 'Εφημερεύει',
  closed: 'Κλειστό',
  soon: 'Σύντομα',
  hours: 'Ωράριο',
  call: 'Κλήση',
  directions: 'Οδηγίες',
  closeDetails: 'Κλείσιμο',
  language: 'Γλώσσα',
  greek: 'Ελληνικά',
  english: 'English',
  dragForList: 'Σύρετε για λίστα',
  showList: 'Λίστα',
  hideList: 'Χάρτης',
};

const en: Dict = {
  map: 'Map',
  list: 'List',
  brandName: 'Pharma',
  brandAccent: 'Finder',
  nearbyTitle: 'Nearby',
  nearbyAccent: 'Pharmacies',
  searchPlaceholder: 'City, municipality, or postal code',
  now: 'Now',
  today: 'Today',
  tomorrow: 'Tomorrow',
  radius: 'Radius',
  loadingPharmacies: 'Loading nearby pharmacies…',
  locationDenied: 'Location permission denied — showing Athens by default.',
  loadError: 'Could not load pharmacies.',
  centerOnMe: 'Center on my location',
  pharmaciesInRadius: '{count} within {km} km',
  refreshing: 'refreshing…',
  noPharmacies:
    'No on-duty pharmacies found in this area. Try expanding the radius or switching the duty filter.',
  openNow: 'Open now',
  closingSoon: 'Closing soon',
  onDuty: 'On duty',
  closed: 'Closed',
  soon: 'Soon',
  hours: 'Hours',
  call: 'Call',
  directions: 'Directions',
  closeDetails: 'Close pharmacy details',
  language: 'Language',
  greek: 'Ελληνικά',
  english: 'English',
  dragForList: 'Drag for list',
  showList: 'List',
  hideList: 'Map',
};

const dictionaries: Record<AppLocale, Dict> = { el, en };

export type TranslationKey = keyof typeof en;

/**
 * Interpolates `{count}` / `{km}` style placeholders.
 */
export function translate(
  locale: AppLocale,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  let text = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function getDeviceLocale(): AppLocale {
  try {
    const tag =
      (typeof Intl !== 'undefined' &&
        Intl.DateTimeFormat?.().resolvedOptions?.().locale) ||
      '';
    const code = String(tag).toLowerCase().split(/[-_]/)[0];
    if (code === 'el') return 'el';
  } catch {
    // fall through
  }
  return 'en';
}
