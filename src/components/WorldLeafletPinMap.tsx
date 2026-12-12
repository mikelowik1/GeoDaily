import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { geoInterpolate } from 'd3-geo';
import { Layers, RotateCcw } from 'lucide-react';
import { Lang } from '../data/i18n';
import { RegionFilter } from '../engine/hubHelpers';
import { getWorldFeatures } from '../utils/worldGeo';

export type WorldBasemapStyle = 'voyager' | 'positron';

interface WorldLeafletPinMapProps {
  lang: Lang;
  region?: RegionFilter;
  defaultStyle?: WorldBasemapStyle;
  allowStyleToggle?: boolean;
  showEquator?: boolean;
  showTropics?: boolean;
  showPrimeMeridian?: boolean;
  originCoords?: [number, number] | null; // [lon, lat] (e.g. Antipode origin)
  originLabel?: string;
  originPinColor?: string;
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

interface WorldLeafletCanvasProps extends Omit<WorldLeafletPinMapProps, 'defaultStyle'> {
  basemapStyle: WorldBasemapStyle;
  isDark: boolean;
  onToggleStyle: () => void;
}

const WORLD_CENTER: [number, number] = [20, 10];
const WORLD_ZOOM = 2;
const EUROPE_CENTER: [number, number] = [52.5, 13.5];
const EUROPE_ZOOM = 4;

const WORLD_MAX_BOUNDS: L.LatLngBoundsExpression = [
  [-82, -210],
  [84, 210],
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

function normalizeLon(lon: number): number {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 && lon > 0 ? 180 : wrapped;
}

/**
 * Generates geodesic great-circle polyline segments in [lat, lon] format,
 * splitting cleanly whenever consecutive longitudes cross the antimeridian (±180°).
 */
function buildGeodesicSegments(
  from: [number, number],
  to: [number, number],
  steps = 48
): [number, number][][] {
  const interp = geoInterpolate(from, to);
  const segments: [number, number][][] = [];
  let current: [number, number][] = [];
  let prevLon: number | null = null;

  for (let i = 0; i <= steps; i++) {
    const [rawLon, lat] = interp(i / steps);
    const lon = normalizeLon(rawLon);
    if (prevLon !== null && Math.abs(lon - prevLon) > 180) {
      if (current.length > 1) segments.push(current);
      current = [[lat, lon]];
    } else {
      current.push([lat, lon]);
    }
    prevLon = lon;
  }
  if (current.length > 1) segments.push(current);
  return segments;
}

function ringCrossesAntimeridian(ring: readonly number[][]): boolean {
  if (ring.length < 2) return false;
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) return true;
  }
  return Math.abs(ring[0][0] - ring[ring.length - 1][0]) > 180;
}

/**
 * Filters antimeridian-wrapping rings out of Natural Earth 110m polygons so the
 * offline-only fallback vector layer never renders horizontal streaks across Web Mercator.
 */
function buildSafeOfflineFeatures(): GeoJSON.FeatureCollection {
  const rawFeatures = getWorldFeatures();
  const safeFeatures: GeoJSON.Feature[] = [];

  for (const feat of rawFeatures) {
    const geom = feat.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      if (!geom.coordinates.some(ringCrossesAntimeridian)) {
        safeFeatures.push(feat as GeoJSON.Feature);
      }
    } else if (geom.type === 'MultiPolygon') {
      const cleanPolys = geom.coordinates.filter(
        (poly) => !poly.some(ringCrossesAntimeridian)
      );
      if (cleanPolys.length > 0) {
        safeFeatures.push({
          ...feat,
          geometry: { type: 'MultiPolygon', coordinates: cleanPolys },
        } as GeoJSON.Feature);
      }
    }
  }

  return { type: 'FeatureCollection', features: safeFeatures };
}

/**
 * Inner Leaflet canvas keyed by `${resetKey}-${region}` so every new round mounts
 * a guaranteed fresh CARTO tile layer and camera (identical to Round 1) with zero
 * stale zoom/prune state between rounds.
 */
const WorldLeafletCanvas: React.FC<WorldLeafletCanvasProps> = ({
  lang,
  region = 'World',
  basemapStyle,
  isDark,
  allowStyleToggle = true,
  onToggleStyle,
  showEquator = false,
  showTropics = false,
  showPrimeMeridian = false,
  originCoords = null,
  originLabel,
  originPinColor = '#003082',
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
  className = 'h-[370px] sm:h-[460px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const fallbackPaneRef = useRef<HTMLElement | null>(null);
  const fallbackLayerRef = useRef<L.GeoJSON | null>(null);
  const graticuleGroupRef = useRef<L.LayerGroup | null>(null);
  const pinGroupRef = useRef<L.FeatureGroup | null>(null);
  const onPickRef = useRef(onPickCoords);
  const revealedRef = useRef(revealed);
  const lastFittedRevealKeyRef = useRef<string | null>(null);

  onPickRef.current = onPickCoords;
  revealedRef.current = revealed;

  const getDefaultView = (): { center: [number, number]; zoom: number } =>
    region === 'Europe'
      ? { center: EUROPE_CENTER, zoom: EUROPE_ZOOM }
      : { center: WORLD_CENTER, zoom: WORLD_ZOOM };

  // Initialize fresh Leaflet map once per round instance
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initial =
      region === 'Europe'
        ? { center: EUROPE_CENTER, zoom: EUROPE_ZOOM }
        : { center: WORLD_CENTER, zoom: WORLD_ZOOM };

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: true,
      zoomAnimation: false,
      markerZoomAnimation: false,
      fadeAnimation: true,
      worldCopyJump: true,
      maxBounds: WORLD_MAX_BOUNDS,
      maxBoundsViscosity: 0.7,
      minZoom: 2,
      maxZoom: 12,
    }).setView(initial.center, initial.zoom);

    // Offline-only vector fallback pane stays hidden while online CARTO tiles render cleanly
    const fallbackPane = map.createPane('worldFallbackPane');
    fallbackPane.style.zIndex = '190';
    fallbackPane.style.pointerEvents = 'none';
    fallbackPane.style.display =
      typeof navigator !== 'undefined' && navigator.onLine === false ? '' : 'none';
    fallbackPaneRef.current = fallbackPane;

    try {
      const fallbackLayer = L.geoJSON(buildSafeOfflineFeatures(), {
        pane: 'worldFallbackPane',
        interactive: false,
        style: {
          color: isDark ? '#3B506B' : '#9EB3C8',
          weight: 0.8,
          fillColor: isDark ? '#1A2940' : '#F4F6F9',
          fillOpacity: 1,
        },
      }).addTo(map);
      fallbackLayerRef.current = fallbackLayer;
    } catch {
      // Ignore fallback mesh failure if geometry is unavailable
    }

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const graticuleGroup = L.layerGroup().addTo(map);
    const pinGroup = L.featureGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (revealedRef.current) return;
      const lat = Math.max(-85, Math.min(85, e.latlng.lat));
      const lon = normalizeLon(e.latlng.lng);
      onPickRef.current([lon, lat]);
    });

    mapRef.current = map;
    graticuleGroupRef.current = graticuleGroup;
    pinGroupRef.current = pinGroup;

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
      fallbackPaneRef.current = null;
      fallbackLayerRef.current = null;
      graticuleGroupRef.current = null;
      pinGroupRef.current = null;
      lastFittedRevealKeyRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep offline vector fallback colors in sync with light/dark theme
  useEffect(() => {
    fallbackLayerRef.current?.setStyle({
      color: isDark ? '#3B506B' : '#9EB3C8',
      fillColor: isDark ? '#1A2940' : '#F4F6F9',
    });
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
    let permanentErrors = 0;
    let loadedTiles = 0;

    const layer = L.tileLayer(tileUrl, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 12,
      minZoom: 2,
      keepBuffer: 4,
      updateWhenZooming: true,
      updateWhenIdle: false,
    });

    layer.on('tileload', (e) => {
      loadedTiles += 1;
      const tile = (e as { tile?: HTMLImageElement }).tile;
      if (tile) {
        tile.classList.add('leaflet-tile-loaded');
        tile.style.opacity = '1';
        tile.style.visibility = 'visible';
        delete tile.dataset.retryCount;
      }
      if (fallbackPaneRef.current) {
        fallbackPaneRef.current.style.display = 'none';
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
        permanentErrors += 1;
        // Only expose offline vector fallback when tiles genuinely cannot be reached at all
        if (permanentErrors >= 4 && loadedTiles === 0 && fallbackPaneRef.current) {
          fallbackPaneRef.current.style.display = '';
        }
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;

    return () => {
      retryTimers.forEach((id) => window.clearTimeout(id));
      retryTimers.clear();
    };
  }, [basemapStyle, isDark]);

  // Draw optional geographic graticules (Equator, Tropics, Prime Meridian)
  useEffect(() => {
    const group = graticuleGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (showEquator) {
      L.polyline(
        [
          [0, -180],
          [0, 180],
        ],
        {
          color: isDark ? '#F59E0B' : '#B45309',
          weight: 1.4,
          dashArray: '6, 5',
          opacity: isDark ? 0.55 : 0.48,
          interactive: false,
        }
      ).addTo(group);
    }

    if (showTropics) {
      const tropicColor = '#64748B';
      [23.436, -23.436].forEach((lat) => {
        L.polyline(
          [
            [lat, -180],
            [lat, 180],
          ],
          {
            color: tropicColor,
            weight: 1,
            dashArray: '3, 5',
            opacity: isDark ? 0.45 : 0.4,
            interactive: false,
          }
        ).addTo(group);
      });
    }

    if (showPrimeMeridian) {
      L.polyline(
        [
          [-82, 0],
          [82, 0],
        ],
        {
          color: isDark ? '#60A5FA' : '#1D4ED8',
          weight: 1.2,
          dashArray: '4, 5',
          opacity: isDark ? 0.45 : 0.35,
          interactive: false,
        }
      ).addTo(group);
    }
  }, [showEquator, showTropics, showPrimeMeridian, isDark]);

  // Primitive coordinate scalars so freshly created [lon, lat] arrays never re-trigger zoom effects
  const originLon = originCoords ? originCoords[0] : null;
  const originLat = originCoords ? originCoords[1] : null;
  const pinLon = pinCoords ? pinCoords[0] : null;
  const pinLat = pinCoords ? pinCoords[1] : null;
  const targetLon = targetCoords ? targetCoords[0] : null;
  const targetLat = targetCoords ? targetCoords[1] : null;

  // Draw origin marker (if any), player pin, geodesic error arc, and revealed target marker
  useEffect(() => {
    const map = mapRef.current;
    const group = pinGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (originLon !== null && originLat !== null) {
      L.circleMarker([originLat, originLon], {
        radius: 13,
        color: originPinColor,
        weight: 1.5,
        fillColor: originPinColor,
        fillOpacity: 0.18,
        interactive: false,
      }).addTo(group);

      const originMarker = L.circleMarker([originLat, originLon], {
        radius: 6.5,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: originPinColor,
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);

      if (originLabel) {
        originMarker.bindTooltip(originLabel, {
          permanent: true,
          direction: 'top',
          offset: [0, -10],
          className: 'spoor-station-tooltip',
        });
      }
    }

    if (revealed && pinLon !== null && pinLat !== null && targetLon !== null && targetLat !== null) {
      const segments = buildGeodesicSegments([pinLon, pinLat], [targetLon, targetLat], 52);
      segments.forEach((seg) => {
        L.polyline(seg, {
          color: isDark ? '#93C5FD' : '#003082',
          weight: 2.8,
          dashArray: '7, 6',
          opacity: 0.92,
          interactive: false,
        }).addTo(group);
      });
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

      if (pinLon !== null && pinLat !== null) {
        const revealFitKey = `${resetKey}|${pinLon.toFixed(4)},${pinLat.toFixed(4)}|${targetLon.toFixed(4)},${targetLat.toFixed(4)}`;
        if (lastFittedRevealKeyRef.current !== revealFitKey) {
          const lonDelta = Math.abs(pinLon - targetLon);
          const rafId = window.requestAnimationFrame(() => {
            if (mapRef.current !== map) return;
            lastFittedRevealKeyRef.current = revealFitKey;
            map.invalidateSize({ animate: false, pan: false });
            if (lonDelta <= 170) {
              const bounds = L.latLngBounds([
                [pinLat, pinLon],
                [targetLat, targetLon],
              ]);
              map.fitBounds(bounds, {
                padding: [56, 56],
                maxZoom: region === 'Europe' ? 6 : 5,
                animate: false,
              });
            } else {
              map.setView([targetLat, targetLon], 2, { animate: false });
            }
          });
          return () => window.cancelAnimationFrame(rafId);
        }
      }
    }
  }, [
    originLon,
    originLat,
    originLabel,
    originPinColor,
    pinLon,
    pinLat,
    targetLon,
    targetLat,
    targetLabel,
    revealed,
    resetKey,
    userPinColor,
    targetPinColor,
    isDark,
    region,
  ]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const view = getDefaultView();
    map.invalidateSize({ animate: false, pan: false });
    map.setView(view.center, view.zoom, { animate: false });
  };

  return (
    <div
      data-testid={testId}
      aria-label={ariaLabel}
      className={`relative w-full overflow-hidden bg-[#D9E8F5] dark:bg-[#0D1E35] ${className}`}
    >
      <div
        ref={containerRef}
        className={`h-full w-full ${revealed ? '' : '[&_.leaflet-container]:cursor-crosshair'}`}
        style={{ cursor: revealed ? 'grab' : 'crosshair' }}
      />

      {/* Top-right Map Controls (44px touch targets) */}
      <div className="pointer-events-auto absolute top-3 right-3 z-[400] flex items-center gap-1.5">
        {allowStyleToggle && !isDark && (
          <button
            type="button"
            onClick={onToggleStyle}
            title={lang === 'nl' ? 'Wissel kaartstijl' : 'Switch basemap style'}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white/95 px-3 text-xs font-semibold text-[#0F1B2D] shadow-sm transition-colors hover:bg-[#F1F4F8]"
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
        <button
          type="button"
          onClick={handleRecenter}
          title={
            region === 'Europe'
              ? lang === 'nl'
                ? 'Kaart centreren op Europa'
                : 'Recenter map on Europe'
              : lang === 'nl'
                ? 'Kaart centreren op wereld'
                : 'Recenter world map'
          }
          aria-label={lang === 'nl' ? 'Kaart centreren' : 'Recenter map'}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D4DCE6] bg-white/95 text-[#003082] shadow-sm transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#111B2E]/95 dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Subtle Label-Free Hint Bottom-Left */}
      {!revealed && !pinCoords && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-[78%] rounded-lg border border-[#D4DCE6] bg-white/92 px-3 py-1.5 text-xs font-medium text-[#334155] shadow-sm dark:border-[#334155] dark:bg-[#111B2E]/92 dark:text-[#CBD5E1]">
          {lang === 'nl'
            ? 'Klik op de kaart om je pin te plaatsen · scroll om in te zoomen'
            : 'Click the map to drop your pin · scroll to zoom'}
        </div>
      )}
    </div>
  );
};

export const WorldLeafletPinMap: React.FC<WorldLeafletPinMapProps> = (props) => {
  const { defaultStyle = 'voyager', resetKey, region = 'World' } = props;
  const [basemapStyle, setBasemapStyle] = useState<WorldBasemapStyle>(defaultStyle);
  const [isDark, setIsDark] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <WorldLeafletCanvas
      key={`${resetKey}-${region}`}
      {...props}
      region={region}
      basemapStyle={basemapStyle}
      isDark={isDark}
      onToggleStyle={() => setBasemapStyle((s) => (s === 'voyager' ? 'positron' : 'voyager'))}
    />
  );
};
