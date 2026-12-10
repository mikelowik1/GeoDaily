import { GameId, Lang } from './i18n';
import { RouteItem } from '../engine/spoordleLogic';

const NS_HUB_FACTS: Record<string, { nl: string; en: string }> = {
  'utrecht centraal': {
    nl: 'Utrecht Centraal is de centrale draaischijf van het Nederlandse spoorwegnet en verwerkt ruim 200.000 reizigers per dag.',
    en: 'Utrecht Centraal is the central hub of the Dutch railway network, handling over 200,000 passengers daily.',
  },
  zwolle: {
    nl: 'Zwolle is de belangrijkste spoorpoort naar Noord-Nederland: vrijwel alle Intercity’s naar Groningen en Leeuwarden splitsen of koppelen hier.',
    en: 'Zwolle is the primary rail gateway to the Northern Netherlands, where Intercity trains to Groningen and Leeuwarden split and couple.',
  },
  'amersfoort centraal': {
    nl: 'Amersfoort Centraal verbindt de Randstad met Oost- en Noord-Nederland en vormt een historisch knooppunt sinds 1863.',
    en: 'Amersfoort Centraal links the Randstad to the eastern and northern Netherlands and has been a major junction since 1863.',
  },
  'amsterdam centraal': {
    nl: 'Amsterdam Centraal is gebouwd op drie kunstmatige eilanden in het IJ en rust op bijna 9.000 houten heipalen.',
    en: 'Amsterdam Centraal sits on three artificial islands in the IJ waterfront, supported by nearly 9,000 wooden foundation piles.',
  },
  'rotterdam centraal': {
    nl: 'Rotterdam Centraal ligt aan de HSL-Zuid, waardoor treinen richting Schiphol, Breda en Antwerpen tot 300 km/u kunnen halen.',
    en: 'Rotterdam Centraal sits on the HSL-Zuid high-speed line connecting Schiphol, Breda, and Antwerp.',
  },
  'schiphol airport': {
    nl: 'Station Schiphol Airport ligt direct onder de luchthaventerminal in de Schipholtunnel (5,8 km lang) op 4 meter onder NAP.',
    en: 'Schiphol Airport station sits directly beneath the terminal inside the 5.8 km Schiphol Tunnel, 4 meters below sea level.',
  },
  "'s-hertogenbosch": {
    nl: "Station 's-Hertogenbosch vormt het centrale noord-zuid knooppunt van Noord-Brabant tussen Utrecht, Eindhoven, Tilburg en Nijmegen.",
    en: "'s-Hertogenbosch is Noord-Brabant's key north-south rail hub linking Utrecht, Eindhoven, Tilburg, and Nijmegen.",
  },
  'eindhoven centraal': {
    nl: 'Eindhoven Centraal is de drukste spoorhub buiten de Randstad en bedient de Brainport-corridor richting Limburg en België.',
    en: 'Eindhoven Centraal is the busiest railway hub outside the Randstad, serving the Brainport corridor toward Limburg.',
  },
  'arnhem centraal': {
    nl: 'Arnhem Centraal is de internationale spoorpoort naar Duitsland (ICE) en verbindt de Veluwe met de Rijn-IJsselvallei.',
    en: 'Arnhem Centraal is the Dutch ICE rail gateway to Germany, sitting where the Veluwe meets the Rhine valley.',
  },
  gouda: {
    nl: 'Gouda is het slanke knooppunt in het Groene Hart waar de lijnen uit Rotterdam en Den Haag samenkomen richting Utrecht.',
    en: 'Gouda is the Groene Hart junction where mainlines from Rotterdam and The Hague converge toward Utrecht.',
  },
  'leiden centraal': {
    nl: 'Leiden Centraal verbindt de Oude Lijn (Haarlem–Den Haag–Rotterdam) met de Schiphollijn en Utrecht via Alphen aan den Rijn.',
    en: 'Leiden Centraal links the historic Oude Lijn with the Schiphol corridor and Utrecht.',
  },
  deventer: {
    nl: 'Bij Deventer kruist de spoorlijn de IJssel over een kenmerkende vakwerkbrug op weg naar Twente en Berlijn.',
    en: 'At Deventer, the railway crosses the IJssel river on its way toward Twente and Berlin.',
  },
  dordrecht: {
    nl: 'Dordrecht ligt op een eiland tussen Beneden-Merwede en Oude Maas; de spoorlijn steekt hier via de Moerdijkbruggen het Hollandsch Diep over.',
    en: 'Dordrecht sits on an island between major Rhine-Meuse distributaries just north of the Moerdijk rail bridges.',
  },
};

export function getSpoordleRouteFact(route: RouteItem, lang: Lang): string {
  const transfers = route.overstappen ?? [];
  for (const tr of transfers) {
    const key = tr.replace(/\s*\(NL\)\s*$/i, '').trim().toLowerCase();
    if (NS_HUB_FACTS[key]) return NS_HUB_FACTS[key][lang];
  }
  for (const st of [route.vertrek, route.aankomst]) {
    const key = st.replace(/\s*\(NL\)\s*$/i, '').trim().toLowerCase();
    if (NS_HUB_FACTS[key]) return NS_HUB_FACTS[key][lang];
  }

  if (transfers.length === 0) {
    return lang === 'nl'
      ? `Rechtstreekse NS-verbindingen besparen gemiddeld 8–15 minuten overstaptijd en volgen vaak een vaste kwartier- of halfuursdienst.`
      : `Direct NS services save an average of 8–15 minutes of transfer time and typically run on a fixed 15- or 30-minute clock-face timetable.`;
  }
  if (route.reistijd >= 150) {
    return lang === 'nl'
      ? `Trajecten langer dan 2,5 uur doorkruisen meestal 4 of meer Nederlandse provincies en wisselen van Intercity-corridor bij een centraal knooppunt.`
      : `Journeys over 2.5 hours typically cross 4 or more Dutch provinces and switch Intercity corridors at a central hub.`;
  }
  return lang === 'nl'
    ? `Het Nederlandse spoorwegnet telt ruim 7.000 km spoor en behoort tot de drukst bereden spoornetwerken ter wereld.`
    : `The Dutch railway network spans over 7,000 km of track and is one of the most intensively used rail networks in the world.`;
}

const GAME_DID_YOU_KNOW: Record<GameId, { nl: string[]; en: string[] }> = {
  spoordle: {
    nl: ['De oudste spoorlijn van Nederland opende in 1839 tussen Amsterdam en Haarlem (de Oude Lijn).'],
    en: ['The oldest railway in the Netherlands opened in 1839 between Amsterdam and Haarlem.'],
  },
  silhouette: {
    nl: [
      'Rusland grenst aan 14 landen en beslaat 11 tijdzones — van Kaliningrad tot Tsjoekotka.',
      'Chili is gemiddeld slechts 177 km breed, maar meer dan 4.270 km lang van noord naar zuid.',
    ],
    en: [
      'Russia borders 14 countries and spans 11 time zones from Kaliningrad to Chukotka.',
      'Chile averages just 177 km wide while stretching over 4,270 km from north to south.',
    ],
  },
  heatmap: {
    nl: [
      'Frankrijk heeft zijn langste landgrens niet in Europa, maar met Brazilië via Frans-Guyana (730 km).',
      'Lesotho en San Marino zijn zeldzame enclavelanden: ze worden volledig omsloten door één ander land.',
    ],
    en: [
      'France’s longest land border is not in Europe, but with Brazil via French Guiana (730 km).',
      'Lesotho and San Marino are rare enclave nations completely surrounded by a single country.',
    ],
  },
  borderroute: {
    nl: [
      'Door de Kanaaltunnel (1994) en de Sontbrug (2000) zijn Groot-Brittannië en Zweden per spoor direct verbonden met het Europese vasteland.',
      'Oezbekistan en Liechtenstein zijn de enige twee “dubbel door land omsloten” landen op aarde.',
    ],
    en: [
      'The Channel Tunnel (1994) and Øresund Bridge (2000) link Great Britain and Sweden directly to continental Europe by rail.',
      'Uzbekistan and Liechtenstein are the only two doubly landlocked countries on Earth.',
    ],
  },
  flagreveal: {
    nl: [
      'Nepal heeft als enige soevereine staat ter wereld een vlag die geen rechthoek is, maar uit twee driehoeken bestaat.',
      'De vlag van Denemarken (Dannebrog) is de oudste nog gebruikte nationale vlag ter wereld.',
    ],
    en: [
      'Nepal is the only sovereign state with a non-rectangular national flag, formed by two stacked pennants.',
      'Denmark’s Dannebrog is the oldest continuously used national flag in the world.',
    ],
  },
  pinpointer: {
    nl: [
      'De kortste afstand tussen twee punten op aarde volgt altijd een grootcirkelboog (orthodroom), die op een Mercator-kaart gekromd lijkt.',
      'Istanbul is de enige metropool ter wereld waarvan het historische centrum op twee continenten ligt: Europa en Azië.',
    ],
    en: [
      'The shortest path between two points on Earth follows a great-circle arc, which curves on Mercator projections.',
      'Istanbul straddles both Europe and Asia across the Bosphorus Strait.',
    ],
  },
  geogrid: {
    nl: [
      'Kazachstan is met 2,72 miljoen km² het grootste door land omsloten land ter wereld.',
      'Afrika telt 54 erkende soevereine staten — meer dan enig ander continent.',
    ],
    en: [
      'Kazakhstan is the largest landlocked country on Earth at 2.72 million km².',
      'Africa has 54 recognized sovereign nations — more than any other continent.',
    ],
  },
  capitaldeduction: {
    nl: [
      'Zuid-Afrika heeft drie officiële hoofdsteden: Pretoria (uitvoerend), Kaapstad (wetgevend) en Bloemfontein (rechterlijk).',
      'La Paz (Bolivia) ligt op ruim 3.600 meter hoogte en is daarmee de hoogste regeringszetel ter wereld.',
    ],
    en: [
      'South Africa has three capitals: Pretoria (executive), Cape Town (legislative), and Bloemfontein (judicial).',
      'La Paz, Bolivia sits over 3,600 meters above sea level — the world’s highest seat of government.',
    ],
  },
  higherlower: {
    nl: [
      'Groenland lijkt op een Mercator-kaart even groot als Afrika, maar Afrika is in werkelijkheid bijna 14 keer zo groot.',
      'Bangladesh heeft op een oppervlakte van ruim 3,5× Nederland meer dan 170 miljoen inwoners.',
    ],
    en: [
      'Greenland appears as large as Africa on a Mercator map, yet Africa is actually nearly 14 times larger.',
      'Bangladesh is home to over 170 million people inside an area slightly smaller than Iowa.',
    ],
  },
  neighborrush: {
    nl: [
      'China en Rusland delen het wereldrecord met elk 14 landsgrenzen; Brazilië grenst aan elk Zuid-Amerikaans land behalve Chili en Ecuador.',
    ],
    en: [
      'China and Russia share the record with 14 land borders each; Brazil borders every South American country except Chile and Ecuador.',
    ],
  },
  distanceduel: {
    nl: [
      'Door de bolvorm van de aarde ligt de punt van Zuid-Amerika veel oostelijker dan Noord-Amerika: Lima ligt oostelijker dan Miami.',
    ],
    en: [
      'Because South America sits far east of North America, Lima (Peru) is actually further east than Miami.',
    ],
  },
  capitalsprint: {
    nl: [
      'Canberra (Australië), Brasília (Brazilië) en Ottawa (Canada) werden bewust gekozen als compromishooldsteden tussen rivaliserende steden.',
    ],
    en: [
      'Canberra, Brasília, and Ottawa were all chosen as planned compromise capitals between rival cities.',
    ],
  },
  stationpinpointer: {
    nl: [
      'Nederland telt bijna 400 treinstations; het noordelijkste station is Roodeschool/Eemshaven en het zuidelijkste is Eijsden.',
    ],
    en: [
      'The Netherlands has nearly 400 railway stations, stretching from Eemshaven in the far north to Eijsden in the far south.',
    ],
  },
  coordduel: {
    nl: [
      'Door de warme Golfstroom ligt Amsterdam (52,3°NB) noordelijker dan Calgary in Canada, maar heeft het een veel zachter zeeklimaat (Cfb).',
    ],
    en: [
      'Thanks to the warm Gulf Stream, Amsterdam (52.3°N) sits further north than Calgary yet enjoys a mild marine west coast climate (Cfb).',
    ],
  },
  climatedetective: {
    nl: [
      'In het Köppen-systeem wijst de tweede letter op neerslagverdeling: f = hele jaar neerslag, s = droge zomer (mediterraan), w = droge winter (moesson).',
    ],
    en: [
      'In the Köppen climate system, the second letter marks precipitation seasonality: f = year-round rain, s = dry summer, w = dry winter.',
    ],
  },
  physicalatlas: {
    nl: [
      'De Marianentrog in de Stille Oceaan ontstaat door subductie van de Pacifische plaat onder de Filipijnse plaat en reikt tot bijna 11 km diepte.',
    ],
    en: [
      'The Mariana Trench forms where the Pacific Plate subducts beneath the Philippine Sea Plate, plunging nearly 11 km deep.',
    ],
  },
  antipode: {
    nl: [
      'Slechts ca. 4% van het aardoppervlak heeft land aan beide zijden van de tegenvoeter — de tegenvoeter van Nederland ligt in de Stille Oceaan nabij Nieuw-Zeeland.',
    ],
    en: [
      'Only about 4% of Earth’s surface has land at both antipodal points — the antipode of the Netherlands lies in the South Pacific near New Zealand.',
    ],
  },
  nlwater: {
    nl: [
      'Nederland vormt de gezamenlijke rivierdelta van Rijn, Maas en Schelde; ongeveer 26% van het landoppervlak ligt onder NAP.',
    ],
    en: [
      'The Netherlands is the shared river delta of the Rhine, Meuse, and Scheldt, with roughly 26% of its land lying below sea level.',
    ],
  },
  nlprovinces: {
    nl: [
      'Flevoland is de jongste van de 12 Nederlandse provincies (sinds 1986) en bestaat vrijwel volledig uit ingepolderd land in het voormalige IJsselmeer.',
      'Nederland telt 12 provincies; de grootste in oppervlakte is Friesland (inclusief water) en Gelderland (alleen landoppervlak).',
    ],
    en: [
      'Flevoland is the youngest of the 12 Dutch provinces (established in 1986), reclaimed almost entirely from the former Zuiderzee.',
      'The Netherlands has 12 provinces; Gelderland is the largest by land area, while South Holland is the most populous.',
    ],
  },
  landmarks: {
    nl: [
      'De UNESCO Werelderfgoedlijst omvat ruim 1.200 culturele en natuurlijke locaties wereldwijd, waaronder 13 erfgoedsites in het Koninkrijk der Nederlanden zoals Kinderdijk en de Waddenzee.',
      'Veel iconische monumenten zoals Petra, Machu Picchu en Angkor Wat zijn direct gebouwd op strategische waterbronnen, bergpassen of handelsroutes.',
    ],
    en: [
      'The UNESCO World Heritage List protects over 1,200 cultural and natural sites worldwide, including 13 in the Kingdom of the Netherlands such as Kinderdijk and the Wadden Sea.',
      'Many iconic landmarks like Petra, Machu Picchu, and Angkor Wat were deliberately sited along mountain passes, oasis waterworks, or ancient trade routes.',
    ],
  },
};

export function getGameDidYouKnow(gameId: GameId, seed: string, lang: Lang): string {
  const list = GAME_DID_YOU_KNOW[gameId]?.[lang] ?? GAME_DID_YOU_KNOW.spoordle[lang];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}
