# PharmaFinder Greece

React Native (Expo) mobile app that helps users find **on-duty pharmacies anywhere in Greece**, using geospatial search — inspired by the PharmaFinder web platform and the map/location architecture from [fuelGR](../published/fuelGR/fuelgr).

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Expo (managed) + TypeScript strict |
| Navigation | React Navigation (Bottom Tabs) |
| Maps | MapLibre GL via WebView (same as fuelGR) + `expo-location` |
| Data | TanStack React Query + `fetch` |
| Global UI state | Zustand |
| Styling | NativeWind v4 (Tailwind) |

> **Map note:** Your tech brief listed `react-native-maps`, but fuelGR ships custom HTML markers through **MapLibre in a WebView**. PharmaFinder mirrors that production pattern so pin UX stays consistent. Swap to `react-native-maps` later if you prefer native markers.

## 1. Project setup commands

Run these from an empty folder (or clone this repo and skip create-expo-app):

```bash
# Create Expo TypeScript app
npx create-expo-app@latest pharmafinder --template blank-typescript
cd pharmafinder

# Expo-compatible native modules
npx expo install expo-location expo-status-bar react-native-safe-area-context \
  react-native-screens react-native-webview @react-native-async-storage/async-storage \
  react-native-reanimated react-native-gesture-handler react-native-svg react-native-worklets

# App libraries
npm install @react-navigation/native @react-navigation/bottom-tabs \
  @react-navigation/native-stack @tanstack/react-query zustand \
  nativewind@4.2.7 lucide-react-native

# NativeWind / Tailwind
npm install -D tailwindcss@^3.4.17 prettier-plugin-tailwindcss@^0.5.11
```

Copy env vars:

```bash
cp .env.example .env
```

Set `EXPO_PUBLIC_MAPTILER_API_KEY` and `EXPO_PUBLIC_PHARMACIES_CDN_URL`, then:

```bash
npx expo start -c
```

## 2. Folder structure (Feature-Sliced / domain-based)

```text
src/
├── app/                         # App shell
│   ├── navigation/              # React Navigation tabs + types
│   └── providers/               # QueryClient, SafeArea, GestureHandler
├── entities/
│   └── pharmacy/                # Domain: types, API, React Query hooks
│       ├── api/                 # CDN sync, AsyncStorage cache, local filtering
│       ├── model/               # Pharmacy domain types
│       └── index.ts
├── features/
│   ├── filters/                 # Zustand duty-mode / radius / selection
│   ├── map/                     # PharmaMap (MapLibre) + useUserLocation
│   ├── pharmacy-details/        # Detail callout card
│   └── search/                  # Search + Open Now / Tomorrow toggle
├── screens/
│   ├── map/MapScreen.tsx        # Primary map experience
│   └── list/ListScreen.tsx      # Distance-sorted list
└── shared/
    ├── config/                  # constants, env
    └── lib/                     # api-client, geo (Haversine), linking
```

## 3. Data Architecture (fuelGR Model)

Modeled after [athanasso/fuelGR-scraper](https://github.com/athanasso/fuelGR-scraper):

1. **Automated Pipeline (`pharmafinder-scraper`):**
   - GitHub Actions cron crawler runs multi-daily.
   - Crawls Greek on-duty pharmacy rotas across 505 municipalities.
   - Merges with the 9,031 baseline pharmacy master registry.
   - Publishes minified `pharmacies_latest.min.json` and Zstandard `pharmacies_latest.min.json.zst` to GitHub Releases CDN.

2. **Mobile Client Sync (`src/entities/pharmacy/api/pharmacyApi.ts`):**
   - On startup, checks the GitHub Release CDN for fresh dataset.
   - Persists registry in `AsyncStorage` (`pharmafinder_cdn_dataset_v1`, 2-hour TTL).
   - Serves local cache instantly on cold start or when offline.

3. **Client-Side Filtering & Geospatial Matching:**
   - **Haversine Distance:** Instant in-memory calculation from device GPS coordinates.
   - **Duty Mode Filter:** Filters by `now` (currently open), `today` (on-duty today), or `tomorrow` (on-duty tomorrow).
   - **Search:** Case-insensitive search across pharmacy name, street address, postal code, city, and prefecture.
   - **Zero Rate Limits:** 100% offline-first, no backend hosting fees, and zero Turnstile CAPTCHA blocks.

## 4. Map screen

`src/screens/map/MapScreen.tsx` wires:

1. `useUserLocation` (permission → last-known → balanced GPS)
2. `useNearbyPharmacies` (React Query backed by local registry cache)
3. `PharmaMap` markers + radius circle
4. `PharmacyDetailCard` with Call / Directions (`Linking`)

## Next steps

- Favorites persistence
- Offline map tile caching
- Push notifications for duty shifts in favorite pharmacies
