import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { EyeOff, RotateCcw } from 'lucide-react';
import { RouteItem } from '../types';
import { cleanStationName, getStationCoords } from '../utils/gameLogic';

interface RouteMapProps {
  route?: RouteItem | null;
  allRoutes: RouteItem[];
  revealed?: boolean;
  blindMode?: boolean;
  darkMode: boolean;
  className?: string;
}

export const RouteMap: React.FC<RouteMapProps> = ({
  route,
  allRoutes,
  revealed = false,
  blindMode = false,
  darkMode,
  className = 'h-[300px] lg:h-[430px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const featureGroupRef = useRef<L.FeatureGroup | null>(null);

  // Initialize Leaflet map once with keyless Dutch Kadaster PDOK BRT-Achtergrondkaart Grijs
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: true,
      dragging: true,
    }).setView([52.15, 5.29], 7);

    L.tileLayer(
      'https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/grijs/EPSG:3857/{z}/{x}/{y}.png',
      {
        attribution:
          'Kaartgegevens &copy; <a href="https://www.kadaster.nl" target="_blank" rel="noreferrer">Kadaster</a> (PDOK)',
        maxZoom: 15,
        minZoom: 6,
        crossOrigin: true,
      }
    ).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const group = L.featureGroup().addTo(map);

    mapRef.current = map;
    featureGroupRef.current = group;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      featureGroupRef.current = null;
    };
  }, []);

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

    // Draw line
    L.polyline(points, {
      color: darkMode ? '#FFC917' : '#003082',
      weight: revealed ? 4.5 : 3.5,
      opacity: revealed ? 0.95 : 0.85,
      dashArray: revealed ? undefined : '9, 9',
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(group);

    // Start station marker (NS Yellow fill, Blue stroke)
    const startMarker = L.circleMarker(startCoord, {
      radius: 8,
      color: '#003082',
      weight: 3,
      fillColor: '#FFC917',
      fillOpacity: 1,
    }).addTo(group);
    startMarker.bindTooltip(startName, {
      permanent: true,
      direction: startCoord[0] >= endCoord[0] ? 'top' : 'bottom',
      offset: startCoord[0] >= endCoord[0] ? [0, -10] : [0, 10],
      className: 'spoor-station-tooltip',
    });

    // Transfer station marker(s) once revealed
    const showPermanentTransferLabels = transferPoints.length <= 2;
    transferPoints.forEach((tp) => {
      const tm = L.circleMarker(tp.coord, {
        radius: 6.5,
        color: '#003082',
        weight: 2.5,
        fillColor: '#FFFFFF',
        fillOpacity: 1,
      }).addTo(group);
      tm.bindTooltip(`Overstap: ${tp.name}`, {
        permanent: showPermanentTransferLabels,
        direction: 'right',
        offset: [10, 0],
        className: 'spoor-transfer-tooltip',
      });
    });

    // End station marker (NS Blue fill, White stroke)
    const endMarker = L.circleMarker(endCoord, {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#003082',
      fillOpacity: 1,
    }).addTo(group);
    endMarker.bindTooltip(endName, {
      permanent: true,
      direction: endCoord[0] > startCoord[0] ? 'top' : 'bottom',
      offset: endCoord[0] > startCoord[0] ? [0, -10] : [0, 10],
      className: 'spoor-station-tooltip',
    });

    const bounds = group.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 11 });
    }
    setTimeout(() => map.invalidateSize(), 150);
  }, [route, allRoutes, revealed, darkMode]);

  const handleRecenter = () => {
    const map = mapRef.current;
    const group = featureGroupRef.current;
    if (!map || !group) return;
    const bounds = group.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 11 });
    }
  };

  const isObscured = blindMode && !revealed;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-[#DDE4EE] bg-[#E8EEF6] dark:border-[#243454] dark:bg-[#111B30] ${className}`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {!isObscured && (
        <button
          type="button"
          onClick={handleRecenter}
          title="Kaart centreren"
          aria-label="Kaart centreren op traject"
          className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDE4EE] bg-white/95 text-[#003082] shadow-sm transition-colors hover:bg-[#F4F6F9] dark:border-[#2C3F66] dark:bg-[#152038]/95 dark:text-[#FFC917] dark:hover:bg-[#1D2B4B]"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      )}

      {isObscured && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0D1526]/92 px-6 text-center backdrop-blur-md">
          <EyeOff className="mb-3 h-8 w-8 text-[#FFC917]" />
          <p className="font-display text-lg font-bold text-white">
            Kaart verborgen in Moeilijke modus
          </p>
          <p className="mt-1 max-w-xs text-sm text-[#A5B8D8]">
            Schat de reistijd puur op basis van je spoorkennis. Na het indienen verschijnt het
            traject op de kaart.
          </p>
        </div>
      )}
    </div>
  );
};
