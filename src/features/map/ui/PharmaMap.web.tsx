/**
 * PharmaMap.web.tsx — Web implementation of map via Leaflet
 */
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';

import type { PharmaMapProps, PharmaMapRef, PharmaMarker } from './PharmaMap';
import { BRAND_COLOR } from '@/shared/config/constants';

export const PharmaMap = forwardRef<PharmaMapRef, PharmaMapProps>(
  function PharmaMapWeb(
    {
      center,
      zoom = 14,
      pharmacies,
      markers,
      userLocation,
      selectedPharmacyId,
      onPharmacySelect,
      onMarkerPress,
      onMapReady,
      onRegionChange,
      darkMode = true,
      mapLook = 'standard',
    },
    ref,
  ) {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const [mapReady, setMapReady] = useState(false);

    const effectiveMarkers: PharmaMarker[] = useMemo(() => {
      if (markers?.length) return markers;
      if (pharmacies?.length) {
        return pharmacies.map((p) => ({
          id: p.id,
          latitude: p.latitude,
          longitude: p.longitude,
          label: p.name,
          status: p.status,
          active: p.id === selectedPharmacyId,
        }));
      }
      return [];
    }, [markers, pharmacies, selectedPharmacyId]);

    useImperativeHandle(ref, () => ({
      centerOnLocation: (lat: number, lng: number, zoomLevel?: number) => {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ type: 'flyTo', lat, lng, zoom: zoomLevel || 14 }),
          '*'
        );
      },
      selectPharmacy: (id: string) => {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ type: 'selectMarker', id }),
          '*'
        );
      },
    }));

    useEffect(() => {
      const handleWindowMessage = (e: MessageEvent) => {
        try {
          const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
          if (data?.type === 'mapReady') {
            setMapReady(true);
            onMapReady?.();
          } else if (data?.type === 'markerPress') {
            onMarkerPress?.(data.id);
            onPharmacySelect?.(data.id);
          } else if (data?.type === 'regionChange') {
            onRegionChange?.({
              latitude: data.latitude,
              longitude: data.longitude,
              zoom: data.zoom,
            });
          }
        } catch {
          // ignore
        }
      };

      window.addEventListener('message', handleWindowMessage);
      return () => window.removeEventListener('message', handleWindowMessage);
    }, [onMapReady, onMarkerPress, onPharmacySelect, onRegionChange]);

    useEffect(() => {
      if (mapReady && iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            type: 'updateMarkers',
            markers: effectiveMarkers,
            userLocation: userLocation || null,
          }),
          '*'
        );
      }
    }, [effectiveMarkers, userLocation, mapReady]);

    const mapHtml = useMemo(() => {
      const initLat = center.latitude;
      const initLng = center.longitude;
      const brandColor = BRAND_COLOR;
      const tileUrl = darkMode
        ? 'https://api.maptiler.com/maps/streets-v2-dark/{z}/{x}/{y}.png?key=IzRzcILwvzBtgxFwUvz1'
        : 'https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=IzRzcILwvzBtgxFwUvz1';

      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    body, html { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: ${darkMode ? '#0A0E17' : '#F8FAFC'}; }
    #map { width: 100%; height: 100%; }
    .leaflet-control-attribution { display: none !important; }
    .marker-pharma { cursor: pointer; }
    .marker-pharma svg { transition: transform 0.2s ease; transform-origin: bottom center; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3)); }
    .marker-pharma:hover svg { transform: scale(1.15); }
    .marker-pharma.selected svg { transform: scale(1.25); filter: drop-shadow(0 0 8px ${brandColor}); }
    .marker-user {
      width: 18px; height: 18px; background: #0284c7; border: 3px solid #fff; border-radius: 50%;
      box-shadow: 0 2px 8px rgba(2, 132, 199, 0.5);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    function post(obj) {
      if (window.parent) {
        window.parent.postMessage(JSON.stringify(obj), '*');
      }
    }

    var map = L.map('map', {
      center: [${initLat}, ${initLng}],
      zoom: ${zoom},
      zoomControl: false,
      attributionControl: false
    });

    L.tileLayer('${tileUrl}', {
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(map);

    var currentMarkers = {};
    var userMarker = null;

    function getPinColor(status) {
      if (status === 'open') return '#10b981';
      if (status === 'closed') return '#ef4444';
      return '${brandColor}';
    }

    function createPinSvg(color) {
      return '<svg width="30" height="40" viewBox="0 0 30 40" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M15 0C6.716 0 0 6.716 0 15C0 26.25 15 40 15 40C15 40 30 26.25 30 15C30 6.716 23.284 0 15 0Z" fill="' + color + '"/>' +
        '<path d="M15 1C7.268 1 1 7.268 1 15C1 25.5 15 38.5 15 38.5C15 38.5 29 25.5 29 15C29 7.268 22.732 1 15 1Z" fill="' + color + '" stroke="white" stroke-width="1.5" stroke-opacity="0.3"/>' +
        '<circle cx="15" cy="15" r="9" fill="white"/>' +
        '<path d="M15 9V21M9 15H21" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round"/>' +
      '</svg>';
    }

    function updateMarkers(markers, userLoc) {
      for (var id in currentMarkers) {
        map.removeLayer(currentMarkers[id]);
      }
      currentMarkers = {};

      markers.forEach(function(item) {
        var icon = L.divIcon({
          className: 'marker-pharma' + (item.active ? ' selected' : ''),
          html: createPinSvg(getPinColor(item.status)),
          iconSize: [30, 40],
          iconAnchor: [15, 40]
        });
        var marker = L.marker([item.latitude, item.longitude], { icon: icon }).addTo(map);
        marker.on('click', function(e) {
          post({ type: 'markerPress', id: item.id });
        });
        currentMarkers[item.id] = marker;
      });

      if (userLoc) {
        if (userMarker) map.removeLayer(userMarker);
        var uicon = L.divIcon({
          className: 'marker-user',
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        userMarker = L.marker([userLoc.latitude, userLoc.longitude], { icon: uicon }).addTo(map);
      }
    }

    map.on('moveend', function() {
      var c = map.getCenter();
      post({
        type: 'regionChange',
        latitude: c.lat,
        longitude: c.lng,
        zoom: map.getZoom()
      });
    });

    window.addEventListener('message', function(e) {
      try {
        var d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (d.type === 'updateMarkers') {
          updateMarkers(d.markers, d.userLocation);
        } else if (d.type === 'flyTo') {
          map.flyTo([d.lat, d.lng], d.zoom || 14);
        } else if (d.type === 'selectMarker') {
          if (currentMarkers[d.id]) {
            var ll = currentMarkers[d.id].getLatLng();
            map.flyTo([ll.lat, ll.lng], 15);
          }
        }
      } catch(err) {}
    });

    map.whenReady(function() {
      post({ type: 'mapReady' });
    });
  </script>
</body>
</html>`;
    }, [center, zoom, darkMode]);

    return (
      <View style={styles.container}>
        <iframe
          ref={iframeRef as any}
          srcDoc={mapHtml}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
          }}
          title="PharmaFinder Map"
        />
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
});
