import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { EyeOff, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Lang } from '../../../data/i18n';
import {
  NL_IJSSELMEER_COORDS,
  NL_OUTLINE_COORDS,
  NL_WADDEN_ISLANDS,
} from '../../../data/dutchStations';
import {
  RouteItem,
  SPOORDLE_ROUTES,
  cleanStationName,
  getStationCoords,
} from '../../../engine/spoordleLogic';

interface RouteMapProps {
  route?: RouteItem | null;
  allRoutes?: readonly RouteItem[];
  revealed?: boolean;
  blindMode?: boolean;
  colorblind?: boolean;
  lang?: Lang;
  compact?: boolean;
  className?: string;
}

const MIN_ZOOM = 6;
const MAX_ZOOM = 15;

export const RouteMap: React.FC<RouteMapProps> = ({
  route,
  allRoutes = SPOORDLE_ROUTES,
  revealed = false,
  blindMode = false,
  colorblind = false,
  lang = 'nl',
  compact = false,
  className = 'h-[300px] lg:h-[430px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const featureGroupRef = useRef<L.FeatureGroup | null>(null);
  const fallbackLandRef = useRef<L.Polygon[]>([]);
  const fallbackWaterRef = useRef<L.Polygon | null>(null);
  const isProgrammaticMoveRef = useRef(false);
  const userInteractedRef = useRef(false);

  const [currentZoom, setCurrentZoom] = useState<number>(7);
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

  const fitRouteBounds = useCallback(() => {
    const map = mapRef.current;
    const group = featureGroupRef.current;
    if (!map || !group) return;
    const bounds = group.getBounds();
    if (!bounds.isValid()) return;
    isProgrammaticMoveRef.current = true;
    map.invalidateSize({ animate: false, pan: false });
    map.fitBounds(bounds, {
      padding: compact ? [28, 28] : [46, 46],
      maxZoom: compact ? 9 : 12,
      animate: false,
    });
    setCurrentZoom(map.getZoom());
    window.setTimeout(() => {
      isProgrammaticMoveRef.current = false;
    }, 60);
  }, [compact]);

  // Initialize Leaflet map once with keyless Dutch Kadaster PDOK BRT-Achtergrondkaart Grijs
  // plus an offline vector Netherlands polygon underneath so offline/train play never shows a blank canvas.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: !compact,
      scrollWheelZoom: !compact,
      doubleClickZoom: !compact,
      dragging: !compact,
      zoomSnap: 0.5,
      zoomDelta: 1,
      wheelPxPerZoomLevel: 85,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      zoomAnimation: false,
      markerZoomAnimation: false,
      fadeAnimation: false,
    }).setView([52.15, 5.29], 7);

    // Offline vector fallback pane sits strictly below tiles (zIndex 190 < tilePane 200)
    const fallbackPane = map.createPane('nlFallbackPane');
    fallbackPane.style.zIndex = '190';
    fallbackPane.style.pointerEvents = 'none';

    const toLatLngs = (coords: readonly [number, number][]): [number, number][] =>
      coords.map(([lon, lat]) => [lat, lon]);

    const darkNow =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const landFill = darkNow ? '#1A2940' : '#FFFFFF';
    const landStroke = darkNow ? '#3B506B' : '#9EB3C8';
    const waterFill = darkNow ? '#0F1E33' : '#DCE8F4';

    const landPolys: L.Polygon[] = [];
    landPolys.push(
      L.polygon(toLatLngs(NL_OUTLINE_COORDS), {
        pane: 'nlFallbackPane',
        color: landStroke,
        weight: 1.5,
        fillColor: landFill,
        fillOpacity: 1,
        interactive: false,
      }).addTo(map)
    );

    NL_WADDEN_ISLANDS.forEach((island) => {
      landPolys.push(
        L.polygon(toLatLngs(island), {
          pane: 'nlFallbackPane',
          color: landStroke,
          weight: 1.2,
          fillColor: landFill,
          fillOpacity: 1,
          interactive: false,
        }).addTo(map)
      );
    });

    const waterPoly = L.polygon(toLatLngs(NL_IJSSELMEER_COORDS), {
      pane: 'nlFallbackPane',
      color: landStroke,
      weight: 1,
      fillColor: waterFill,
      fillOpacity: 1,
      interactive: false,
    }).addTo(map);

    fallbackLandRef.current = landPolys;
    fallbackWaterRef.current = waterPoly;

    // Original Spoor-dle PDOK BRT-Achtergrondkaart Grijs WMTS layer
    const pdokTiles = L.tileLayer(
      'https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/grijs/EPSG:3857/{z}/{x}/{y}.png',
      {
        attribution:
          'Kaartgegevens &copy; <a href="https://www.kadaster.nl" target="_blank" rel="noreferrer">Kadaster</a> (PDOK)',
        maxZoom: MAX_ZOOM,
        maxNativeZoom: MAX_ZOOM,
        minZoom: MIN_ZOOM,
        keepBuffer: 4,
        updateWhenZooming: true,
        updateWhenIdle: false,
      }
    );
    pdokTiles.on('tileerror', (e) => {
      const tile = (e as { tile?: HTMLImageElement }).tile;
      if (tile) tile.style.opacity = '0';
    });
    pdokTiles.addTo(map);

    const group = L.featureGroup().addTo(map);
    mapRef.current = map;
    featureGroupRef.current = group;

    const handleUserMove = () => {
      if (!isProgrammaticMoveRef.current) {
        userInteractedRef.current = true;
      }
      setCurrentZoom(map.getZoom());
    };
    map.on('zoomend', handleUserMove);
    map.on('dragend', handleUserMove);

    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.invalidateSize({ animate: false, pan: false }))
        : null;
    if (resizeObs && containerRef.current) {
      resizeObs.observe(containerRef.current);
    }

    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false, pan: false });
    }, 120);

    return () => {
      window.clearTimeout(timer);
      resizeObs?.disconnect();
      map.stop();
      map.remove();
      mapRef.current = null;
      featureGroupRef.current = null;
      fallbackLandRef.current = [];
      fallbackWaterRef.current = null;
    };
  }, [compact]);

  useEffect(() => {
    const landFill = isDark ? '#1A2940' : '#FFFFFF';
    const landStroke = isDark ? '#3B506B' : '#9EB3C8';
    const waterFill = isDark ? '#0F1E33' : '#DCE8F4';
    fallbackLandRef.current.forEach((p) => p.setStyle({ color: landStroke, fillColor: landFill }));
    fallbackWaterRef.current?.setStyle({ color: landStroke, fillColor: waterFill });
  }, [isDark]);

  // Draw active route
  useEffect(() => {
    const map = mapRef.current;
    const group = featureGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (!route || !route.coords || route.coords.length < 2) return;

    const startCoord = route.coords[0];
    const endCoord = route.coords[1];
    const startName = cleanStationName(route.vertrek);
    const endName = cleanStationName(route.aankomst);

    const points: [number, number][] = [startCoord];
    const transferPoints: { name: string; coord: [number, number] }[] = [];

    if (revealed && route.overstappen && route.overstappen.length > 0) {
      route.overstappen.forEach((st) => {
        const c = getStationCoords(st, allRoutes);
        if (c) {
          points.push(c);
          transferPoints.push({ name: cleanStationName(st), coord: c });
        }
      });
    }
    points.push(endCoord);

    const primaryColor = colorblind ? '#0072B2' : '#003082';
    const accentColor = colorblind ? '#E69F00' : '#FFC917';

    // Route polyline (dashed straight before reveal, solid through transfers after reveal)
    L.polyline(points, {
      color: primaryColor,
      weight: revealed ? 4.5 : 3.5,
      opacity: revealed ? 0.95 : 0.85,
      dashArray: revealed ? undefined : '9, 9',
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(group);

    // Start station marker (NS Yellow fill, Blue stroke)
    const startMarker = L.circleMarker(startCoord, {
      radius: compact ? 6.5 : 8,
      color: primaryColor,
      weight: 3,
      fillColor: accentColor,
      fillOpacity: 1,
    }).addTo(group);

    if (!compact) {
      startMarker.bindTooltip(startName, {
        permanent: true,
        direction: startCoord[0] >= endCoord[0] ? 'top' : 'bottom',
        offset: startCoord[0] >= endCoord[0] ? [0, -10] : [0, 10],
        className: 'spoor-station-tooltip',
      });
    }

    // Transfer station marker(s) once revealed
    const showPermanentTransferLabels = !compact && transferPoints.length <= 2;
    const transferPrefix = lang === 'nl' ? 'Overstap' : 'Transfer';
    transferPoints.forEach((tp) => {
      const tm = L.circleMarker(tp.coord, {
        radius: 6.5,
        color: primaryColor,
        weight: 2.5,
        fillColor: '#FFFFFF',
        fillOpacity: 1,
      }).addTo(group);
      tm.bindTooltip(`${transferPrefix}: ${tp.name}`, {
        permanent: showPermanentTransferLabels,
        direction: 'right',
        offset: [10, 0],
        className: 'spoor-transfer-tooltip',
      });
    });

    // End station marker (NS Blue fill, White stroke)
    const endMarker = L.circleMarker(endCoord, {
      radius: compact ? 6.5 : 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: primaryColor,
      fillOpacity: 1,
    }).addTo(group);

    if (!compact) {
      endMarker.bindTooltip(endName, {
        permanent: true,
        direction: endCoord[0] > startCoord[0] ? 'top' : 'bottom',
        offset: endCoord[0] > startCoord[0] ? [0, -10] : [0, 10],
        className: 'spoor-station-tooltip',
      });
    }

    userInteractedRef.current = false;
    fitRouteBounds();

    const settleTimer = window.setTimeout(() => {
      if (!userInteractedRef.current) {
        fitRouteBounds();
      }
    }, 150);

    return () => window.clearTimeout(settleTimer);
  }, [route, allRoutes, revealed, colorblind, lang, compact, fitRouteBounds]);

  const handleRecenter = () => {
    userInteractedRef.current = false;
    fitRouteBounds();
  };

  const handleZoomIn = () => {
    const map = mapRef.current;
    if (!map) return;
    userInteractedRef.current = true;
    map.invalidateSize({ animate: false, pan: false });
    map.setZoom(Math.min(MAX_ZOOM, map.getZoom() + 1), { animate: false });
    setCurrentZoom(map.getZoom());
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (!map) return;
    userInteractedRef.current = true;
    map.invalidateSize({ animate: false, pan: false });
    map.setZoom(Math.max(MIN_ZOOM, map.getZoom() - 1), { animate: false });
    setCurrentZoom(map.getZoom());
  };

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const isObscured = blindMode && !revealed;

  return (
    <div
      className={`spoor-pdok-map relative w-full overflow-hidden rounded-xl border border-[#DDE4EE] bg-[#E8EEF6] dark:border-[#243247] dark:bg-[#0F1E33] ${className}`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {!isObscured && !compact && (
        <>
          <button
            type="button"
            onClick={handleRecenter}
            onMouseDown={stopBubble}
            onDoubleClick={stopBubble}
            title={lang === 'nl' ? 'Kaart centreren op traject' : 'Recenter map on route'}
            aria-label={lang === 'nl' ? 'Kaart centreren op traject' : 'Recenter map on route'}
            className="absolute top-3 right-3 z-[400] flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDE4EE] bg-white/95 text-[#003082] shadow-sm transition-colors hover:bg-[#F4F6F9] dark:border-[#334155] dark:bg-[#111B2E]/95 dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            className="absolute right-3 bottom-7 z-[400] flex flex-col overflow-hidden rounded-lg border border-[#CBD5E1] bg-white/95 shadow-sm dark:border-[#334155] dark:bg-[#111B2E]/95"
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
        </>
      )}

      {isObscured && (
        <div className="absolute inset-0 z-[500] flex flex-col items-center justify-center bg-[#0D1526]/92 px-6 text-center backdrop-blur-md">
          <EyeOff className="mb-3 h-8 w-8 text-[#FFC917]" />
          <p className="font-display text-lg font-bold text-white">
            {lang === 'nl'
              ? 'Kaart verborgen in Moeilijke modus'
              : 'Map hidden in Blind Mode'}
          </p>
          <p className="mt-1 max-w-xs text-sm text-[#A5B8D8]">
            {lang === 'nl'
              ? 'Schat de reistijd puur op basis van je spoorkennis. Na het indienen verschijnt het traject op de kaart.'
              : 'Estimate travel time purely from Dutch railway knowledge. The route reveals after submission.'}
          </p>
        </div>
      )}
    </div>
  );
};
