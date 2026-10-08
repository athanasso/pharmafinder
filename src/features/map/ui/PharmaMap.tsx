/**
 * PharmaMap — MapLibre GL via WebView (identical architecture to fuelGR's FuelMap).
 *
 * Why WebView + MapLibre instead of react-native-maps?
 * fuelGR ships production custom HTML markers (status badges, pulsing GPS pin,
 * search-radius circle) through MapLibre. PharmaFinder reuses that proven path
 * so pin UX stays consistent across your published Greek location apps.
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

import type { PharmacyWithDistance } from '@/entities/pharmacy';
import { BRAND_COLOR } from '@/shared/config/constants';
import { env } from '@/shared/config/env';
import type { LatLng } from '@/shared/lib/geo';

export type PharmaMapProps = {
  center: LatLng;
  zoom?: number;
  pharmacies: PharmacyWithDistance[];
  userLocation?: LatLng | null;
  searchCenter?: LatLng | null;
  radiusKm?: number;
  onPharmacySelect?: (pharmacyId: string) => void;
  onMapReady?: () => void;
  onRegionChange?: (region: LatLng & { zoom: number }) => void;
};

export type PharmaMapRef = {
  centerOnLocation: (lat: number, lng: number, zoomLevel?: number) => void;
  selectPharmacy: (id: string) => void;
};

function PharmaMapComponent(
  {
    center,
    zoom = 13,
    pharmacies = [],
    userLocation = null,
    searchCenter = null,
    radiusKm = 5,
    onPharmacySelect,
    onMapReady,
    onRegionChange,
  }: PharmaMapProps,
  ref: React.Ref<PharmaMapRef>,
) {
  const webViewRef = useRef<WebView>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);

  const pendingCenterRef = useRef<{
    lat: number;
    lng: number;
    zoomLevel: number;
  } | null>(null);
  const pendingSelectRef = useRef<string | null>(null);
  const hasAutoCenteredUserRef = useRef(false);
  const prevDataHashRef = useRef('');

  const initialCenterRef = useRef({
    latitude: center.latitude,
    longitude: center.longitude,
  });
  const initialZoomRef = useRef(zoom);

  const mapTilerKey = env.mapTilerApiKey;
  if (!mapTilerKey) {
    console.warn(
      '[PharmaMap] EXPO_PUBLIC_MAPTILER_API_KEY is missing from .env — map tiles will fail to load.',
    );
  }
  const mapStyle = `https://api.maptiler.com/maps/streets-v2/style.json?key=${mapTilerKey}`;

  useImperativeHandle(
    ref,
    () => ({
      centerOnLocation: (lat, lng, zoomLevel = 15) => {
        if (mapReady && webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (window.map) {
              window.map.flyTo({ center: [${lng}, ${lat}], zoom: ${zoomLevel}, duration: 1200 });
            }
            true;
          `);
        } else {
          pendingCenterRef.current = { lat, lng, zoomLevel };
        }
      },
      selectPharmacy: (id) => {
        if (mapReady && webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (window.highlightPharmacy) {
              window.highlightPharmacy("${id}");
            }
            true;
          `);
        } else {
          pendingSelectRef.current = id;
        }
      },
    }),
    [mapReady],
  );

  const mapHtml = useMemo(() => {
    const initLat = initialCenterRef.current.latitude;
    const initLng = initialCenterRef.current.longitude;
    const initZoom = initialZoomRef.current;

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@4.1.2/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.1.2/dist/maplibre-gl.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; }
    #map { width: 100%; height: 100vh; background: #F0F4F8; }
    .maplibregl-ctrl-attrib, .maplibregl-ctrl-logo { display: none !important; }

    .pharma-pin {
      cursor: pointer;
      user-select: none;
    }
    .pin-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);
      transform-origin: bottom center;
    }
    .pharma-pin.selected .pin-inner { transform: scale(1.28); }
    .pharma-pin.selected .badge {
      box-shadow: 0 0 0 3px ${BRAND_COLOR}, 0 4px 12px rgba(0,0,0,0.35) !important;
    }

    .badge {
      min-width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #FFFFFF;
      border: 2.5px solid ${BRAND_COLOR};
      box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 16px;
      line-height: 1;
      position: relative;
    }
    .badge.status-open { border-color: #16A34A; }
    .badge.status-closing_soon { border-color: #D97706; }
    .badge.status-closed { border-color: #DC2626; }
    .badge.status-scheduled { border-color: #0284C7; }

    .badge::after {
      content: '';
      position: absolute;
      bottom: -7px;
      left: 50%;
      transform: translateX(-50%);
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-top: 7px solid ${BRAND_COLOR};
    }
    .badge.status-open::after { border-top-color: #16A34A; }
    .badge.status-closing_soon::after { border-top-color: #D97706; }
    .badge.status-closed::after { border-top-color: #DC2626; }
    .badge.status-scheduled::after { border-top-color: #0284C7; }

    .marker-user {
      position: absolute;
      width: 18px;
      height: 18px;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #0284C7;
      border: 3px solid #FFFFFF;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(2, 132, 199, 0.5);
    }
    .pulse-ring {
      position: absolute;
      width: 38px;
      height: 38px;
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
    window.onerror = function() {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapReady' }));
      }
    };

    var map = null;
    try {
      map = new maplibregl.Map({
        container: 'map',
        style: '${mapStyle}',
        center: [${initLng}, ${initLat}],
        zoom: ${initZoom},
        attributionControl: false
      });
      window.map = map;

      map.on('load', function() {
        if (window.pendingPharmacies) {
          updateMarkers(
            window.pendingPharmacies.data,
            window.pendingPharmacies.userLoc,
            window.pendingPharmacies.radiusKm,
            window.pendingPharmacies.searchCenter
          );
          window.pendingPharmacies = null;
        }
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapReady' }));
      });

      map.on('error', function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapReady' }));
      });

      var regionTimer = null;
      function emitRegion() {
        if (!map || !window.ReactNativeWebView) return;
        var c = map.getCenter();
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'regionChange',
          latitude: c.lat,
          longitude: c.lng,
          zoom: map.getZoom()
        }));
      }
      map.on('moveend', function() {
        if (regionTimer) clearTimeout(regionTimer);
        regionTimer = setTimeout(emitRegion, 280);
      });
      map.on('zoomend', function() {
        if (regionTimer) clearTimeout(regionTimer);
        regionTimer = setTimeout(emitRegion, 280);
      });

      setTimeout(function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapReady' }));
      }, 1200);
    } catch (err) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapReady' }));
    }

    var currentMarkers = {};
    var userMarker = null;
    var hasAutoCentered = false;
    window.pendingPharmacies = null;

    function createGeoJSONCircle(lng, lat, radiusKm, points) {
      points = points || 64;
      var coords = [];
      var distanceX = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
      var distanceY = radiusKm / 110.574;
      for (var i = 0; i < points; i++) {
        var theta = (i / points) * (2 * Math.PI);
        coords.push([lng + distanceX * Math.cos(theta), lat + distanceY * Math.sin(theta)]);
      }
      coords.push(coords[0]);
      return {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [coords] },
        properties: {}
      };
    }

    function updateRadiusCircle(centerLoc, radiusKm) {
      if (!window.map || !centerLoc || !centerLoc.latitude || !radiusKm) return;
      var data = createGeoJSONCircle(centerLoc.longitude, centerLoc.latitude, radiusKm, 64);
      if (map.getSource('search-radius')) {
        map.getSource('search-radius').setData(data);
      } else {
        map.addSource('search-radius', { type: 'geojson', data: data });
        map.addLayer({
          id: 'search-radius-fill',
          type: 'fill',
          source: 'search-radius',
          paint: { 'fill-color': '${BRAND_COLOR}', 'fill-opacity': 0.12 }
        });
        map.addLayer({
          id: 'search-radius-line',
          type: 'line',
          source: 'search-radius',
          paint: { 'line-color': '${BRAND_COLOR}', 'line-width': 2, 'line-opacity': 0.55 }
        });
      }
    }

    function clearMarkers() {
      Object.keys(currentMarkers).forEach(function(id) {
        currentMarkers[id].remove();
      });
      currentMarkers = {};
    }

    function createPharmacyPin(p) {
      var container = document.createElement('div');
      container.className = 'pharma-pin';
      container.setAttribute('data-id', p.id);
      var statusClass = 'status-' + (p.status || 'open');
      container.innerHTML =
        '<div class="pin-inner"><div class="badge ' + statusClass + '">💊</div></div>';
      return container;
    }

    function updateMarkers(pharmaciesData, userLoc, radiusKm, searchCenter) {
      if (!window.map || !window.maplibregl) {
        window.pendingPharmacies = {
          data: pharmaciesData,
          userLoc: userLoc,
          radiusKm: radiusKm,
          searchCenter: searchCenter
        };
        return;
      }

      clearMarkers();
      var radiusOrigin = searchCenter || userLoc;
      updateRadiusCircle(radiusOrigin, radiusKm || 5);

      if (pharmaciesData && pharmaciesData.length > 0) {
        pharmaciesData.forEach(function(p) {
          var el = createPharmacyPin(p);
          var marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([p.longitude, p.latitude])
            .addTo(map);

          el.addEventListener('click', function(e) {
            e.stopPropagation();
            document.querySelectorAll('.pharma-pin').forEach(function(m) {
              m.classList.remove('selected');
            });
            el.classList.add('selected');
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'pharmacySelect',
              id: p.id
            }));
          });

          currentMarkers[p.id] = marker;
        });
      }

      if (userLoc && userLoc.latitude && userLoc.longitude) {
        if (!userMarker) {
          var userContainer = document.createElement('div');
          userContainer.style.position = 'relative';
          var pulseEl = document.createElement('div');
          pulseEl.className = 'pulse-ring';
          userContainer.appendChild(pulseEl);
          var userEl = document.createElement('div');
          userEl.className = 'marker-user';
          userContainer.appendChild(userEl);
          userMarker = new maplibregl.Marker({ element: userContainer })
            .setLngLat([userLoc.longitude, userLoc.latitude])
            .addTo(map);
        } else {
          userMarker.setLngLat([userLoc.longitude, userLoc.latitude]);
        }

        if (!hasAutoCentered) {
          hasAutoCentered = true;
          map.flyTo({
            center: [userLoc.longitude, userLoc.latitude],
            zoom: 14,
            duration: 1200
          });
        }
      }
    }
    window.updateMarkers = updateMarkers;

    window.highlightPharmacy = function(id) {
      document.querySelectorAll('.pharma-pin').forEach(function(m) {
        m.classList.remove('selected');
      });
      var target = document.querySelector('[data-id="' + id + '"]');
      if (target) target.classList.add('selected');
    };
  </script>
</body>
</html>`;
  }, [mapStyle]);

  useEffect(() => {
    if (!mapReady || !webViewRef.current) return;

    const payload = pharmacies.map((p) => ({
      id: p.id,
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      status: p.status,
      distanceKm: p.distanceKm,
    }));

    const searchLat = searchCenter?.latitude ?? userLocation?.latitude;
    const searchLng = searchCenter?.longitude ?? userLocation?.longitude;
    const dataHash = `${pharmacies.length}_${radiusKm}_${searchLat}_${searchLng}_${userLocation?.latitude}_${payload[0]?.id ?? ''}`;

    if (dataHash === prevDataHashRef.current) return;
    prevDataHashRef.current = dataHash;

    const pharmaciesJson = JSON.stringify(payload);
    const userLocJson = userLocation ? JSON.stringify(userLocation) : 'null';
    const searchJson = searchCenter
      ? JSON.stringify(searchCenter)
      : userLocJson;

    webViewRef.current.injectJavaScript(`
      if (window.updateMarkers) {
        window.updateMarkers(${pharmaciesJson}, ${userLocJson}, ${Number(radiusKm) || 5}, ${searchJson});
      }
      true;
    `);
  }, [pharmacies, userLocation, searchCenter, radiusKm, mapReady]);

  useEffect(() => {
    if (
      !userLocation?.latitude ||
      !userLocation?.longitude ||
      hasAutoCenteredUserRef.current
    ) {
      return;
    }
    hasAutoCenteredUserRef.current = true;
    if (mapReady && webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        if (window.map) {
          window.map.flyTo({
            center: [${userLocation.longitude}, ${userLocation.latitude}],
            zoom: 14,
            duration: 1200
          });
        }
        true;
      `);
    } else {
      pendingCenterRef.current = {
        lat: userLocation.latitude,
        lng: userLocation.longitude,
        zoomLevel: 14,
      };
    }
  }, [userLocation, mapReady]);

  const handleMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'mapReady') {
          setIsLoading(false);
          setMapReady(true);

          if (pendingCenterRef.current && webViewRef.current) {
            const { lat, lng, zoomLevel } = pendingCenterRef.current;
            webViewRef.current.injectJavaScript(`
              if (window.map) {
                window.map.flyTo({ center: [${lng}, ${lat}], zoom: ${zoomLevel}, duration: 1200 });
              }
              true;
            `);
            pendingCenterRef.current = null;
          }

          if (pendingSelectRef.current && webViewRef.current) {
            const id = pendingSelectRef.current;
            webViewRef.current.injectJavaScript(`
              if (window.highlightPharmacy) {
                window.highlightPharmacy("${id}");
              }
              true;
            `);
            pendingSelectRef.current = null;
          }

          onMapReady?.();
        } else if (data.type === 'pharmacySelect' && onPharmacySelect) {
          onPharmacySelect(data.id);
        } else if (data.type === 'regionChange' && onRegionChange) {
          onRegionChange({
            latitude: data.latitude,
            longitude: data.longitude,
            zoom: data.zoom,
          });
        }
      } catch {
        // Ignore malformed WebView messages.
      }
    },
    [onPharmacySelect, onMapReady, onRegionChange],
  );

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html: mapHtml }}
        style={styles.webview}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        onError={() => {
          setIsLoading(false);
          setMapReady(true);
        }}
      />
      {isLoading && (
        <View style={styles.loadingOverlay}>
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
    backgroundColor: '#F8FAFC',
    zIndex: 10,
  },
});
