import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import worldAtlasRaw from 'world-atlas/countries-110m.json';

export interface CountryGeoFeature extends Feature<Geometry, { name?: string }> {
  id?: string | number;
  isoNumeric: string;
  featureKey: string;
}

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
    const rawId = f.id !== undefined && f.id !== null && String(f.id).trim() !== ''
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
