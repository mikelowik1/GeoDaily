export interface DutchStation {
  id: string; // NS station code
  name: string;
  province: string;
  lat: number;
  lon: number;
  aliases: string[];
  majorHub?: boolean;
}

export interface RailEdge {
  from: string;
  to: string;
  minutes: number;
  corridor: string; // Shared corridor ID; changing corridor implies a transfer
}

export const DUTCH_STATIONS: readonly DutchStation[] = [
  { id: 'ASD', name: 'Amsterdam Centraal', province: 'Noord-Holland', lat: 52.3791, lon: 4.9003, aliases: ["A'dam", 'Amsterdam CS', 'Adam Centraal', 'Amsterdam'], majorHub: true },
  { id: 'ASDZ', name: 'Amsterdam Zuid', province: 'Noord-Holland', lat: 52.3389, lon: 4.8732, aliases: ['Zuidas', 'Adam Zuid'], majorHub: true },
  { id: 'ASSL', name: 'Amsterdam Sloterdijk', province: 'Noord-Holland', lat: 52.3889, lon: 4.8378, aliases: ['Sloterdijk'] },
  { id: 'ASB', name: 'Amsterdam Bijlmer ArenA', province: 'Noord-Holland', lat: 52.3122, lon: 4.9469, aliases: ['Bijlmer', 'ArenA'] },
  { id: 'SHL', name: 'Schiphol Airport', province: 'Noord-Holland', lat: 52.3094, lon: 4.7619, aliases: ['Schiphol', 'AMS Airport', 'Luchthaven Schiphol'], majorHub: true },
  { id: 'HLM', name: 'Haarlem', province: 'Noord-Holland', lat: 52.3879, lon: 4.6383, aliases: ['Haarlem CS'] },
  { id: 'ZD', name: 'Zaandam', province: 'Noord-Holland', lat: 52.4388, lon: 4.8136, aliases: [] },
  { id: 'AMR', name: 'Alkmaar', province: 'Noord-Holland', lat: 52.6378, lon: 4.7397, aliases: [] },
  { id: 'HDR', name: 'Den Helder', province: 'Noord-Holland', lat: 52.9553, lon: 4.7611, aliases: ['Helder'] },
  { id: 'HN', name: 'Hoorn', province: 'Noord-Holland', lat: 52.6447, lon: 5.0556, aliases: [] },
  { id: 'EKZ', name: 'Enkhuizen', province: 'Noord-Holland', lat: 52.6992, lon: 5.2869, aliases: [] },
  { id: 'HVS', name: 'Hilversum', province: 'Noord-Holland', lat: 52.2258, lon: 5.1819, aliases: [] },
  { id: 'UT', name: 'Utrecht Centraal', province: 'Utrecht', lat: 52.0894, lon: 5.1100, aliases: ['Utrecht CS', 'Utrecht', 'Utreg'], majorHub: true },
  { id: 'AMF', name: 'Amersfoort Centraal', province: 'Utrecht', lat: 52.1539, lon: 5.3706, aliases: ['Amersfoort CS', 'Amersfoort'], majorHub: true },
  { id: 'LEDN', name: 'Leiden Centraal', province: 'Zuid-Holland', lat: 52.1661, lon: 4.4817, aliases: ['Leiden CS', 'Leiden'], majorHub: true },
  { id: 'GVC', name: 'Den Haag Centraal', province: 'Zuid-Holland', lat: 52.0811, lon: 4.3244, aliases: ["'s-Gravenhage", "'s-Gravenhage Centraal", 'Den Haag CS', 'The Hague', 'Den Haag'], majorHub: true },
  { id: 'GV', name: 'Den Haag HS', province: 'Zuid-Holland', lat: 52.0697, lon: 4.3225, aliases: ['Hollands Spoor', "Den Haag Hollands Spoor", "'s-Gravenhage HS"], majorHub: true },
  { id: 'DT', name: 'Delft', province: 'Zuid-Holland', lat: 52.0067, lon: 4.3567, aliases: [] },
  { id: 'RTD', name: 'Rotterdam Centraal', province: 'Zuid-Holland', lat: 51.9244, lon: 4.4692, aliases: ["R'dam", 'Rotterdam CS', 'Rotterdam'], majorHub: true },
  { id: 'GD', name: 'Gouda', province: 'Zuid-Holland', lat: 52.0175, lon: 4.7044, aliases: [], majorHub: true },
  { id: 'DDR', name: 'Dordrecht', province: 'Zuid-Holland', lat: 51.8072, lon: 4.6683, aliases: ['Dordt'], majorHub: true },
  { id: 'ALMO', name: 'Almere Centrum', province: 'Flevoland', lat: 52.3750, lon: 5.2178, aliases: ['Almere', 'Almere CS'] },
  { id: 'LLS', name: 'Lelystad Centrum', province: 'Flevoland', lat: 52.5078, lon: 5.4728, aliases: ['Lelystad'] },
  { id: 'ZL', name: 'Zwolle', province: 'Overijssel', lat: 52.5047, lon: 6.0919, aliases: ['Zwolle CS'], majorHub: true },
  { id: 'DV', name: 'Deventer', province: 'Overijssel', lat: 52.2575, lon: 6.1606, aliases: [], majorHub: true },
  { id: 'AML', name: 'Almelo', province: 'Overijssel', lat: 52.3581, lon: 6.6539, aliases: [] },
  { id: 'HGL', name: 'Hengelo', province: 'Overijssel', lat: 52.2617, lon: 6.7939, aliases: [] },
  { id: 'ES', name: 'Enschede', province: 'Overijssel', lat: 52.2225, lon: 6.8903, aliases: [] },
  { id: 'APD', name: 'Apeldoorn', province: 'Gelderland', lat: 52.2092, lon: 5.9703, aliases: [] },
  { id: 'ZP', name: 'Zutphen', province: 'Gelderland', lat: 52.1453, lon: 6.1950, aliases: [] },
  { id: 'ED', name: 'Ede-Wageningen', province: 'Gelderland', lat: 52.0278, lon: 5.6731, aliases: ['Ede', 'Wageningen'] },
  { id: 'AH', name: 'Arnhem Centraal', province: 'Gelderland', lat: 51.9850, lon: 5.8992, aliases: ['Arnhem CS', 'Arnhem'], majorHub: true },
  { id: 'NM', name: 'Nijmegen', province: 'Gelderland', lat: 51.8433, lon: 5.8522, aliases: ['Nijmegen CS'], majorHub: true },
  { id: 'DTC', name: 'Doetinchem', province: 'Gelderland', lat: 51.9586, lon: 6.2964, aliases: [] },
  { id: 'HT', name: "'s-Hertogenbosch", province: 'Noord-Brabant', lat: 51.6906, lon: 5.2936, aliases: ['Den Bosch', 's-Hertogenbosch', 'Hertogenbosch', 'Den Bosch CS'], majorHub: true },
  { id: 'TB', name: 'Tilburg', province: 'Noord-Brabant', lat: 51.5606, lon: 5.0836, aliases: [] },
  { id: 'BD', name: 'Breda', province: 'Noord-Brabant', lat: 51.5956, lon: 4.7800, aliases: ['Breda CS'], majorHub: true },
  { id: 'RSD', name: 'Roosendaal', province: 'Noord-Brabant', lat: 51.5403, lon: 4.4583, aliases: [], majorHub: true },
  { id: 'EHV', name: 'Eindhoven Centraal', province: 'Noord-Brabant', lat: 51.4433, lon: 5.4814, aliases: ['Eindhoven CS', 'Eindhoven'], majorHub: true },
  { id: 'HM', name: 'Helmond', province: 'Noord-Brabant', lat: 51.4756, lon: 5.6619, aliases: [] },
  { id: 'BOZ', name: 'Bergen op Zoom', province: 'Noord-Brabant', lat: 51.4939, lon: 4.2961, aliases: [] },
  { id: 'GOE', name: 'Goes', province: 'Zeeland', lat: 51.4981, lon: 3.8906, aliases: [] },
  { id: 'MDB', name: 'Middelburg', province: 'Zeeland', lat: 51.4947, lon: 3.6172, aliases: [] },
  { id: 'VS', name: 'Vlissingen', province: 'Zeeland', lat: 51.4422, lon: 3.5956, aliases: [] },
  { id: 'VL', name: 'Venlo', province: 'Limburg', lat: 51.3636, lon: 6.1728, aliases: [] },
  { id: 'WT', name: 'Weert', province: 'Limburg', lat: 51.2489, lon: 5.7044, aliases: [] },
  { id: 'RM', name: 'Roermond', province: 'Limburg', lat: 51.1931, lon: 5.9942, aliases: [] },
  { id: 'STD', name: 'Sittard', province: 'Limburg', lat: 51.0017, lon: 5.8586, aliases: [], majorHub: true },
  { id: 'HRL', name: 'Heerlen', province: 'Limburg', lat: 50.8908, lon: 5.9750, aliases: [] },
  { id: 'MT', name: 'Maastricht', province: 'Limburg', lat: 50.8497, lon: 5.7056, aliases: ['Maastricht CS'] },
  { id: 'MP', name: 'Meppel', province: 'Drenthe', lat: 52.6908, lon: 6.1975, aliases: [], majorHub: true },
  { id: 'HGV', name: 'Hoogeveen', province: 'Drenthe', lat: 52.7339, lon: 6.4736, aliases: [] },
  { id: 'ASN', name: 'Assen', province: 'Drenthe', lat: 52.9917, lon: 6.5708, aliases: [] },
  { id: 'EMN', name: 'Emmen', province: 'Drenthe', lat: 52.7900, lon: 6.8994, aliases: [] },
  { id: 'GN', name: 'Groningen', province: 'Groningen', lat: 53.2106, lon: 6.5647, aliases: ['Groningen CS'] },
  { id: 'DZ', name: 'Delfzijl', province: 'Groningen', lat: 53.3333, lon: 6.9247, aliases: [] },
  { id: 'HR', name: 'Heerenveen', province: 'Friesland', lat: 52.9614, lon: 5.9142, aliases: [] },
  { id: 'LW', name: 'Leeuwarden', province: 'Friesland', lat: 53.1958, lon: 5.7922, aliases: ['Ljouwert'] },
  { id: 'HLG', name: 'Harlingen Haven', province: 'Friesland', lat: 53.1753, lon: 5.4119, aliases: ['Harlingen'] },
  { id: 'SK', name: 'Sneek', province: 'Friesland', lat: 53.0328, lon: 5.6522, aliases: [] },
];

export const STATION_MAP: ReadonlyMap<string, DutchStation> = new Map(
  DUTCH_STATIONS.map((s) => [s.id, s])
);

// Authentic Dutch NS timetable rail segments with typical fastest Intercity/Sprinter travel times (min)
// Shared corridor keys represent direct through-running IC services.
export const NS_RAIL_EDGES: readonly RailEdge[] = [
  // North-South IC Spine (Alkmaar - Amsterdam - Utrecht - Den Bosch - Eindhoven - Maastricht)
  { from: 'HDR', to: 'AMR', minutes: 41, corridor: 'IC_NS_SPINE' },
  { from: 'AMR', to: 'ZD', minutes: 24, corridor: 'IC_NS_SPINE' },
  { from: 'ZD', to: 'ASSL', minutes: 6, corridor: 'IC_NS_SPINE' },
  { from: 'ASSL', to: 'ASD', minutes: 6, corridor: 'IC_NS_SPINE' },
  { from: 'EKZ', to: 'HN', minutes: 20, corridor: 'IC_WF' },
  { from: 'HN', to: 'ASSL', minutes: 31, corridor: 'IC_WF' },
  { from: 'ASD', to: 'ASB', minutes: 14, corridor: 'IC_NS_SPINE' },
  { from: 'ASB', to: 'UT', minutes: 16, corridor: 'IC_NS_SPINE' },
  { from: 'ASD', to: 'UT', minutes: 27, corridor: 'IC_NS_SPINE' },
  { from: 'UT', to: 'HT', minutes: 28, corridor: 'IC_NS_SPINE' },
  { from: 'HT', to: 'EHV', minutes: 20, corridor: 'IC_NS_SPINE' },
  { from: 'EHV', to: 'WT', minutes: 18, corridor: 'IC_NS_SPINE' },
  { from: 'WT', to: 'RM', minutes: 14, corridor: 'IC_NS_SPINE' },
  { from: 'RM', to: 'STD', minutes: 16, corridor: 'IC_NS_SPINE' },
  { from: 'STD', to: 'MT', minutes: 16, corridor: 'IC_NS_SPINE' },
  { from: 'STD', to: 'HRL', minutes: 18, corridor: 'IC_HEERLEN' },

  // Oude Lijn & HSL (Amsterdam - Schiphol - Leiden - Den Haag - Delft - Rotterdam - Dordrecht - Zeeland / Breda)
  { from: 'ASD', to: 'HLM', minutes: 15, corridor: 'IC_COAST' },
  { from: 'HLM', to: 'LEDN', minutes: 18, corridor: 'IC_COAST' },
  { from: 'ASD', to: 'SHL', minutes: 14, corridor: 'IC_HSL' },
  { from: 'ASDZ', to: 'SHL', minutes: 6, corridor: 'IC_SCHIPHOL' },
  { from: 'SHL', to: 'LEDN', minutes: 15, corridor: 'IC_COAST' },
  { from: 'SHL', to: 'RTD', minutes: 26, corridor: 'IC_HSL' }, // IC Direct HSL!
  { from: 'RTD', to: 'BD', minutes: 24, corridor: 'IC_HSL' },
  { from: 'LEDN', to: 'GVC', minutes: 11, corridor: 'IC_COAST' },
  { from: 'LEDN', to: 'GV', minutes: 12, corridor: 'IC_COAST' },
  { from: 'GVC', to: 'GV', minutes: 4, corridor: 'IC_COAST' },
  { from: 'GV', to: 'DT', minutes: 9, corridor: 'IC_COAST' },
  { from: 'DT', to: 'RTD', minutes: 13, corridor: 'IC_COAST' },
  { from: 'RTD', to: 'DDR', minutes: 16, corridor: 'IC_ZEELAND' },
  { from: 'DDR', to: 'RSD', minutes: 24, corridor: 'IC_ZEELAND' },
  { from: 'DDR', to: 'BD', minutes: 19, corridor: 'IC_BRABANT' },
  { from: 'RSD', to: 'BOZ', minutes: 11, corridor: 'IC_ZEELAND' },
  { from: 'BOZ', to: 'GOE', minutes: 22, corridor: 'IC_ZEELAND' },
  { from: 'GOE', to: 'MDB', minutes: 15, corridor: 'IC_ZEELAND' },
  { from: 'MDB', to: 'VS', minutes: 7, corridor: 'IC_ZEELAND' },

  // Brabantroute (Den Haag / Rotterdam - Breda - Tilburg - Eindhoven - Venlo)
  { from: 'RSD', to: 'BD', minutes: 16, corridor: 'IC_BRABANT' },
  { from: 'BD', to: 'TB', minutes: 14, corridor: 'IC_BRABANT' },
  { from: 'TB', to: 'EHV', minutes: 22, corridor: 'IC_BRABANT' },
  { from: 'TB', to: 'HT', minutes: 15, corridor: 'IC_BRABANT_N' },
  { from: 'EHV', to: 'HM', minutes: 10, corridor: 'IC_BRABANT' },
  { from: 'HM', to: 'VL', minutes: 29, corridor: 'IC_BRABANT' },

  // West-Midden (Den Haag / Rotterdam - Gouda - Utrecht)
  { from: 'GVC', to: 'GD', minutes: 18, corridor: 'IC_MIDDEN' },
  { from: 'RTD', to: 'GD', minutes: 18, corridor: 'IC_MIDDEN' },
  { from: 'GD', to: 'UT', minutes: 19, corridor: 'IC_MIDDEN' },
  { from: 'LEDN', to: 'UT', minutes: 43, corridor: 'IC_GROENEHART' },

  // Utrecht - Arnhem - Nijmegen (A2/A12 corridor)
  { from: 'UT', to: 'ED', minutes: 24, corridor: 'IC_EAST_S' },
  { from: 'ED', to: 'AH', minutes: 11, corridor: 'IC_EAST_S' },
  { from: 'AH', to: 'NM', minutes: 13, corridor: 'IC_EAST_S' },
  { from: 'NM', to: 'HT', minutes: 29, corridor: 'IC_MAAS' },
  { from: 'AH', to: 'ZP', minutes: 21, corridor: 'IC_IJSSEL' },
  { from: 'AH', to: 'DTC', minutes: 34, corridor: 'RS_ACHTERHOEK' },
  { from: 'ZP', to: 'DV', minutes: 12, corridor: 'IC_IJSSEL' },
  { from: 'DV', to: 'ZL', minutes: 22, corridor: 'IC_IJSSEL' },

  // Hanzelijn & Flevolijn (Schiphol / Amsterdam - Almere - Lelystad - Zwolle)
  { from: 'ASD', to: 'ALMO', minutes: 21, corridor: 'IC_FLEVO' },
  { from: 'ASDZ', to: 'ALMO', minutes: 22, corridor: 'IC_HANZE' },
  { from: 'ALMO', to: 'LLS', minutes: 15, corridor: 'IC_HANZE' },
  { from: 'LLS', to: 'ZL', minutes: 26, corridor: 'IC_HANZE' },

  // Midden-Oost (Amsterdam / Utrecht - Amersfoort - Apeldoorn - Deventer - Hengelo - Enschede)
  { from: 'ASD', to: 'HVS', minutes: 21, corridor: 'IC_OOST' },
  { from: 'HVS', to: 'AMF', minutes: 13, corridor: 'IC_OOST' },
  { from: 'UT', to: 'AMF', minutes: 14, corridor: 'IC_NOORD' },
  { from: 'AMF', to: 'APD', minutes: 26, corridor: 'IC_OOST' },
  { from: 'APD', to: 'DV', minutes: 12, corridor: 'IC_OOST' },
  { from: 'DV', to: 'AML', minutes: 26, corridor: 'IC_OOST' },
  { from: 'AML', to: 'HGL', minutes: 12, corridor: 'IC_OOST' },
  { from: 'HGL', to: 'ES', minutes: 8, corridor: 'IC_OOST' },
  { from: 'ZL', to: 'AML', minutes: 31, corridor: 'IC_TWENTE' },

  // Noord-Nederland (Amersfoort - Zwolle - Meppel - Groningen / Leeuwarden / Emmen)
  { from: 'AMF', to: 'ZL', minutes: 36, corridor: 'IC_NOORD' },
  { from: 'ZL', to: 'MP', minutes: 15, corridor: 'IC_NOORD' },
  { from: 'ZL', to: 'EMN', minutes: 55, corridor: 'RS_VECHT' },
  { from: 'MP', to: 'HGV', minutes: 14, corridor: 'IC_NOORD_GN' },
  { from: 'HGV', to: 'ASN', minutes: 19, corridor: 'IC_NOORD_GN' },
  { from: 'ASN', to: 'GN', minutes: 17, corridor: 'IC_NOORD_GN' },
  { from: 'GN', to: 'DZ', minutes: 39, corridor: 'RS_GRON' },
  { from: 'GN', to: 'LW', minutes: 35, corridor: 'RS_NOORD' },
  { from: 'MP', to: 'HR', minutes: 22, corridor: 'IC_NOORD_LW' },
  { from: 'HR', to: 'LW', minutes: 20, corridor: 'IC_NOORD_LW' },
  { from: 'LW', to: 'HLG', minutes: 25, corridor: 'RS_FRIES' },
  { from: 'LW', to: 'SK', minutes: 20, corridor: 'RS_FRIES' },
];

export interface ComputedRailRoute {
  fromId: string;
  toId: string;
  travelMinutes: number;
  pathStationIds: string[];
  requiresTransfer: boolean;
  validTransferIds: string[];
}

interface AdjacencyEntry {
  to: string;
  minutes: number;
  corridor: string;
}

const RAIL_ADJ = new Map<string, AdjacencyEntry[]>();
for (const edge of NS_RAIL_EDGES) {
  if (!RAIL_ADJ.has(edge.from)) RAIL_ADJ.set(edge.from, []);
  if (!RAIL_ADJ.has(edge.to)) RAIL_ADJ.set(edge.to, []);
  RAIL_ADJ.get(edge.from)!.push({ to: edge.to, minutes: edge.minutes, corridor: edge.corridor });
  RAIL_ADJ.get(edge.to)!.push({ to: edge.from, minutes: edge.minutes, corridor: edge.corridor });
}

const TRANSFER_PENALTY_MIN = 5;

export function computeRailRoute(fromId: string, toId: string): ComputedRailRoute | null {
  if (fromId === toId) return null;

  interface NodeState {
    station: string;
    corridor: string | null;
    cost: number;
    path: string[];
    transfers: string[];
  }

  const bestCost = new Map<string, number>();
  const queue: NodeState[] = [{ station: fromId, corridor: null, cost: 0, path: [fromId], transfers: [] }];

  let bestSolution: NodeState | null = null;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;

    if (current.station === toId) {
      bestSolution = current;
      break;
    }

    const stateKey = `${current.station}|${current.corridor ?? ''}`;
    if ((bestCost.get(stateKey) ?? Infinity) < current.cost) continue;
    bestCost.set(stateKey, current.cost);

    const neighbors = RAIL_ADJ.get(current.station) ?? [];
    for (const edge of neighbors) {
      if (current.path.includes(edge.to)) continue;
      const isTransfer = current.corridor !== null && current.corridor !== edge.corridor;
      const nextCost = current.cost + edge.minutes + (isTransfer ? TRANSFER_PENALTY_MIN : 0);
      const nextKey = `${edge.to}|${edge.corridor}`;
      if (nextCost < (bestCost.get(nextKey) ?? Infinity)) {
        queue.push({
          station: edge.to,
          corridor: edge.corridor,
          cost: nextCost,
          path: [...current.path, edge.to],
          transfers: isTransfer ? [...current.transfers, current.station] : current.transfers,
        });
      }
    }
  }

  if (!bestSolution) return null;

  // Also include major intermediate hubs along the route as accepted valid transfer stations
  // when a transfer is required (since NS timetables often offer alternate hub transfers on the same corridor)
  const uniqueTransfers = new Set<string>(bestSolution.transfers);
  if (uniqueTransfers.size > 0) {
    for (let i = 1; i < bestSolution.path.length - 1; i++) {
      const st = STATION_MAP.get(bestSolution.path[i]);
      if (st?.majorHub) uniqueTransfers.add(st.id);
    }
  }

  return {
    fromId,
    toId,
    travelMinutes: Math.round(bestSolution.cost),
    pathStationIds: bestSolution.path,
    requiresTransfer: bestSolution.transfers.length > 0,
    validTransferIds: Array.from(uniqueTransfers),
  };
}

// High-precision stylized Netherlands coastline & IJsselmeer polygons (lon, lat) for vector map rendering
export const NL_OUTLINE_COORDS: readonly [number, number][] = [
  [3.36, 51.37],
  [3.55, 51.45],
  [3.65, 51.59],
  [3.85, 51.74],
  [4.04, 51.85],
  [4.12, 51.98],
  [4.32, 52.12],
  [4.55, 52.37],
  [4.64, 52.66],
  [4.71, 52.96],
  [4.95, 52.92],
  [5.12, 52.94],
  [5.38, 53.08],
  [5.44, 53.20],
  [5.70, 53.32],
  [6.15, 53.40],
  [6.65, 53.45],
  [6.92, 53.33],
  [7.18, 53.22],
  [7.15, 53.00],
  [7.06, 52.75],
  [6.72, 52.63],
  [7.05, 52.38],
  [7.02, 52.20],
  [6.75, 51.96],
  [6.22, 51.85],
  [6.02, 51.82],
  [5.96, 51.68],
  [6.18, 51.45],
  [6.22, 51.34],
  [6.05, 51.18],
  [6.08, 50.90],
  [5.98, 50.76],
  [5.70, 50.78],
  [5.68, 50.96],
  [5.80, 51.10],
  [5.54, 51.24],
  [5.22, 51.28],
  [4.88, 51.42],
  [4.50, 51.45],
  [4.24, 51.38],
  [4.02, 51.24],
  [3.65, 51.26],
  [3.36, 51.37],
];

export const NL_IJSSELMEER_COORDS: readonly [number, number][] = [
  [5.02, 52.92],
  [5.35, 53.05],
  [5.40, 52.86],
  [5.64, 52.78],
  [5.54, 52.54],
  [5.20, 52.32],
  [5.00, 52.38],
  [5.06, 52.54],
  [5.25, 52.68],
  [5.12, 52.82],
  [5.02, 52.92],
];

export const NL_WADDEN_ISLANDS: readonly (readonly [number, number][])[] = [
  // Texel
  [
    [4.72, 53.01],
    [4.88, 53.16],
    [4.84, 53.18],
    [4.71, 53.06],
    [4.72, 53.01],
  ],
  // Vlieland
  [
    [4.94, 53.24],
    [5.08, 53.30],
    [5.05, 53.32],
    [4.92, 53.26],
    [4.94, 53.24],
  ],
  // Terschelling
  [
    [5.20, 53.36],
    [5.50, 53.42],
    [5.48, 53.44],
    [5.18, 53.39],
    [5.20, 53.36],
  ],
  // Ameland
  [
    [5.62, 53.44],
    [5.90, 53.46],
    [5.88, 53.48],
    [5.60, 53.46],
    [5.62, 53.44],
  ],
  // Schiermonnikoog
  [
    [6.12, 53.47],
    [6.30, 53.49],
    [6.28, 53.51],
    [6.11, 53.49],
    [6.12, 53.47],
  ],
];
