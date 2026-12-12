import { feature } from 'topojson-client';
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoPath } from 'd3-geo';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon } from 'geojson';
import worldAtlasRaw from 'world-atlas/countries-50m.json';

export interface CountryGeoFeature extends Feature<Geometry, { name?: string }> {
  id?: string | number;
  isoNumeric: string;
  featureKey: string;
}

const EARTH_RADIUS_KM = 6371;

/**
 * Countries in Natural Earth 50m whose MultiPolygon includes distant overseas
 * territories / remote subantarctic or oceanic islands that would shrink the
 * recognizable mainland silhouette to a speck if framed all together.
 */
const MAINLAND_RADIUS_LIMITS_KM: Partial<
  Record<string, { lon: number; lat: number; maxKm: number }>
> = {
  NL: { lon: 5.29, lat: 52.13, maxKm: 450 },
  FR: { lon: 2.21, lat: 46.23, maxKm: 1050 },
  US: { lon: -98.58, lat: 39.83, maxKm: 2650 },
  NO: { lon: 10.5, lat: 64.5, maxKm: 1350 },
  PT: { lon: -8.0, lat: 39.5, maxKm: 450 },
  ES: { lon: -3.7, lat: 40.4, maxKm: 800 },
  ZA: { lon: 24.0, lat: -29.0, maxKm: 1400 },
  CL: { lon: -71.5, lat: -35.7, maxKm: 2500 },
  NZ: { lon: 172.5, lat: -41.5, maxKm: 1100 },
  EC: { lon: -78.2, lat: -1.8, maxKm: 600 },
  DK: { lon: 10.0, lat: 56.0, maxKm: 400 },
};

let cachedCollection: FeatureCollection<Geometry> | null = null;
let cachedFeatures: CountryGeoFeature[] | null = null;
let cachedByNumeric: Map<string, CountryGeoFeature> | null = null;

function initWorldGeo() {
  if (cachedFeatures && cachedByNumeric && cachedCollection) return;
  const topo = worldAtlasRaw as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const fc = feature(topo, topo.objects.countries) as FeatureCollection<
    Geometry,
    { name?: string }
  >;

  const map = new Map<string, CountryGeoFeature>();
  const list: CountryGeoFeature[] = [];

  fc.features.forEach((f, idx) => {
    const rawId =
      f.id !== undefined && f.id !== null && String(f.id).trim() !== ''
        ? String(f.id).padStart(3, '0')
        : null;
    const isKosovo = !rawId && f.properties?.name === 'Kosovo';
    const num = rawId ?? (isKosovo ? '999' : `un_${idx}`);
    // Skip Antarctica (010) so world map framing stays crisp & balanced
    if (num === '010') return;
    const enriched: CountryGeoFeature = {
      ...f,
      isoNumeric: num,
      featureKey: `${num}_${idx}`,
    };
    list.push(enriched);
    if (rawId || isKosovo) {
      map.set(num, enriched);
    }
  });

  cachedFeatures = list;
  cachedByNumeric = map;
  cachedCollection = {
    type: 'FeatureCollection',
    features: list,
  };
}

export function getWorldFeatures(): CountryGeoFeature[] {
  initWorldGeo();
  return cachedFeatures!;
}

export function getWorldFeatureCollection(): FeatureCollection<Geometry> {
  initWorldGeo();
  return cachedCollection!;
}

export function getCountryFeatureByNumeric(isoNumeric: string): CountryGeoFeature | undefined {
  initWorldGeo();
  return cachedByNumeric!.get(isoNumeric.padStart(3, '0'));
}

export function hasCountryPolygon(isoNumeric: string): boolean {
  initWorldGeo();
  return cachedByNumeric!.has(isoNumeric.padStart(3, '0'));
}

/**
 * Returns a mainland-focused GeoJSON feature for Silhouette Guesser when a country
 * includes far-flung overseas territories (e.g. France/French Guiana, Netherlands/BES,
 * USA/Alaska+Hawaii, Chile/Easter Island), keeping nearby islands intact.
 */
export function getMainlandSilhouetteFeature(
  countryFeature: CountryGeoFeature,
  iso2: string
): Feature<Geometry, { name?: string }> {
  const limit = MAINLAND_RADIUS_LIMITS_KM[iso2.toUpperCase()];
  if (!limit || countryFeature.geometry.type !== 'MultiPolygon') {
    return countryFeature;
  }

  const coords = (countryFeature.geometry as MultiPolygon).coordinates;
  if (coords.length <= 1) return countryFeature;

  const anchor: [number, number] = [limit.lon, limit.lat];
  const scored = coords.map((rings) => {
    const polyFeature: Feature<Polygon> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: rings },
    };
    const centroid = geoCentroid(polyFeature);
    const distKm = geoDistance(centroid, anchor) * EARTH_RADIUS_KM;
    const area = geoArea(polyFeature);
    return { rings, distKm, area };
  });

  const kept = scored.filter((item) => item.distKm <= limit.maxKm);
  if (kept.length === 0) {
    // Fallback to the closest / largest polygon so we never return an empty shape
    scored.sort((a, b) => a.distKm - b.distKm);
    return {
      ...countryFeature,
      geometry: {
        type: 'Polygon',
        coordinates: scored[0].rings,
      },
    };
  }

  if (kept.length === 1) {
    return {
      ...countryFeature,
      geometry: {
        type: 'Polygon',
        coordinates: kept[0].rings,
      },
    };
  }

  return {
    ...countryFeature,
    geometry: {
      type: 'MultiPolygon',
      coordinates: kept.map((k) => k.rings),
    },
  };
}

export interface SilhouetteProjectionResult {
  pathD: string;
  centerLon: number;
  centerLat: number;
  scale: number;
}

/**
 * Projects a country silhouette using a spherical equal-area projection centered
 * directly on the country's spherical centroid. Eliminates Mercator pole stretching
 * and 180-degree antimeridian tearing (Russia, Fiji, Kiribati).
 */
export function projectCountrySilhouette(
  silhouetteFeature: Feature<Geometry>,
  width = 400,
  height = 320,
  padding = 34
): SilhouetteProjectionResult {
  const [rawLon, rawLat] = geoCentroid(silhouetteFeature);
  const centerLon = Number.isFinite(rawLon) ? rawLon : 0;
  const centerLat = Number.isFinite(rawLat) ? rawLat : 0;

  const proj = geoAzimuthalEqualArea()
    .rotate([-centerLon, -centerLat])
    .fitExtent(
      [
        [padding, padding],
        [width - padding, height - padding],
      ],
      silhouetteFeature
    );

  const pathGen = geoPath(proj);
  return {
    pathD: pathGen(silhouetteFeature) ?? '',
    centerLon,
    centerLat,
    scale: proj.scale(),
  };
}

export interface ContextMapPath {
  key: string;
  isoNumeric: string;
  isTarget: boolean;
  d: string;
}

export interface ContextMapBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Builds a zoomed-out regional context map centered on the country so players can
 * see its true surrounding neighbors, coastline, and geographic location after solving.
 */
export function buildCountryContextMap(
  targetFeature: Feature<Geometry>,
  targetIsoNumeric: string,
  allFeatures: CountryGeoFeature[],
  width = 400,
  height = 320
): {
  paths: ContextMapPath[];
  centerPoint: [number, number] | null;
  targetBounds: ContextMapBounds | null;
} {
  const [rawLon, rawLat] = geoCentroid(targetFeature);
  const centerLon = Number.isFinite(rawLon) ? rawLon : 0;
  const centerLat = Number.isFinite(rawLat) ? rawLat : 0;

  const fitted = geoAzimuthalEqualArea()
    .rotate([-centerLon, -centerLat])
    .fitExtent(
      [
        [36, 36],
        [width - 36, height - 36],
      ],
      targetFeature
    );

  // Zoom out ~2.75x from the silhouette so surrounding countries & seas clearly frame it,
  // while clamping microstates so nearby land remains recognizable.
  const contextScale = Math.max(190, Math.min(2400, fitted.scale() / 2.75));
  const contextProj = geoAzimuthalEqualArea()
    .rotate([-centerLon, -centerLat])
    .clipAngle(89)
    .scale(contextScale)
    .translate([width / 2, height / 2])
    .clipExtent([
      [-width * 0.6, -height * 0.6],
      [width * 1.6, height * 1.6],
    ]);

  const pathGen = geoPath(contextProj);
  const targetNum = targetIsoNumeric.padStart(3, '0');
  const paths: ContextMapPath[] = [];

  for (const f of allFeatures) {
    const d = pathGen(f);
    if (d && d.length > 0) {
      paths.push({
        key: f.featureKey,
        isoNumeric: f.isoNumeric,
        isTarget: f.isoNumeric === targetNum,
        d,
      });
    }
  }

  const projectedCenter = contextProj([centerLon, centerLat]);
  const rawBounds = pathGen.bounds(targetFeature);
  let targetBounds: ContextMapBounds | null = null;
  if (
    Number.isFinite(rawBounds[0][0]) &&
    Number.isFinite(rawBounds[0][1]) &&
    Number.isFinite(rawBounds[1][0]) &&
    Number.isFinite(rawBounds[1][1])
  ) {
    targetBounds = {
      minX: Math.max(0, Math.min(width, rawBounds[0][0])),
      minY: Math.max(0, Math.min(height, rawBounds[0][1])),
      maxX: Math.max(0, Math.min(width, rawBounds[1][0])),
      maxY: Math.max(0, Math.min(height, rawBounds[1][1])),
    };
  } else if (projectedCenter) {
    targetBounds = {
      minX: projectedCenter[0] - 12,
      minY: projectedCenter[1] - 12,
      maxX: projectedCenter[0] + 12,
      maxY: projectedCenter[1] + 12,
    };
  }

  return {
    paths,
    centerPoint: projectedCenter ? [projectedCenter[0], projectedCenter[1]] : null,
    targetBounds,
  };
}

