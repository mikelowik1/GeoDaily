export type NlWaterCategory = 'river' | 'lake' | 'estuary' | 'island' | 'waterworks' | 'landscape';

export interface NlWaterFeature {
  id: string;
  nameNl: string;
  nameEn: string;
  category: NlWaterCategory;
  provinceNl: string;
  provinceEn: string;
  lat: number;
  lon: number;
  factNl: string;
  factEn: string;
}

export const NL_WATER_CATEGORY_LABELS: Record<NlWaterCategory, { nl: string; en: string }> = {
  river: { nl: 'Rivier', en: 'River' },
  lake: { nl: 'Meer', en: 'Lake' },
  estuary: { nl: 'Zeearm / Estuarium', en: 'Estuary / Sea' },
  island: { nl: 'Waddeneiland', en: 'Wadden Island' },
  waterworks: { nl: 'Waterwerken & Polder', en: 'Waterworks & Polder' },
  landscape: { nl: 'Landschap & Stuwwal', en: 'Landscape & Ridge' },
};

export const NL_WATER_FEATURES: readonly NlWaterFeature[] = [
  {
    id: 'waal',
    nameNl: 'De Waal',
    nameEn: 'Waal River',
    category: 'river',
    provinceNl: 'Gelderland',
    provinceEn: 'Gelderland',
    lat: 51.86,
    lon: 5.58,
    factNl:
      'De Waal voert ongeveer twee derde van al het Rijnwater door Nederland af en is de drukst bevaren binnenvaartrivier van West-Europa. Langs de oevers liggen vruchtbare rivierkleigronden met oeverwallen en komgronden.',
    factEn:
      'The Waal carries roughly two-thirds of the Rhine’s discharge through the Netherlands and is Western Europe’s busiest inland shipping corridor, bordered by fertile river-clay levees and backswamps.',
  },
  {
    id: 'maas',
    nameNl: 'De Maas (Limburg)',
    nameEn: 'Meuse River (Limburg)',
    category: 'river',
    provinceNl: 'Limburg',
    provinceEn: 'Limburg',
    lat: 51.2,
    lon: 5.99,
    factNl:
      'De Maas is een echte regenrivier: het debiet reageert snel op zware buien in de Ardennen. Via het project Ruimte voor de Rivier en de Grensmaas zijn nevengeulen en uiterwaarden verbreed om hoogwater op te vangen.',
    factEn:
      'The Meuse is a classic rain-fed river whose discharge spikes rapidly after heavy Ardennes rainfall; widened floodplains and side channels along the Grensmaas buffer peak floods.',
  },
  {
    id: 'ijssel',
    nameNl: 'De IJssel',
    nameEn: 'IJssel River',
    category: 'river',
    provinceNl: 'Overijssel / Gelderland',
    provinceEn: 'Overijssel / Gelderland',
    lat: 52.28,
    lon: 6.13,
    factNl:
      'De IJssel is de noordelijkste Rijntak die door een oud glaciaal dal (uit het Saalien) richting het IJsselmeer stroomt. Hanzesteden als Zutphen, Deventer en Kampen ontstonden op de hoge oeverwallen langs deze rivier.',
    factEn:
      'The IJssel is the northernmost Rhine distributary, flowing through an ice-age glacial valley into the IJsselmeer; historic Hanseatic cities like Deventer and Kampen grew on its natural levees.',
  },
  {
    id: 'nederrijn',
    nameNl: 'Nederrijn & Lek',
    nameEn: 'Nederrijn & Lek',
    category: 'river',
    provinceNl: 'Gelderland / Utrecht',
    provinceEn: 'Gelderland / Utrecht',
    lat: 51.96,
    lon: 5.56,
    factNl:
      'Drie grote stuwen (bij Driel, Amerongen en Hagestein) regelen de waterverdeling tussen de Nederrijn en de IJssel, zodat het IJsselmeer in droge zomers voldoende zoetwater aangevoerd krijgt.',
    factEn:
      'Three major weirs regulate discharge between the Nederrijn and IJssel so the IJsselmeer maintains enough freshwater reserves during dry summers.',
  },
  {
    id: 'westerschelde',
    nameNl: 'Westerschelde',
    nameEn: 'Western Scheldt',
    category: 'estuary',
    provinceNl: 'Zeeland',
    provinceEn: 'Zeeland',
    lat: 51.4,
    lon: 3.74,
    factNl:
      'De Westerschelde is het enige open estuarium van de Zuidwestelijke Delta dat bewust niet is afgedamd door de Deltawerken, zodat zeeschepen de wereldhaven van Antwerpen vrij kunnen blijven bereiken.',
    factEn:
      'The Western Scheldt is the only estuary in the Southwestern Delta deliberately left open by the Delta Works to preserve unobstructed deep-sea shipping access to the Port of Antwerp.',
  },
  {
    id: 'oosterschelde',
    nameNl: 'Oosterschelde & Kering',
    nameEn: 'Eastern Scheldt & Barrier',
    category: 'estuary',
    provinceNl: 'Zeeland',
    provinceEn: 'Zeeland',
    lat: 51.6,
    lon: 3.85,
    factNl:
      'De Oosterscheldekering (1986) heeft 62 beweegbare schuiven die alleen bij stormvloed sluiten. Zo blijft de zoutwatergetijdennatuur met slikken, schorren en mosselbanken behouden én blijft Zeeland veilig.',
    factEn:
      'The Oosterscheldekering uses 62 movable sluice gates that close only during storm surges, protecting Zeeland while preserving saltwater tidal mudflats and shellfish habitats.',
  },
  {
    id: 'ijsselmeer',
    nameNl: 'IJsselmeer',
    nameEn: 'IJsselmeer',
    category: 'lake',
    provinceNl: 'Flevoland / Friesland / Noord-Holland',
    provinceEn: 'Flevoland / Friesland / North Holland',
    lat: 52.78,
    lon: 5.28,
    factNl:
      'Na de voltooiing van de Afsluitdijk in 1932 veranderde de zoute Zuiderzee in het zoete IJsselmeer: nu het grootste zoetwaterreservoir van West-Europa, cruciaal tegen verzilting in droge zomers.',
    factEn:
      'Created when the Afsluitdijk closed off the salty Zuiderzee in 1932, the IJsselmeer is Western Europe’s largest freshwater reservoir, vital for flushing out saltwater intrusion during droughts.',
  },
  {
    id: 'markermeer',
    nameNl: 'Markermeer',
    nameEn: 'Markermeer',
    category: 'lake',
    provinceNl: 'Flevoland / Noord-Holland',
    provinceEn: 'Flevoland / North Holland',
    lat: 52.52,
    lon: 5.2,
    factNl:
      'Het Markermeer werd in 1976 door de Houtribdijk (Markerwaarddijk) gescheiden van het IJsselmeer. De geplande polder Markerwaard werd nooit drooggemalen; met de Marker Wadden is er juist nieuwe natuureilanden aangelegd.',
    factEn:
      'Separated from the IJsselmeer by the Houtribdijk in 1976 for a polder that was never drained, the Markermeer now hosts the Marker Wadden artificial wetland archipelago.',
  },
  {
    id: 'waddenzee',
    nameNl: 'Waddenzee',
    nameEn: 'Wadden Sea',
    category: 'estuary',
    provinceNl: 'Friesland / Groningen / Noord-Holland',
    provinceEn: 'Friesland / Groningen / North Holland',
    lat: 53.26,
    lon: 5.32,
    factNl:
      'De Waddenzee is UNESCO-Werelderfgoed en het grootste aaneengesloten getijdensysteem van zand- en slikplaten ter wereld. Bij eb vallen enorme zandbanken droog waar miljoenen trekvogels foerageren.',
    factEn:
      'A UNESCO World Heritage site, the Wadden Sea is the world’s largest unbroken intertidal sand- and mudflat system, feeding millions of migratory birds along the East Atlantic Flyway.',
  },
  {
    id: 'texel',
    nameNl: 'Texel',
    nameEn: 'Texel',
    category: 'island',
    provinceNl: 'Noord-Holland',
    provinceEn: 'North Holland',
    lat: 53.07,
    lon: 4.8,
    factNl:
      'Texel is het grootste Nederlandse Waddeneiland en rust in de kern (De Hoge Berg) op een keileemopduiking uit de voorlaatste ijstijd (Saalien), omringd door jonge kustduinen en polders.',
    factEn:
      'The largest Dutch Wadden Island, Texel’s core (De Hoge Berg) is a boulder-clay push ridge from the Saalian glaciation surrounded by coastal dunes and reclaimed polders.',
  },
  {
    id: 'terschelling',
    nameNl: 'Terschelling',
    nameEn: 'Terschelling',
    category: 'island',
    provinceNl: 'Friesland',
    provinceEn: 'Friesland',
    lat: 53.39,
    lon: 5.33,
    factNl:
      'Op Terschelling ligt de Boschplaat: een dynamische zandplaat en kweldergebied dat door zeestroming en wind voortdurend van vorm verandert en officieel een Europees Dark Sky Park is.',
    factEn:
      'Terschelling’s eastern Boschplaat is a shifting sand spit and salt-marsh reserve shaped continuously by North Sea currents and wind.',
  },
  {
    id: 'biesbosch',
    nameNl: 'De Biesbosch',
    nameEn: 'De Biesbosch',
    category: 'estuary',
    provinceNl: 'Noord-Brabant / Zuid-Holland',
    provinceEn: 'North Brabant / South Holland',
    lat: 51.75,
    lon: 4.78,
    factNl:
      'De Biesbosch ontstond tijdens de Sint-Elisabethsvloed van 1421 en is een van de zeldzaamste zoetwatergetijdengebieden van Europa. Via de Noordwaard biedt het nu extra waterberging bij rivierhoogwater.',
    factEn:
      'Born during the 1421 St. Elizabeth’s Flood, De Biesbosch is one of Europe’s rare freshwater tidal wetlands and serves as a major Room for the River flood-retention basin.',
  },
  {
    id: 'veluwe',
    nameNl: 'De Veluwe',
    nameEn: 'The Veluwe',
    category: 'landscape',
    provinceNl: 'Gelderland',
    provinceEn: 'Gelderland',
    lat: 52.16,
    lon: 5.83,
    factNl:
      'De Veluwe bestaat uit enorme stuwwallen die circa 150.000 jaar geleden (Saalien) door oprukkend landijs uit Scandinavië zijn opgestuwd. Door de doorlatende zandgrond vormt het gebied een grote zoetwaterbel.',
    factEn:
      'The Veluwe is a massive ice-pushed ridge complex formed ~150,000 years ago during the Saalian glaciation; its permeable sands store a vast freshwater aquifer.',
  },
  {
    id: 'afsluitdijk',
    nameNl: 'Afsluitdijk',
    nameEn: 'Afsluitdijk',
    category: 'waterworks',
    provinceNl: 'Friesland / Noord-Holland',
    provinceEn: 'Friesland / North Holland',
    lat: 53.0,
    lon: 5.18,
    factNl:
      'De 32 kilometer lange Afsluitdijk (1932) verkortte de Nederlandse zeekust met ruim 300 km. Met grote spuisluizen bij Den Oever en Kornwerderzand wordt overtollig IJsselmeerwater bij eb op de Waddenzee geloosd.',
    factEn:
      'Completed in 1932, the 32 km Afsluitdijk shortened the Dutch sea dike line by over 300 km and discharges excess IJsselmeer water into the Wadden Sea at low tide.',
  },
  {
    id: 'maeslantkering',
    nameNl: 'Maeslantkering',
    nameEn: 'Maeslant Barrier',
    category: 'waterworks',
    provinceNl: 'Zuid-Holland',
    provinceEn: 'South Holland',
    lat: 51.955,
    lon: 4.164,
    factNl:
      'De Maeslantkering in de Nieuwe Waterweg beschermt Rotterdam en de Randstad met twee drijvende stalen deuren zo groot als de Eiffeltoren, terwijl de drukste zeehaven van Europa normaal open blijft.',
    factEn:
      'Guarding Rotterdam on the Nieuwe Waterweg, the Maeslant Barrier swings two Eiffel-Tower-sized floating gates shut during extreme storm surges while keeping Europe’s largest port open.',
  },
  {
    id: 'lauwersmeer',
    nameNl: 'Lauwersmeer',
    nameEn: 'Lauwersmeer',
    category: 'lake',
    provinceNl: 'Groningen / Friesland',
    provinceEn: 'Groningen / Friesland',
    lat: 53.36,
    lon: 6.2,
    factNl:
      'De Lauwerszee werd in 1969 afgesloten uit vrees voor stormvloeden en veranderde in het zoete Lauwersmeer. De drooggevallen zeebodem ontwikkelde zich tot een rijk vogel- en kwelderlandschap.',
    factEn:
      'Closed off from the Wadden Sea in 1969 for flood defense, the former Lauwerszee tidal bay transformed into a freshwater lake and national park on the former seabed.',
  },
  {
    id: 'grevelingenmeer',
    nameNl: 'Grevelingenmeer',
    nameEn: 'Grevelingen Lake',
    category: 'lake',
    provinceNl: 'Zeeland / Zuid-Holland',
    provinceEn: 'Zeeland / South Holland',
    lat: 51.74,
    lon: 3.98,
    factNl:
      'Afgesloten door de Brouwersdam en de Grevelingendam vormt het Grevelingenmeer het grootste zoutwatermeer van West-Europa, waar een doorlaatmiddel zorgt voor waterverversing vanuit de Noordzee.',
    factEn:
      'Dammed between the Brouwersdam and Grevelingendam, Grevelingen is Western Europe’s largest saltwater lake, refreshed by controlled North Sea sluice exchange.',
  },
  {
    id: 'vaalserberg',
    nameNl: 'Vaalserberg (322 m)',
    nameEn: 'Vaalserberg (322 m)',
    category: 'landscape',
    provinceNl: 'Limburg',
    provinceEn: 'Limburg',
    lat: 50.755,
    lon: 6.021,
    factNl:
      'Met 322,4 meter boven NAP is de Vaalserberg het hoogste punt van Europees Nederland. Zuid-Limburg ligt in het heuvelland met lössbodems (vruchtbare windafzetting uit de ijstijd) en kalksteen in de ondergrond.',
    factEn:
      'At 322.4 m above NAP, Vaalserberg is the highest point in European Netherlands, set in South Limburg’s loess-blanketed limestone hill country at the NL-BE-DE tripoint.',
  },
  {
    id: 'utrechtse-heuvelrug',
    nameNl: 'Utrechtse Heuvelrug',
    nameEn: 'Utrecht Hill Ridge',
    category: 'landscape',
    provinceNl: 'Utrecht',
    provinceEn: 'Utrecht',
    lat: 52.04,
    lon: 5.36,
    factNl:
      'Net als de Veluwe is de Utrechtse Heuvelrug een stuwwal uit het Saalien. De overgang van hoge droge zandgrond naar lage natte veen- en kleigrond zorgde voor kwelwater en de aanleg van de Nieuwe Hollandse Waterlinie.',
    factEn:
      'Like the Veluwe, the Utrecht Hill Ridge is a glacial push moraine; its transition from dry sandy hills to low peat and clay polders shaped both groundwater seepage and historic water defenses.',
  },
  {
    id: 'oostvaardersplassen',
    nameNl: 'Oostvaardersplassen',
    nameEn: 'Oostvaardersplassen',
    category: 'waterworks',
    provinceNl: 'Flevoland',
    provinceEn: 'Flevoland',
    lat: 52.45,
    lon: 5.36,
    factNl:
      'In de laagste, natste hoek van Zuidelijk Flevoland (drooggelegd in 1968 op zo’n 4 meter onder NAP) ontstond spontaan dit beroemde moerasgebied — een schoolvoorbeeld van nieuwe natuur op oude zeebodem.',
    factEn:
      'Sitting roughly 4 meters below sea level in the lowest corner of the 1968 Southern Flevoland polder, this wetland emerged spontaneously on reclaimed Zuiderzee seabed.',
  },
  {
    id: 'hondsrug',
    nameNl: 'De Hondsrug',
    nameEn: 'Hondsrug Ridge',
    category: 'landscape',
    provinceNl: 'Drenthe / Groningen',
    provinceEn: 'Drenthe / Groningen',
    lat: 52.91,
    lon: 6.76,
    factNl:
      'De 70 km lange Hondsrug is een langgerekte keileem- en zandrug gevormd onder bewegend landijs en het enige UNESCO Global Geopark van Nederland, beroemd om zwerfkeien en hunebedden.',
    factEn:
      'Stretching 70 km from Emmen to Groningen, the Hondsrug is a mega-fluted glacial ridge and the Netherlands’ only UNESCO Global Geopark, famous for erratic boulders and megalithic hunebedden.',
  },
  {
    id: 'friese-meren',
    nameNl: 'Friese Meren (Sneekermeer)',
    nameEn: 'Frisian Lakes (Sneekermeer)',
    category: 'lake',
    provinceNl: 'Friesland',
    provinceEn: 'Friesland',
    lat: 53.03,
    lon: 5.75,
    factNl:
      'De Friese Meren liggen in het laagveengebied van Zuidwest-Friesland. Ze ontstonden deels door natuurlijke erosie van veenpakketten en deels door historische turfwinning, en vormen samen een boezemsysteem voor waterberging.',
    factEn:
      'Set in Friesland’s low-lying peatlands, the Frisian Lakes formed through peat erosion and historic turf cutting and act as an interconnected boezem water-storage network.',
  },
  {
    id: 'noordzeekanaal',
    nameNl: 'Noordzeekanaal (IJmuiden)',
    nameEn: 'North Sea Canal (IJmuiden)',
    category: 'waterworks',
    provinceNl: 'Noord-Holland',
    provinceEn: 'North Holland',
    lat: 52.46,
    lon: 4.65,
    factNl:
      'Het Noordzeekanaal (geopend in 1876) verbindt de haven van Amsterdam rechtstreeks met de Noordzee. Bij IJmuiden ligt Zeesluis IJmuiden — een van de grootste zeesluizen ter wereld — naast krachtige gemalen.',
    factEn:
      'Opened in 1876 to connect Amsterdam directly to the North Sea, the canal meets the coast at IJmuiden via one of the world’s largest sea locks and massive drainage pumps.',
  },
  {
    id: 'dollard',
    nameNl: 'De Dollard',
    nameEn: 'Dollart Bay',
    category: 'estuary',
    provinceNl: 'Groningen',
    provinceEn: 'Groningen',
    lat: 53.27,
    lon: 7.14,
    factNl:
      'De Dollard is een brakwaterbaai in het Eems-estuarium op de grens met Duitsland, ontstaan door middeleeuwse stormvloeden. Door opslibbing van zeeklei zijn rondom vruchtbare graanpolders (Oldambt) ontstaan.',
    factEn:
      'The Dollart is a brackish bay in the Ems estuary on the Dutch–German border carved by medieval storm surges; marine clay deposition later created the fertile Oldambt polders.',
  },
  {
    id: 'kinderdijk',
    nameNl: 'Kinderdijk (Alblasserwaard)',
    nameEn: 'Kinderdijk Windmills',
    category: 'waterworks',
    provinceNl: 'Zuid-Holland',
    provinceEn: 'South Holland',
    lat: 51.883,
    lon: 4.637,
    factNl:
      'De 19 molens van Kinderdijk (UNESCO-Werelderfgoed) maalden sinds de 18e eeuw overtollig water uit de laaggelegen veenpolders van de Alblasserwaard via hoge boezems omhoog naar de rivier de Lek.',
    factEn:
      'Kinderdijk’s 19 UNESCO windmills lifted excess water out of the subsiding Alblasserwaard peat polders into elevated boezem reservoirs before discharging into the Lek River.',
  },
];

// Stylized major river paths ([lon, lat]) to give physical-geography context on the label-free NL map
export const NL_MAJOR_RIVER_PATHS: readonly (readonly [number, number][])[] = [
  // Rijn -> Waal -> Merwede -> Nieuwe Waterweg
  [
    [6.16, 51.84],
    [6.02, 51.87],
    [5.86, 51.85],
    [5.44, 51.88],
    [5.1, 51.82],
    [4.75, 51.82],
    [4.48, 51.91],
    [4.12, 51.98],
  ],
  // Nederrijn -> Lek
  [
    [6.02, 51.87],
    [5.9, 51.98],
    [5.57, 51.95],
    [5.25, 51.97],
    [4.88, 51.94],
    [4.61, 51.89],
  ],
  // IJssel
  [
    [5.96, 51.96],
    [6.19, 52.14],
    [6.15, 52.26],
    [6.12, 52.43],
    [5.92, 52.56],
    [5.85, 52.6],
  ],
  // Maas
  [
    [5.7, 50.82],
    [5.8, 51.05],
    [5.98, 51.2],
    [6.16, 51.37],
    [6.05, 51.57],
    [5.87, 51.75],
    [5.35, 51.73],
    [4.88, 51.71],
    [4.65, 51.72],
  ],
];
