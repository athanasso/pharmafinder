/**
 * PharmaMap — WebView-based map using MapLibre GL + MapTiler (free OSM tiles).
 * Adapted from Vehiclo's ParkingMapView component for high reliability and zero blank screens.
 */
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import type { PharmacyStatus, PharmacyWithDistance } from '@/entities/pharmacy';
import { BRAND_COLOR } from '@/shared/config/constants';
import { env } from '@/shared/config/env';
import type { LatLng } from '@/shared/lib/geo';

const MAPTILER_API_KEY =
  process.env.EXPO_PUBLIC_MAPTILER_API_KEY || env.mapTilerApiKey || '';

export interface PharmaMarker {
  id: string;
  latitude: number;
  longitude: number;
  label?: string;
  status?: PharmacyStatus;
  active?: boolean;
}

export interface PharmaMapProps {
  center: LatLng;
  zoom?: number;
  pharmacies?: PharmacyWithDistance[];
  markers?: PharmaMarker[];
  userLocation?: LatLng | null;
  searchCenter?: LatLng | null;
  radiusKm?: number;
  selectedPharmacyId?: string | null;
  onPharmacySelect?: (pharmacyId: string) => void;
  onMarkerPress?: (markerId: string) => void;
  onMapReady?: () => void;
  onRegionChange?: (region: LatLng & { zoom: number }) => void;
  darkMode?: boolean;
  interactive?: boolean;
}

export interface PharmaMapRef {
  centerOnLocation: (lat: number, lng: number, zoomLevel?: number) => void;
  selectPharmacy: (id: string) => void;
}

function PharmaMapComponent(
  {
    center,
    zoom = 14,
    pharmacies = [],
    markers,
    userLocation,
    selectedPharmacyId,
    onPharmacySelect,
    onMarkerPress,
    onMapReady,
    onRegionChange,
    darkMode = false,
    interactive = true,
  }: PharmaMapProps,
  ref: React.Ref<PharmaMapRef>,
) {
  const webViewRef = useRef<WebView>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);

  const [initialCenter] = useState(() => ({
    latitude: center?.latitude ?? 37.9838,
    longitude: center?.longitude ?? 23.7275,
  }));
  const [initialZoom] = useState(() => zoom ?? 14);

  const effectiveMarkers: PharmaMarker[] = useMemo(() => {
    if (markers && markers.length > 0) {
      return markers.map((m) => ({
        ...m,
        active: m.id === selectedPharmacyId || m.active,
      }));
    }
    return (pharmacies || []).map((p) => ({
      id: p.id,
      latitude: p.latitude,
      longitude: p.longitude,
      label: p.name,
      status: p.status,
      active: p.id === selectedPharmacyId,
    }));
  }, [pharmacies, markers, selectedPharmacyId]);

  useImperativeHandle(
    ref,
    () => ({
      centerOnLocation: (lat: number, lng: number, z?: number) => {
        if (mapReady && webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (typeof map !== 'undefined' && map) {
              map.flyTo({ center: [${lng}, ${lat}], zoom: ${z || 15} });
            }
            true;
          `);
        }
      },
      selectPharmacy: (id: string) => {
        if (mapReady && webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (typeof highlightMarker === 'function') {
              highlightMarker("${id}");
            }
            true;
          `);
        }
      },
    }),
    [mapReady],
  );

  const mapStyle = darkMode
    ? `https://api.maptiler.com/maps/streets-v2-dark/style.json?key=${MAPTILER_API_KEY}`
    : `https://api.maptiler.com/maps/streets-v2/style.json?key=${MAPTILER_API_KEY}`;

  const mapHtml = useMemo(() => {
    const initLat = initialCenter.latitude;
    const initLng = initialCenter.longitude;
    const initZoom = initialZoom;
    const brandColor = BRAND_COLOR;

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link href="https://unpkg.com/maplibre-gl@4.1.2/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.1.2/dist/maplibre-gl.js"></script>
  <style>
    body { margin: 0; padding: 0; }
    #map { width: 100%; height: 100vh; background: ${darkMode ? '#0A0E17' : '#f0f0f0'}; }
    .maplibregl-ctrl-attrib { display: none !important; }
    .maplibregl-ctrl-logo { display: none !important; }

    .marker-pharma {
      cursor: pointer;
    }
    .marker-pharma svg {
      transition: transform 0.2s ease;
      transform-origin: bottom center;
    }
    .marker-pharma:hover svg { transform: scale(1.15); }
    .marker-pharma.selected svg {
      transform: scale(1.25);
      filter: drop-shadow(0 0 6px rgba(15, 118, 110, 0.65));
    }

    .marker-user {
      position: absolute;
      width: 18px;
      height: 18px;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #0284c7;
      border: 3px solid #fff;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(2, 132, 199, 0.5);
    }

    .pulse-ring {
      position: absolute;
      width: 40px;
      height: 40px;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      border-radius: 50%;
      background: rgba(2, 132, 199, 0.25);
      animation: pulse 2s ease-out infinite;
    }
    @keyframes pulse {
      0% { transform: translate(-50%, -50%) scale(0.5); opacity: 1; }
      100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = new maplibregl.Map({
      container: 'map',
      style: '${mapStyle}',
      center: [${initLng}, ${initLat}],
      zoom: ${initZoom},
      attributionControl: false,
      interactive: ${interactive}
    });

    var currentMarkers = [];

    function createPharmacyPinSVG(status, active) {
      var color = status === 'open' ? '#16A34A' :
                  status === 'closing_soon' ? '#D97706' :
                  status === 'closed' ? '#DC2626' :
                  status === 'scheduled' ? '#0284C7' :
                  '${brandColor}';
      var size = active ? 42 : 32;
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 30">' +
        '<defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-opacity="0.3"/></filter></defs>' +
        '<path filter="url(#s)" fill="' + color + '" d="M12 0C7.03 0 3 4.03 3 9c0 6.75 9 18 9 18s9-11.25 9-18c0-4.97-4.03-9-9-9z"/>' +
        '<circle cx="12" cy="9" r="5" fill="#fff"/>' +
        '<text x="12" y="12.5" text-anchor="middle" fill="' + color + '" font-size="10" font-weight="bold" font-family="sans-serif">+</text>' +
        '</svg>';
    }

    function clearMarkers() {
      currentMarkers.forEach(function(m) { m.remove(); });
      currentMarkers = [];
    }

    function highlightMarker(id) {
      document.querySelectorAll('.marker-pharma').forEach(function(el) {
        if (el.getAttribute('data-id') === id) {
          el.classList.add('selected');
        } else {
          el.classList.remove('selected');
        }
      });
    }

    function updateMarkers(markersData, userLoc) {
      clearMarkers();

      if (markersData && markersData.length > 0) {
        markersData.forEach(function(m) {
          var el = document.createElement('div');
          el.className = 'marker-pharma' + (m.active ? ' selected' : '');
          el.setAttribute('data-id', m.id);
          el.innerHTML = createPharmacyPinSVG(m.status, m.active);

          var marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([m.longitude, m.latitude])
            .addTo(map);

          el.addEventListener('click', function(e) {
            e.stopPropagation();
            highlightMarker(m.id);
            window.ReactNativeWebView.postMessage(JSON.stringify({type: 'markerPress', id: m.id}));
          });

          currentMarkers.push(marker);
        });
      }

      if (userLoc && userLoc.latitude && userLoc.longitude) {
        var userContainer = document.createElement('div');
        userContainer.style.position = 'relative';

        var pulseEl = document.createElement('div');
        pulseEl.className = 'pulse-ring';
        userContainer.appendChild(pulseEl);

        var userEl = document.createElement('div');
        userEl.className = 'marker-user';
        userContainer.appendChild(userEl);

        var userMarker = new maplibregl.Marker({ element: userContainer })
          .setLngLat([userLoc.longitude, userLoc.latitude])
          .addTo(map);
        currentMarkers.push(userMarker);
      }
    }

    var regionTimer = null;
    map.on('moveend', function() {
      if (regionTimer) clearTimeout(regionTimer);
      regionTimer = setTimeout(function() {
        var c = map.getCenter();
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'regionChange',
          latitude: c.lat,
          longitude: c.lng,
          zoom: map.getZoom()
        }));
      }, 300);
    });

    map.on('load', function() {
      window.ReactNativeWebView.postMessage(JSON.stringify({type: 'mapReady'}));
    });
  </script>
</body>
</html>`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [darkMode, mapStyle]);

  // Update markers when they change
  useEffect(() => {
    if (mapReady && webViewRef.current) {
      const markersJson = JSON.stringify(effectiveMarkers);
      const userLocJson = userLocation ? JSON.stringify(userLocation) : 'null';
      webViewRef.current.injectJavaScript(`
        updateMarkers(${markersJson}, ${userLocJson});
        true;
      `);
    }
  }, [effectiveMarkers, userLocation, mapReady]);

  const handleMessage = useCallback(
    (event: any) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'markerPress') {
          onMarkerPress?.(data.id);
          onPharmacySelect?.(data.id);
        } else if (data.type === 'mapReady') {
          setIsLoading(false);
          setMapReady(true);
          onMapReady?.();
        } else if (data.type === 'regionChange') {
          onRegionChange?.({
            latitude: data.latitude,
            longitude: data.longitude,
            zoom: data.zoom,
          });
        }
      } catch {
        // Silently ignore parse errors
      }
    },
    [onMarkerPress, onPharmacySelect, onMapReady, onRegionChange],
  );

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        style={styles.webview}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
      />
      {isLoading && (
        <View
          style={[
            styles.loadingOverlay,
            { backgroundColor: darkMode ? '#0A0E17' : '#f0f0f0' },
          ]}
        >
          <ActivityIndicator size="large" color={BRAND_COLOR} />
        </View>
      )}
    </View>
  );
}

export const PharmaMap = forwardRef<PharmaMapRef, PharmaMapProps>(
  PharmaMapComponent,
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1, backgroundColor: 'transparent' },
  loadingOverlay: {
    ...(StyleSheet.absoluteFill as object),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
