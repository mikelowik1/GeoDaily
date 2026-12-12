import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Layers, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Lang } from '../data/i18n';
import {
  NL_IJSSELMEER_COORDS,
  NL_OUTLINE_COORDS,
  NL_WADDEN_ISLANDS,
  NS_RAIL_EDGES,
  STATION_MAP,
} from '../data/dutchStations';
import { NL_MAJOR_RIVER_PATHS } from '../data/nlWaterData';

export type NlBasemapStyle = 'voyager' | 'positron';

interface NlLeafletPinMapProps {
  lang: Lang;
  defaultStyle: NlBasemapStyle;
  allowStyleToggle?: boolean;
  showRailOverlay?: boolean;
  pinCoords: [number, number] | null; // [lon, lat]
  targetCoords: [number, number] | null; // [lon, lat]
  targetLabel?: string;
  revealed: boolean;
  resetKey: string;
  userPinColor: string;
  targetPinColor: string;
  onPickCoords: (coords: [number, number]) => void;
  ariaLabel: string;
  testId?: string;
  className?: string;
}

const NL_CENTER: [number, number] = [52.18, 5.32];
const NL_DEFAULT_ZOOM = 7;
const MIN_ZOOM = 6;
const MAX_ZOOM = 16;
const NL_MAX_BOUNDS: L.LatLngBoundsExpression = [
  [49.8, 1.5],
  [54.4, 9.0],
];

// Scoped public browser key for CARTO raster basemaps (overridable via VITE_CARTO_API_KEY at build time)
const CARTO_API_KEY =
  (import.meta.env.VITE_CARTO_API_KEY as string | undefined)?.trim() ||
  'cb1_2b8h_1_f695c68a91cceef9f3bc4843';

const CARTO_KEY_QUERY = CARTO_API_KEY ? `?key=${encodeURIComponent(CARTO_API_KEY)}` : '';

const TILE_URLS = {
  voyager: `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`,
  positron: `https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`,
  dark: `https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`,
} as const;

export const NlLeafletPinMap: React.FC<NlLeafletPinMapProps> = ({
  lang,
  defaultStyle,
  allowStyleToggle = false,
  showRailOverlay = false,
  pinCoords,
  targetCoords,
  targetLabel,
  revealed,
  resetKey,
  userPinColor,
  targetPinColor,
  onPickCoords,
  ariaLabel,
  testId,
  className = 'h-[370px] sm:h-[470px]',
}) => {
  const [basemapStyle, setBasemapStyle] = useState<NlBasemapStyle>(defaultStyle);
  const [isDark, setIsDark] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const [currentZoom, setCurrentZoom] = useState<number>(NL_DEFAULT_ZOOM);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const fallbackLandLayersRef = useRef<L.Polygon[]>([]);
  const fallbackWaterLayersRef = useRef<L.Path[]>([]);
  const railLayerRef = useRef<L.LayerGroup | null>(null);
  const pinGroupRef = useRef<L.FeatureGroup | null>(null);

  const onPickRef = useRef(onPickCoords);
  const revealedRef = useRef(revealed);
  const isProgrammaticMoveRef = useRef(false);
  const userInteractedSinceFitRef = useRef(false);
  const lastResetKeyRef = useRef<string | null>(null);

  onPickRef.current = onPickCoords;
  revealedRef.current = revealed;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const pinLon = pinCoords ? pinCoords[0] : null;
  const pinLat = pinCoords ? pinCoords[1] : null;
  const targetLon = targetCoords ? targetCoords[0] : null;
  const targetLat = targetCoords ? targetCoords[1] : null;

  const fitResultCamera = useCallback(
    (animate = false) => {
      const map = mapRef.current;
      if (!map || targetLon === null || targetLat === null) return;

      isProgrammaticMoveRef.current = true;
      map.invalidateSize({ animate: false, pan: false });

      if (pinLon !== null && pinLat !== null) {
        const bounds = L.latLngBounds([
          [pinLat, pinLon],
          [targetLat, targetLon],
        ]);
        map.fitBounds(bounds, {
          padding: [56, 56],
          maxZoom: 12,
          animate,
        });
      } else {
        map.setView([targetLat, targetLon], 10, { animate });
      }
      setCurrentZoom(map.getZoom());
      window.setTimeout(() => {
        isProgrammaticMoveRef.current = false;
      }, 60);
    },
    [pinLon, pinLat, targetLon, targetLat]
  );

  // Initialize Leaflet map once and reuse smoothly across rounds & review clicks
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: true,
      doubleClickZoom: false,
      zoomSnap: 0.5,
      zoomDelta: 1,
      wheelPxPerZoomLevel: 85,
      zoomAnimation: false,
      markerZoomAnimation: false,
      fadeAnimation: false,
      maxBounds: NL_MAX_BOUNDS,
      maxBoundsViscosity: 0.7,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    }).setView(NL_CENTER, NL_DEFAULT_ZOOM);

    const fallbackPane = map.createPane('nlFallbackPane');
    fallbackPane.style.zIndex = '190';
    fallbackPane.style.pointerEvents = 'none';

    const toLatLngs = (coords: readonly [number, number][]): [number, number][] =>
      coords.map(([lon, lat]) => [lat, lon]);

    const darkNow =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const landFill = darkNow ? '#1A2940' : '#F8FAF5';
    const landStroke = darkNow ? '#3B506B' : '#9EB3C8';
    const waterStroke = darkNow ? '#2563EB' : '#60A5FA';
    const waterFill = darkNow ? '#0D1E35' : '#BFDBFE';

    const landLayers: L.Polygon[] = [];
    const waterLayers: L.Path[] = [];

    landLayers.push(
      L.polygon(toLatLngs(NL_OUTLINE_COORDS), {
        pane: 'nlFallbackPane',
        color: landStroke,
        weight: 1.4,
        fillColor: landFill,
        fillOpacity: 1,
        interactive: false,
      }).addTo(map)
    );

    NL_WADDEN_ISLANDS.forEach((island) => {
      landLayers.push(
        L.polygon(toLatLngs(island), {
          pane: 'nlFallbackPane',
          color: landStroke,
          weight: 1.1,
          fillColor: landFill,
          fillOpacity: 1,
          interactive: false,
        }).addTo(map)
      );
    });

    waterLayers.push(
      L.polygon(toLatLngs(NL_IJSSELMEER_COORDS), {
        pane: 'nlFallbackPane',
        color: waterStroke,
        weight: 1,
        fillColor: waterFill,
        fillOpacity: 1,
        interactive: false,
      }).addTo(map)
    );

    NL_MAJOR_RIVER_PATHS.forEach((river) => {
      waterLayers.push(
        L.polyline(toLatLngs(river), {
          pane: 'nlFallbackPane',
          color: waterStroke,
          weight: 2,
          opacity: 0.75,
          interactive: false,
        }).addTo(map)
      );
    });

    fallbackLandLayersRef.current = landLayers;
    fallbackWaterLayersRef.current = waterLayers;

    const railGroup = L.layerGroup().addTo(map);
    const pinGroup = L.featureGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (revealedRef.current) return;
      const lat = Math.max(-85, Math.min(85, e.latlng.lat));
      const lon = Math.max(-180, Math.min(180, e.latlng.lng));
      onPickRef.current([lon, lat]);
    });

    const markUserInteraction = () => {
      if (!isProgrammaticMoveRef.current) {
        userInteractedSinceFitRef.current = true;
      }
      setCurrentZoom(map.getZoom());
    };

    map.on('zoomend', markUserInteraction);
    map.on('dragend', markUserInteraction);

    mapRef.current = map;
    railLayerRef.current = railGroup;
    pinGroupRef.current = pinGroup;
    setCurrentZoom(map.getZoom());

    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.invalidateSize({ animate: false, pan: false }))
        : null;
    if (resizeObs && containerRef.current) {
      resizeObs.observe(containerRef.current);
    }

    const timer = window.setTimeout(() => map.invalidateSize({ animate: false, pan: false }), 100);

    return () => {
      window.clearTimeout(timer);
      resizeObs?.disconnect();
      map.stop();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      fallbackLandLayersRef.current = [];
      fallbackWaterLayersRef.current = [];
      railLayerRef.current = null;
      pinGroupRef.current = null;
    };
  }, []);

  // Enable double-click zoom once result is revealed
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (revealed) {
      map.doubleClickZoom.enable();
    } else {
      map.doubleClickZoom.disable();
    }
  }, [revealed]);

  // Sync offline fallback colors with light/dark theme
  useEffect(() => {
    const landFill = isDark ? '#1A2940' : '#F8FAF5';
    const landStroke = isDark ? '#3B506B' : '#9EB3C8';
    const waterStroke = isDark ? '#2563EB' : '#60A5FA';
    const waterFill = isDark ? '#0D1E35' : '#BFDBFE';
    fallbackLandLayersRef.current.forEach((l) =>
      l.setStyle({ color: landStroke, fillColor: landFill })
    );
    fallbackWaterLayersRef.current.forEach((l) =>
      l.setStyle({ color: waterStroke, fillColor: waterFill })
    );
  }, [isDark]);

  // Attach or swap label-free CARTO tile layer when style or theme changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    const tileUrl = isDark
      ? TILE_URLS.dark
      : basemapStyle === 'voyager'
        ? TILE_URLS.voyager
        : TILE_URLS.positron;

    const retryTimers = new Set<number>();

    const layer = L.tileLayer(tileUrl, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: MAX_ZOOM,
      maxNativeZoom: MAX_ZOOM,
      minZoom: MIN_ZOOM,
      keepBuffer: 4,
      updateWhenZooming: true,
      updateWhenIdle: false,
    });

    layer.on('tileload', (e) => {
      const tile = (e as { tile?: HTMLImageElement }).tile;
      if (tile) {
        tile.classList.add('leaflet-tile-loaded');
        tile.style.opacity = '1';
        tile.style.visibility = 'visible';
        delete tile.dataset.retryCount;
      }
    });

    layer.on('tileerror', (e) => {
      const tile = (e as { tile?: HTMLImageElement }).tile;
      if (!tile) return;

      const currentSrc = tile.src;
      if (!currentSrc || currentSrc.startsWith('data:')) return;

      const attempt = Number(tile.dataset.retryCount ?? '0');
      if (attempt < 2) {
        const nextAttempt = attempt + 1;
        tile.dataset.retryCount = String(nextAttempt);
        const timerId = window.setTimeout(() => {
          retryTimers.delete(timerId);
          if (!tile.isConnected) return;
          try {
            const url = new URL(currentSrc);
            url.searchParams.set('dg_retry', String(nextAttempt));
            tile.src = url.toString();
          } catch {
            const sep = currentSrc.includes('?') ? '&' : '?';
            tile.src = `${currentSrc}${sep}dg_retry=${nextAttempt}`;
          }
        }, nextAttempt * 350);
        retryTimers.add(timerId);
      } else {
        tile.style.opacity = '0';
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;

    return () => {
      retryTimers.forEach((id) => window.clearTimeout(id));
      retryTimers.clear();
    };
  }, [basemapStyle, isDark]);

  // Draw optional unlabeled NS rail network corridors
  useEffect(() => {
    const group = railLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showRailOverlay) return;

    const strokeColor = isDark ? '#60A5FA' : '#1E3A8A';
    NS_RAIL_EDGES.forEach((edge) => {
      const a = STATION_MAP.get(edge.from);
      const b = STATION_MAP.get(edge.to);
      if (!a || !b) return;
      L.polyline(
        [
          [a.lat, a.lon],
          [b.lat, b.lon],
        ],
        {
          color: strokeColor,
          weight: 2,
          opacity: isDark ? 0.36 : 0.28,
          interactive: false,
        }
      ).addTo(group);
    });
  }, [showRailOverlay, isDark]);

  // Reset view when advancing to a fresh unrevealed round
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (lastResetKeyRef.current === resetKey) return;
    lastResetKeyRef.current = resetKey;
    userInteractedSinceFitRef.current = false;

    if (!revealed) {
      isProgrammaticMoveRef.current = true;
      map.invalidateSize({ animate: false, pan: false });
      map.setView(NL_CENTER, NL_DEFAULT_ZOOM, { animate: false });
      setCurrentZoom(NL_DEFAULT_ZOOM);
      window.setTimeout(() => {
        isProgrammaticMoveRef.current = false;
      }, 60);
    }
  }, [resetKey, revealed]);

  // Draw player pin, error line, and revealed target marker
  useEffect(() => {
    const map = mapRef.current;
    const group = pinGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (revealed && pinLon !== null && pinLat !== null && targetLon !== null && targetLat !== null) {
      L.polyline(
        [
          [pinLat, pinLon],
          [targetLat, targetLon],
        ],
        {
          color: isDark ? '#93C5FD' : '#003082',
          weight: 3,
          dashArray: '7, 6',
          opacity: 0.9,
          interactive: false,
        }
      ).addTo(group);
    }

    if (pinLon !== null && pinLat !== null) {
      L.circleMarker([pinLat, pinLon], {
        radius: 8,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: userPinColor,
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);
    }

    if (revealed && targetLon !== null && targetLat !== null) {
      L.circleMarker([targetLat, targetLon], {
        radius: 16,
        color: targetPinColor,
        weight: 1.5,
        fillColor: targetPinColor,
        fillOpacity: 0.22,
        interactive: false,
      }).addTo(group);

      const targetMarker = L.circleMarker([targetLat, targetLon], {
        radius: 7.5,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: targetPinColor,
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);

      if (targetLabel) {
        targetMarker.bindTooltip(targetLabel, {
          permanent: true,
          direction: 'top',
          offset: [0, -10],
          className: 'spoor-station-tooltip',
        });
      }
    }
  }, [
    pinLon,
    pinLat,
    targetLon,
    targetLat,
    targetLabel,
    revealed,
    userPinColor,
    targetPinColor,
    isDark,
  ]);

  // Dedicated auto-zoom on result reveal and post-game round review
  useEffect(() => {
    if (!revealed || targetLon === null || targetLat === null) return;
    userInteractedSinceFitRef.current = false;
    fitResultCamera(false);

    const settleTimer = window.setTimeout(() => {
      if (!userInteractedSinceFitRef.current) {
        fitResultCamera(false);
      }
    }, 150);

    return () => window.clearTimeout(settleTimer);
  }, [revealed, resetKey, pinLon, pinLat, targetLon, targetLat, fitResultCamera]);

  const handleZoomIn = () => {
    const map = mapRef.current;
    if (!map) return;
    userInteractedSinceFitRef.current = true;
    map.invalidateSize({ animate: false, pan: false });
    map.setZoom(Math.min(MAX_ZOOM, map.getZoom() + 1), { animate: false });
    setCurrentZoom(map.getZoom());
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (!map) return;
    userInteractedSinceFitRef.current = true;
    map.invalidateSize({ animate: false, pan: false });
    map.setZoom(Math.max(MIN_ZOOM, map.getZoom() - 1), { animate: false });
    setCurrentZoom(map.getZoom());
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    userInteractedSinceFitRef.current = true;
    isProgrammaticMoveRef.current = true;
    map.invalidateSize({ animate: false, pan: false });
    map.setView(NL_CENTER, NL_DEFAULT_ZOOM, { animate: false });
    setCurrentZoom(NL_DEFAULT_ZOOM);
    window.setTimeout(() => {
      isProgrammaticMoveRef.current = false;
    }, 60);
  };

  const handleFocusResult = () => {
    userInteractedSinceFitRef.current = false;
    fitResultCamera(false);
  };

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      data-testid={testId}
      aria-label={ariaLabel}
      className={`relative w-full overflow-hidden bg-[#D9E8F5] dark:bg-[#0D1E35] ${
        revealed ? '' : '[&_.leaflet-container]:cursor-crosshair'
      } ${className}`}
    >
      {/* Keep containerRef className static so React never wipes Leaflet's .leaflet-container classes on re-render */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-right Map Controls (Style Toggle + Focus Result + Recenter) */}
      <div
        className="pointer-events-auto absolute top-3 right-3 z-[400] flex items-center gap-1.5"
        onMouseDown={stopBubble}
        onClick={stopBubble}
        onDoubleClick={stopBubble}
      >
        {allowStyleToggle && !isDark && (
          <button
            type="button"
            onClick={() => setBasemapStyle((s) => (s === 'voyager' ? 'positron' : 'voyager'))}
            title={lang === 'nl' ? 'Wissel kaartstijl' : 'Switch basemap style'}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white/95 px-3 text-xs font-semibold text-[#0F1B2D] shadow-sm transition-colors hover:bg-[#F1F4F8]"
          >
            <Layers className="h-4 w-4 text-[#003082]" aria-hidden="true" />
            <span>
              {basemapStyle === 'voyager'
                ? lang === 'nl'
                  ? 'Landschap'
                  : 'Terrain'
                : lang === 'nl'
                  ? 'Licht'
                  : 'Light'}
            </span>
          </button>
        )}
        {revealed && targetCoords && (
          <button
            type="button"
            onClick={handleFocusResult}
            title={lang === 'nl' ? 'Zoom in op resultaat' : 'Zoom to result'}
            aria-label={lang === 'nl' ? 'Zoom in op resultaat' : 'Zoom to result'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4DCE6] bg-white/95 text-[#003082] shadow-sm transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#111B2E]/95 dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
          >
            <Crosshair className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={handleRecenter}
          title={lang === 'nl' ? 'Kaart centreren op Nederland' : 'Recenter map on the Netherlands'}
          aria-label={lang === 'nl' ? 'Kaart centreren' : 'Recenter map'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4DCE6] bg-white/95 text-[#003082] shadow-sm transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#111B2E]/95 dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-right Custom Accessible Zoom Buttons */}
      <div
        className="pointer-events-auto absolute right-3 bottom-7 z-[400] flex flex-col overflow-hidden rounded-lg border border-[#CBD5E1] bg-white/95 shadow-sm dark:border-[#334155] dark:bg-[#111B2E]/95"
        onMouseDown={stopBubble}
        onClick={stopBubble}
        onDoubleClick={stopBubble}
      >
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={currentZoom >= MAX_ZOOM}
          aria-label={lang === 'nl' ? 'Inzoomen' : 'Zoom in'}
          title={lang === 'nl' ? 'Inzoomen' : 'Zoom in'}
          className="flex h-9 w-9 items-center justify-center border-b border-[#E2E8F0] text-[#0F1B2D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#243247] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
        >
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={currentZoom <= MIN_ZOOM}
          aria-label={lang === 'nl' ? 'Uitzoomen' : 'Zoom out'}
          title={lang === 'nl' ? 'Uitzoomen' : 'Zoom out'}
          className="flex h-9 w-9 items-center justify-center text-[#0F1B2D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
        >
          <ZoomOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Subtle Label-Free Hint Pill Bottom-Left */}
      {!revealed && !pinCoords && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-[74%] rounded-lg border border-[#D4DCE6] bg-white/92 px-3 py-1.5 text-xs font-medium text-[#334155] shadow-sm dark:border-[#334155] dark:bg-[#111B2E]/92 dark:text-[#CBD5E1]">
          {lang === 'nl'
            ? 'Klik op de kaart om je pin te plaatsen · scroll om in te zoomen'
            : 'Click the map to drop your pin · scroll to zoom'}
        </div>
      )}
    </div>
  );
};
