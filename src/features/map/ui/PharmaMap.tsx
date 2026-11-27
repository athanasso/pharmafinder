/**
 * PharmaMap — WebView-based map using MapLibre GL + MapTiler (free OSM tiles).
 * Adapted from Vehiclo's ParkingMapView component with seamless style switching
 * and automatic user location centering on startup.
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
  mapLook?: 'standard' | 'gta6';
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
    mapLook = 'standard',
  }: PharmaMapProps,
  ref: React.Ref<PharmaMapRef>,
) {
  const webViewRef = useRef<WebView>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);

  // Initial preferences on component mount
  const [initialDarkMode] = useState(() => darkMode);
  const [initialMapLook] = useState(() => mapLook);

  // Initial center and zoom on component mount (prefers user location if already available)
  const [initialCenter] = useState(() => ({
    latitude: userLocation?.latitude ?? center?.latitude ?? 37.9838,
    longitude: userLocation?.longitude ?? center?.longitude ?? 23.7275,
  }));
  const [initialZoom] = useState(() => zoom ?? 14);

  // Pending center queued before map is ready
  const pendingCenterRef = useRef<{
    lat: number;
    lng: number;
    zoom?: number;
  } | null>(null);

  // Track if user location has already been auto-centered on startup
  const hasAutoCenteredUserRef = useRef(false);

  // Track current map position to avoid any location loss
  const currentPositionRef = useRef({
    lat: userLocation?.latitude ?? center?.latitude ?? 37.9838,
    lng: userLocation?.longitude ?? center?.longitude ?? 23.7275,
    zoom: zoom ?? 14,
  });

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
        currentPositionRef.current = { lat, lng, zoom: z || 15 };
        if (mapReady && webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (typeof map !== 'undefined' && map) {
              map.flyTo({ center: [${lng}, ${lat}], zoom: ${z || 15} });
            }
            true;
          `);
        } else {
          pendingCenterRef.current = { lat, lng, zoom: z };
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

  // Auto-center on user GPS on startup as soon as location becomes available
  useEffect(() => {
    if (!userLocation?.latitude || !userLocation?.longitude) return;
    if (hasAutoCenteredUserRef.current) return;
    hasAutoCenteredUserRef.current = true;

    currentPositionRef.current = {
      lat: userLocation.latitude,
      lng: userLocation.longitude,
      zoom: 14,
    };

    if (mapReady && webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        if (typeof map !== 'undefined' && map) {
          map.flyTo({ center: [${userLocation.longitude}, ${userLocation.latitude}], zoom: 14 });
        }
        true;
      `);
    } else {
      pendingCenterRef.current = {
        lat: userLocation.latitude,
        lng: userLocation.longitude,
        zoom: 14,
      };
    }
  }, [userLocation, mapReady]);

  // Seamless dark mode and map look switching without reloading WebView or losing camera position
  useEffect(() => {
    if (mapReady && webViewRef.current) {
      if (mapLook === 'gta6') {
        webViewRef.current.injectJavaScript(`
          if (typeof map !== 'undefined' && map) {
            currentMapLook = 'gta6';
            map.setStyle("https://tiles.openfreemap.org/styles/liberty?look=gta6");
            var mapDiv = document.getElementById('map');
            if (mapDiv) mapDiv.style.backgroundColor = "#150928";
            document.body.style.backgroundColor = "#150928";
            if (typeof safeApplyGTA6Theme === 'function') {
              safeApplyGTA6Theme();
            }
          }
          true;
        `);
      } else {
        const styleUrl = MAPTILER_API_KEY
          ? (darkMode
              ? `https://api.maptiler.com/maps/streets-v2-dark/style.json?key=${MAPTILER_API_KEY}`
              : `https://api.maptiler.com/maps/streets-v2/style.json?key=${MAPTILER_API_KEY}`)
          : (darkMode
              ? 'https://tiles.openfreemap.org/styles/dark'
              : 'https://tiles.openfreemap.org/styles/liberty');
        const bg = darkMode ? '#0A0E17' : '#f0f0f0';

        webViewRef.current.injectJavaScript(`
          if (typeof map !== 'undefined' && map) {
            currentMapLook = 'standard';
            map.setStyle("${styleUrl}");
            var mapDiv = document.getElementById('map');
            if (mapDiv) mapDiv.style.backgroundColor = "${bg}";
            document.body.style.backgroundColor = "${bg}";
          }
          true;
        `);
      }
    }
  }, [darkMode, mapLook, mapReady]);

  const mapHtml = useMemo(() => {
    const initLat = initialCenter.latitude;
    const initLng = initialCenter.longitude;
    const initZoom = initialZoom;
    const brandColor = BRAND_COLOR;
    const initialStyle = initialMapLook === 'gta6'
      ? 'https://tiles.openfreemap.org/styles/liberty?look=gta6'
      : (MAPTILER_API_KEY
          ? (initialDarkMode
              ? `https://api.maptiler.com/maps/streets-v2-dark/style.json?key=${MAPTILER_API_KEY}`
              : `https://api.maptiler.com/maps/streets-v2/style.json?key=${MAPTILER_API_KEY}`)
          : (initialDarkMode
              ? 'https://tiles.openfreemap.org/styles/dark'
              : 'https://tiles.openfreemap.org/styles/liberty'));
    const initialBg = initialMapLook === 'gta6' ? '#150928' : (initialDarkMode ? '#0A0E17' : '#f0f0f0');

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link href="https://unpkg.com/maplibre-gl@4.1.2/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.1.2/dist/maplibre-gl.js"></script>
  <style>
    body { margin: 0; padding: 0; background: ${initialBg}; }
    #map { width: 100%; height: 100vh; background: ${initialBg}; }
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
    var currentMapLook = '${initialMapLook}';

    function applyGTA6Theme(mapInstance) {
      if (!mapInstance) return;
      try {
        var style = mapInstance.getStyle();
        if (!style || !style.layers) return;
        var bg = mapInstance.getLayer('background');
        if (!bg) return;

        var gtaLand = '#150928';
        var gtaWater = '#07152b';
        var gtaWaterway = '#00f0ff';
        var gtaPalmGreen = '#063830';
        var gtaBuilding = '#1f0d3d';
        var gtaBuildingOutline = '#ff007f';
        var gtaMotorway = '#ff007f';
        var gtaPrimary = '#00f0ff';
        var gtaSecondary = '#d946ef';
        var gtaMinor = '#6d28d9';
        var gtaService = '#3b0764';

        try { mapInstance.setPaintProperty('background', 'background-color', gtaLand); } catch(e){}
        try { mapInstance.setPaintProperty('water', 'fill-color', gtaWater); } catch(e){}
        if (mapInstance.getLayer('waterway_river')) { try { mapInstance.setPaintProperty('waterway_river', 'line-color', gtaWaterway); } catch(e){} }

        ['park', 'landcover_grass', 'landcover_wood', 'landuse_pitch', 'landuse_track'].forEach(function(id) {
          if (mapInstance.getLayer(id)) {
            try {
              mapInstance.setPaintProperty(id, 'fill-color', gtaPalmGreen);
              mapInstance.setPaintProperty(id, 'fill-opacity', 0.9);
            } catch(e){}
          }
        });

        if (mapInstance.getLayer('building')) {
          try {
            mapInstance.setPaintProperty('building', 'fill-color', gtaBuilding);
            mapInstance.setPaintProperty('building', 'fill-outline-color', gtaBuildingOutline);
          } catch(e){}
        }
        if (mapInstance.getLayer('building-3d')) {
          try {
            mapInstance.setPaintProperty('building-3d', 'fill-extrusion-color', gtaBuilding);
            mapInstance.setPaintProperty('building-3d', 'fill-extrusion-opacity', 0.95);
          } catch(e){}
        }

        style.layers.forEach(function(l) {
          if (l.type === 'fill' && (l.id.indexOf('landuse') === 0 || l.id.indexOf('landcover') === 0)) {
            if (l.id !== 'park' && l.id !== 'landcover_grass' && l.id !== 'landcover_wood') {
              try {
                mapInstance.setPaintProperty(l.id, 'fill-color', '#1a0d33');
                mapInstance.setPaintProperty(l.id, 'fill-opacity', 0.6);
              } catch(e){}
            }
          }
        });

        ['road_motorway', 'road_motorway_link', 'bridge_motorway', 'bridge_motorway_link'].forEach(function(id) {
          if (mapInstance.getLayer(id)) { try { mapInstance.setPaintProperty(id, 'line-color', gtaMotorway); } catch(e){} }
        });
        ['road_trunk_primary', 'bridge_trunk_primary'].forEach(function(id) {
          if (mapInstance.getLayer(id)) { try { mapInstance.setPaintProperty(id, 'line-color', gtaPrimary); } catch(e){} }
        });
        ['road_secondary_tertiary', 'bridge_secondary_tertiary'].forEach(function(id) {
          if (mapInstance.getLayer(id)) { try { mapInstance.setPaintProperty(id, 'line-color', gtaSecondary); } catch(e){} }
        });
        ['road_minor', 'road_link', 'bridge_street', 'bridge_link'].forEach(function(id) {
          if (mapInstance.getLayer(id)) { try { mapInstance.setPaintProperty(id, 'line-color', gtaMinor); } catch(e){} }
        });
        ['road_service_track', 'bridge_service_track'].forEach(function(id) {
          if (mapInstance.getLayer(id)) { try { mapInstance.setPaintProperty(id, 'line-color', gtaService); } catch(e){} }
        });

        style.layers.forEach(function(l) {
          if (l.type === 'line' && l.id.indexOf('_casing') !== -1) {
            try { mapInstance.setPaintProperty(l.id, 'line-color', gtaLand); } catch(e){}
          }
        });

        style.layers.forEach(function(l) {
          if (l.type === 'symbol') {
            try {
              mapInstance.setPaintProperty(l.id, 'text-color', '#fdf4ff');
              mapInstance.setPaintProperty(l.id, 'text-halo-color', '#3b0764');
              mapInstance.setPaintProperty(l.id, 'text-halo-width', 2);
            } catch(e){}
          }
        });

        if (mapInstance.getLayer('boundary_2')) { try { mapInstance.setPaintProperty('boundary_2', 'line-color', '#f43f5e'); } catch(e){} }
        if (mapInstance.getLayer('boundary_3')) { try { mapInstance.setPaintProperty('boundary_3', 'line-color', '#ec4899'); } catch(e){} }
      } catch(err) {
        console.warn('GTA6 theme apply error:', err);
      }
    }

    function safeApplyGTA6Theme(retries) {
      retries = retries || 0;
      if (!map || currentMapLook !== 'gta6') return;
      try {
        var bg = map.getLayer('background');
        if (!bg) {
          if (retries < 25) {
            setTimeout(function() { safeApplyGTA6Theme(retries + 1); }, 35);
          }
          return;
        }
        applyGTA6Theme(map);
      } catch(e) {
        if (retries < 25) {
          setTimeout(function() { safeApplyGTA6Theme(retries + 1); }, 35);
        }
      }
    }

    var map = new maplibregl.Map({
      container: 'map',
      style: '${initialStyle}',
      center: [${initLng}, ${initLat}],
      zoom: ${initZoom},
      attributionControl: false,
      interactive: ${interactive}
    });

    map.on('style.load', function() {
      if (currentMapLook === 'gta6') {
        safeApplyGTA6Theme();
      }
    });

    map.on('idle', function() {
      if (currentMapLook === 'gta6') {
        safeApplyGTA6Theme();
      }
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
  }, []);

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

          // Flush any pending center/fly-to queued before map was ready
          if (pendingCenterRef.current && webViewRef.current) {
            const { lat, lng, zoom: z } = pendingCenterRef.current;
            webViewRef.current.injectJavaScript(`
              if (typeof map !== 'undefined' && map) {
                map.flyTo({ center: [${lng}, ${lat}], zoom: ${z || 14} });
              }
              true;
            `);
            pendingCenterRef.current = null;
          }

          onMapReady?.();
        } else if (data.type === 'regionChange') {
          currentPositionRef.current = {
            lat: data.latitude,
            lng: data.longitude,
            zoom: data.zoom,
          };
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
