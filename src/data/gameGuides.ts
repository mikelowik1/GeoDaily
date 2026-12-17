import { GAMES_CATALOG, GameId, Lang, getGameName } from './i18n';

export interface GameGuideExampleRow {
  labelNl: string;
  labelEn: string;
  valueNl: string;
  valueEn: string;
}

export interface GameGuideFaq {
  questionNl: string;
  questionEn: string;
  answerNl: string;
  answerEn: string;
}

export interface GameLandingGuideData {
  gameId: GameId;
  flagship: boolean;
  headingNl: string;
  headingEn: string;
  introNl: string;
  introEn: string;
  rulesStepsNl: readonly string[];
  rulesStepsEn: readonly string[];
  exampleTitleNl: string;
  exampleTitleEn: string;
  exampleCaptionNl: string;
  exampleCaptionEn: string;
  exampleRows: readonly GameGuideExampleRow[];
  faqs: readonly GameGuideFaq[];
  relatedGames: readonly GameId[];
}

export const FLAGSHIP_GAME_GUIDES: Partial<Record<GameId, GameLandingGuideData>> = {
  spoordle: {
    gameId: 'spoordle',
    flagship: true,
    headingNl: 'Spoor-dle: het dagelijkse NS-treinspel van Nederland',
    headingEn: 'Spoor-dle: the daily Dutch NS railway game',
    introNl:
      'Zoek je een leuk NS trein spel of wil je testen hoe goed je het Nederlandse spoornet kent? In Spoor-dle schat je elke dag de reguliere NS-reistijd tussen 5 echte stationsparen uit 2.500 Nederlandse trajecten — van Intercity’s in de Randstad tot regionale overstapverbindingen naar Groningen, Leeuwarden en Maastricht.',
    introEn:
      'Test how well you know the Netherlands railway network. Every day, Spoor-dle challenges you to estimate real NS train travel times across 5 authentic station pairs drawn from 2,500 Dutch routes — from direct Randstad Intercities to cross-country transfer journeys.',
    rulesStepsNl: [
      'Bekijk het vertrek- en aankomststation op de kaart en schat de snelste reguliere NS-reistijd in minuten.',
      'Zit je binnen ±5 minuten van de echte dienstregeling, dan scoor je de volle 1.000 punten (bij kortere ritten geldt een soepele 45-minutenbasis).',
      'Bij trajecten met een overstap verdien je +250 bonuspunten door het juiste overstapstation te noemen. Gebruik optioneel een treintype-hint (-100 pt).',
    ],
    rulesStepsEn: [
      'Inspect the departure and arrival stations on the Dutch map and estimate the fastest standard NS train time in minutes.',
      'Guessing within ±5 minutes earns the full 1,000 points (short hops use a forgiving 45-minute floor).',
      'On transfer routes, name a valid transfer station for +250 bonus points, or spend -100 pts on an optional train-type hint.',
    ],
    exampleTitleNl: 'Voorbeeldronde Spoor-dle',
    exampleTitleEn: 'Spoor-dle worked example',
    exampleCaptionNl: 'Rechtstreekse rit vs. traject met overstapbonus:',
    exampleCaptionEn: 'Direct route vs. transfer bonus route:',
    exampleRows: [
      {
        labelNl: 'Traject 1 (rechtstreeks)',
        labelEn: 'Route 1 (direct)',
        valueNl: 'Haarlem → Rotterdam Centraal · 55 min (gok 57 min = 1.000 pt)',
        valueEn: 'Haarlem → Rotterdam Centraal · 55m (guess 57m = 1,000 pts)',
      },
      {
        labelNl: 'Traject 2 (overstap)',
        labelEn: 'Route 2 (transfer)',
        valueNl: 'Groningen → Maastricht · 3u 34m · overstap Utrecht CS (+250 pt)',
        valueEn: 'Groningen → Maastricht · 3h 34m · transfer Utrecht CS (+250 pts)',
      },
      {
        labelNl: 'Deelbare uitslag',
        labelEn: 'Shareable score card',
        valueNl: '🚆 Spoor-dle · 🎯🟩🎯🟨🎯 · direct te plakken in WhatsApp',
        valueEn: '🚆 Spoor-dle · 🎯🟩🎯🟨🎯 · 1-click WhatsApp score card',
      },
    ],
    faqs: [
      {
        questionNl: 'Hoe wordt de NS-reistijd in Spoor-dle bepaald?',
        questionEn: 'How are NS train travel times determined in Spoor-dle?',
        answerNl:
          'Spoor-dle gebruikt 2.500 echte Nederlandse spoorverbindingen gebaseerd op de reguliere NS-dienstregeling (Intercity en Sprinter). Elke dag om middernacht staat een nieuwe vaste dagset van 5 trajecten klaar voor alle spelers.',
        answerEn:
          'Spoor-dle draws from 2,500 authentic Dutch rail pairs based on standard NS timetables (Intercity and Sprinter). Every midnight a fresh deterministic 5-route daily board unlocks for everyone.',
      },
      {
        questionNl: 'Kan ik oude Spoor-dle-dagen of tegen vrienden spelen?',
        questionEn: 'Can I replay past Spoor-dle days or challenge friends?',
        answerNl:
          'Ja. Via het tabblad Archief speel je elke eerdere dagpuzzel terug vanaf Dag #1, en met de Vriendenuitdaging deel je een directe link voor exact dezelfde 5 ritten.',
        answerEn:
          'Yes. Open the Archive tab to replay any previous daily board from Day #1, or create a Friend Challenge link to compete on the exact same 5 routes.',
      },
    ],
    relatedGames: ['stationpinpointer', 'nlprovinces', 'nlwater'],
  },

  nlprovinces: {
    gameId: 'nlprovinces',
    flagship: true,
    headingNl: 'NL Provincies & Steden: de Nederlandse stedenquiz op de kaart',
    headingEn: 'Dutch Provinces & Cities: Netherlands geography map quiz',
    introNl:
      'Oefen de Nederlandse topografie met deze interactieve Nederlandse steden quiz. In 5 dagelijkse rondes koppel je bekende én verrassende plaatsen uit alle 12 provincies aan de juiste provincie en prik je de exacte ligging op een blinde kaart van Nederland.',
    introEn:
      'Sharpen your Netherlands topography in this two-step Dutch cities and provinces map quiz. Across 5 daily rounds spanning distinct provinces, match each city to its province and drop a pin on a label-free map of the Netherlands.',
    rulesStepsNl: [
      'Stap 1: Kies uit de 12 Nederlandse provincies waarin de gevraagde stad of plaats ligt (60 bonuspunten per juiste provincie).',
      'Stap 2: Klik op de blinde kaart van Nederland zo dicht mogelijk bij de exacte locatie van de stad (tot 140 punten op basis van kilometerafwijking).',
      'Elke dagpuzzel bevat 5 plaatsen uit 5 verschillende provincies — samen goed voor maximaal 1.000 punten en een deelbare scorekaart.',
    ],
    rulesStepsEn: [
      'Step 1: Pick the correct Dutch province out of all 12 provinces (+60 pts per accurate match).',
      'Step 2: Drop your pin on the label-free Netherlands map as close as possible to the city (up to +140 pts by km accuracy).',
      'Every daily set features 5 cities across 5 distinct provinces for up to 1,000 points and a WhatsApp-ready emoji score card.',
    ],
    exampleTitleNl: 'Voorbeeldronde Nederlandse stedenquiz',
    exampleTitleEn: 'Worked example round',
    exampleCaptionNl: 'Zo scoor je 200 van de 200 punten in één ronde:',
    exampleCaptionEn: 'How a single 200-point round is scored:',
    exampleRows: [
      {
        labelNl: 'Opdracht',
        labelEn: 'Prompt',
        valueNl: 'Waar ligt Zwolle? (provinciehoofdstad aan de IJssel)',
        valueEn: 'Where is Zwolle? (provincial capital on the IJssel)',
      },
      {
        labelNl: 'Stap 1 · Provincie',
        labelEn: 'Step 1 · Province',
        valueNl: 'Overijssel gekozen → +60 pt',
        valueEn: 'Selected Overijssel → +60 pts',
      },
      {
        labelNl: 'Stap 2 · Kaartprik',
        labelEn: 'Step 2 · Map pin',
        valueNl: 'Pin op 4 km van centrum → +140 pt (totaal 200 / 200 pt 🎯)',
        valueEn: 'Pin within 4 km of center → +140 pts (total 200 / 200 pts 🎯)',
      },
    ],
    faqs: [
      {
        questionNl: 'Welke provincies en steden zitten in deze Nederland-quiz?',
        questionEn: 'Which provinces and cities are included in this quiz?',
        answerNl:
          'Alle 12 Nederlandse provincies (van Groningen en Friesland tot Zeeland en Limburg) met 48 zorgvuldig geselecteerde steden, provinciehoofdsteden en regionale kernen.',
        answerEn:
          'All 12 provinces of the Netherlands — from Groningen and Friesland to Zeeland and Limburg — represented by 48 curated cities, capitals, and regional hubs.',
      },
      {
        questionNl: 'Is NL Provincies & Steden geschikt om topografie te oefenen?',
        questionEn: 'Is this quiz useful for studying Dutch topography?',
        answerNl:
          'Ja. Na elke ronde zie je de exacte afstand in kilometers, de provincie en een kort aardrijkskundig weetje. In de Oefenstudio kun je onbeperkt nieuwe rondes spelen.',
        answerEn:
          'Yes. After every round you see the exact km error, province confirmation, and a short geographic fact, and Practice Studio offers unlimited replayable rounds.',
      },
    ],
    relatedGames: ['nlwater', 'stationpinpointer', 'spoordle'],
  },

  nlwater: {
    gameId: 'nlwater',
    flagship: true,
    headingNl: 'NL Wateren & Landschap: Nederlandse rivieren, meren en eilanden quiz',
    headingEn: 'Dutch Waters & Landscapes: rivers, lakes & landforms quiz',
    introNl:
      'Ken jij het verschil tussen de Waal, de IJssel, het Markermeer en de Biesbosch? In NL Wateren & Landschap prik je elke dag 5 Nederlandse rivieren, wateren, Waddeneilanden en landschappen op een blinde kaart van Nederland.',
    introEn:
      'Test your knowledge of Dutch waterways and physical geography. Locate 5 daily rivers, lakes, Wadden islands, polders, and national landscapes on a clean label-free map of the Netherlands.',
    rulesStepsNl: [
      'Lees de naam en categorie (rivier, meer, eiland, polder of natuurgebied) en zoom desgewenst in op de kaart.',
      'Plaats je pin zo dicht mogelijk bij het water of landschap. Binnen 10 km levert de volle 200 punten per ronde op.',
      'Na je klik zie je de exacte afstand in km én een korte aardrijkskundige toelichting over het ontstaan en gebruik van het gebied.',
    ],
    rulesStepsEn: [
      'Read the feature name and landform type (river, lake, island, polder, or landscape) and zoom in on the map.',
      'Drop your pin as close as possible; pinning within 10 km awards the full 200 points per round.',
      'Each reveal shows your exact distance error alongside a short physical geography note.',
    ],
    exampleTitleNl: 'Voorbeeldronde NL Wateren',
    exampleTitleEn: 'Worked example round',
    exampleCaptionNl: 'Van de Grote Rivieren tot het Waddengebied:',
    exampleCaptionEn: 'From the major Rhine-Meuse delta to the Wadden Sea:',
    exampleRows: [
      {
        labelNl: 'Gezocht water',
        labelEn: 'Target feature',
        valueNl: 'IJsselmeer · voormalige Zuiderzee achter de Afsluitdijk',
        valueEn: 'IJsselmeer · freshwater lake enclosed by the Afsluitdijk',
      },
      {
        labelNl: 'Kaartprik',
        labelEn: 'Map pin',
        valueNl: '6 km vanaf middelpunt → 200 / 200 pt 🎯',
        valueEn: '6 km from center → 200 / 200 pts 🎯',
      },
      {
        labelNl: 'Moeilijke modus',
        labelEn: 'Hard Mode',
        valueNl: 'Geen provinciegrenzen of teksthints (+25% XP)',
        valueEn: 'No province borders or text hints (+25% XP)',
      },
    ],
    faqs: [
      {
        questionNl: 'Welke Nederlandse wateren komen aan bod?',
        questionEn: 'Which Dutch waters and landscapes are covered?',
        answerNl:
          'De quiz bevat 32 bekende wateren en landschappen volgens Nederlandse topografie-eisen, waaronder Rijn, Waal, Maas, IJssel, IJsselmeer, Oosterschelde, Waddenzee, Veluwe, Biesbosch en Flevopolder.',
        answerEn:
          'The quiz spans 32 canonical Dutch waters and landscapes including the Rhine, Waal, Meuse, IJssel, IJsselmeer, Oosterschelde, Wadden Sea, Veluwe, Biesbosch, and Flevopolder.',
      },
    ],
    relatedGames: ['nlprovinces', 'spoordle', 'stationpinpointer'],
  },

  stationpinpointer: {
    gameId: 'stationpinpointer',
    flagship: true,
    headingNl: 'NS Station Prikker: wijs Nederlandse treinstations aan op de kaart',
    headingEn: 'NS Station Pinpointer: locate Dutch railway stations on the map',
    introNl:
      'Weet jij precies waar Station Amersfoort Centraal, Roosendaal of Zutphen ligt zonder plaatsnamen op de kaart? In NS Station Prikker plaats je 5 pinnen bij echte Nederlandse NS-stations op een strakke blinde kaart.',
    introEn:
      'Pin 5 real Dutch NS railway stations on a label-free map of the Netherlands. From major Intercity hubs like Utrecht Centraal to regional lines in Friesland and Limburg, every kilometer counts.',
    rulesStepsNl: [
      'Bekijk de stationsnaam uit het Nederlandse spoorwegnet (100+ grote en middelgrote NS-stations).',
      'Klik op de blinde Nederlandkaart om je pin te plaatsen en bevestig je keuze.',
      'Hoe kleiner de hemelsbrede afstand in km tot het echte station, hoe hoger je score (tot 200 punten per station, 1.000 pt totaal).',
    ],
    rulesStepsEn: [
      'Read the Dutch NS railway station name drawn from over 100 Intercity and Sprinter stations.',
      'Click on the label-free map of the Netherlands to place your pin and confirm.',
      'Closer pins earn more points up to 200 pts per station (1,000 pts daily max).',
    ],
    exampleTitleNl: 'Voorbeeldronde NS Station Prikker',
    exampleTitleEn: 'Worked example round',
    exampleCaptionNl: 'Nauwkeurig prikken op het spoorwegnet:',
    exampleCaptionEn: 'Precision pinpointing across the Dutch rail map:',
    exampleRows: [
      {
        labelNl: 'Station',
        labelEn: 'Station',
        valueNl: 'Amersfoort Centraal (belangrijk knooppunt naar Noord & Oost)',
        valueEn: 'Amersfoort Centraal (key north-east rail hub)',
      },
      {
        labelNl: 'Afstand & score',
        labelEn: 'Distance & score',
        valueNl: '3,2 km afwijking → 196 / 200 pt 🎯',
        valueEn: '3.2 km off → 196 / 200 pts 🎯',
      },
    ],
    faqs: [
      {
        questionNl: 'Wat is het verschil tussen Spoor-dle en NS Station Prikker?',
        questionEn: 'How does NS Station Pinpointer differ from Spoor-dle?',
        answerNl:
          'In Spoor-dle schat je de NS-reistijd tussen twee stations en het overstapstation. In NS Station Prikker draait het puur om topografie: waar op de kaart van Nederland ligt dat station?',
        answerEn:
          'Spoor-dle tests train travel times and transfer stations between station pairs, while NS Station Pinpointer tests pure spatial geography by asking you to place individual stations on the map.',
      },
    ],
    relatedGames: ['spoordle', 'nlprovinces', 'nlwater'],
  },

  landmarks: {
    gameId: 'landmarks',
    flagship: true,
    headingNl: 'Wereldwonderen Quiz: herken en prik 48 UNESCO-wereldwonderen',
    headingEn: 'World Landmarks & Wonders: pinpoint 48 iconic UNESCO sites',
    introNl:
      'Van Machu Picchu en Petra tot de Taj Mahal en de Kinderdijkse molens: in Wereldwonderen krijg je elke dag 5 beroemde monumenten en natuurwonderen voorgeschoteld om op de blinde wereldkaart te prikken.',
    introEn:
      'From Machu Picchu and Petra to Angkor Wat and the Colosseum, locate 5 iconic human and natural UNESCO wonders each day on a label-free world map.',
    rulesStepsNl: [
      'Lees de naam, bouwstijl of regiohint van het wereldwonder (in de Moeilijke modus zijn hints verborgen).',
      'Prik de locatie op de wereldkaart; elke ronde is goed voor maximaal 200 punten (1.000 pt totaal).',
      'Na elke ronde zie je de hemelsbrede afstand in km en een beknopt historisch achtergrondfeit.',
    ],
    rulesStepsEn: [
      'Read the landmark name and era clue (hidden in Hard Mode for extra XP).',
      'Drop your pin on the world map for up to 200 points per round (1,000 pts total).',
      'Every reveal draws the great-circle arc in km and shares a concise historical fact.',
    ],
    exampleTitleNl: 'Voorbeeldronde Wereldwonderen',
    exampleTitleEn: 'Worked example round',
    exampleCaptionNl: 'Zo werkt de afstandsberekening op wereldniveau:',
    exampleCaptionEn: 'How global distance scoring works:',
    exampleRows: [
      {
        labelNl: 'Wereldwonder',
        labelEn: 'Landmark',
        valueNl: 'Petra · rotsstad in zuidelijk Jordanië',
        valueEn: 'Petra · rose-red rock city in southern Jordan',
      },
      {
        labelNl: 'Jouw pin',
        labelEn: 'Your pin',
        valueNl: '62 km afwijking → 192 / 200 pt 🎯',
        valueEn: '62 km off → 192 / 200 pts 🎯',
      },
    ],
    faqs: [
      {
        questionNl: 'Hoeveel wereldwonderen en monumenten zitten er in het spel?',
        questionEn: 'How many landmarks are in the dataset?',
        answerNl:
          'Het spel bevat 48 iconische monumenten en UNESCO-werelderfgoedlocaties verspreid over alle continenten, met dagelijks een vaste selectie van 5 locaties.',
        answerEn:
          'The game features 48 curated cultural and natural UNESCO sites across every inhabited continent, with a deterministic 5-round daily challenge.',
      },
    ],
    relatedGames: ['pinpointer', 'physicalatlas', 'climatedetective'],
  },

  pinpointer: {
    gameId: 'pinpointer',
    flagship: true,
    headingNl: 'Kaartprikker: wereldsteden aanwijzen op een blinde wereldkaart',
    headingEn: 'Map Pinpointer: locate world cities on a label-free world map',
    introNl:
      'Hoe nauwkeurig is jouw wereldbeeld zonder plaatsnamen? In Kaartprikker wijs je elke dag 5 wereldsteden aan op een strakke, blinde kaart en zie je na elke klik de exacte grootcirkelafstand in kilometers.',
    introEn:
      'Put your spatial memory to the test on a label-free world map. Pin 5 world cities each day and see the exact great-circle arc and kilometer error after every round.',
    rulesStepsNl: [
      'Zoom en sleep over de blinde wereldkaart naar de regio van de gevraagde stad.',
      'Klik om je pin te plaatsen en bevestig. Binnen enkele tientallen kilometers scoor je bijna de volle 200 punten.',
      'Na 5 steden krijg je een compacte emoji-scorekaart die je direct in WhatsApp kunt delen.',
    ],
    rulesStepsEn: [
      'Pan and zoom across the label-free world map toward the prompted city.',
      'Drop and confirm your pin; close hits earn up to 200 points per city (1,000 pts total).',
      'Finish all 5 rounds to unlock a compact emoji score card ready for WhatsApp.',
    ],
    exampleTitleNl: 'Voorbeeldronde Kaartprikker',
    exampleTitleEn: 'Worked example round',
    exampleCaptionNl: 'Van Reykjavik tot Buenos Aires:',
    exampleCaptionEn: 'From Reykjavik to Buenos Aires:',
    exampleRows: [
      {
        labelNl: 'Doelstad',
        labelEn: 'Target city',
        valueNl: 'Lissabon (Portugal · Atlantische kust)',
        valueEn: 'Lisbon (Portugal · Atlantic coast)',
      },
      {
        labelNl: 'Resultaat',
        labelEn: 'Result',
        valueNl: '28 km afwijking → 197 / 200 pt 🎯',
        valueEn: '28 km error → 197 / 200 pts 🎯',
      },
    ],
    faqs: [
      {
        questionNl: 'Kan ik Kaartprikker ook alleen voor Europa oefenen?',
        questionEn: 'Can I practice Map Pinpointer for Europe only?',
        answerNl:
          'Ja, in de Oefenstudio kun je het regiofilter op Europa of Wereld zetten voor onbeperkte oefenrondes.',
        answerEn:
          'Yes — open Practice Studio and filter by Europe or World for unlimited rounds.',
      },
    ],
    relatedGames: ['landmarks', 'nlprovinces', 'distanceduel'],
  },

  flagreveal: {
    gameId: 'flagreveal',
    flagship: true,
    headingNl: 'Vlag Onthullen: dagelijkse vlaggenquiz met 6 verborgen tegels',
    headingEn: 'Flag Reveal: daily world flags puzzle behind 6 hidden tiles',
    introNl:
      'Herken jij alle 197 landenvlaggen al na één enkel hoekje? In Vlag Onthullen ligt de vlag van het mysterieland achter 6 tegels verborgen. Hoe minder tegels je nodig hebt, hoe hoger je dagscore.',
    introEn:
      'Can you identify any of the 197 national flags from a single corner? Each wrong guess uncovers one more tile and reveals the distance and compass direction to the mystery nation.',
    rulesStepsNl: [
      'Start met 1 zichtbare vlagtegel en typ je eerste landengok (in het Nederlands of Engels).',
      'Bij elke foute poging opent een extra tegel én zie je de afstand in km plus kompasrichting naar het doelland.',
      'Raad het land in zo min mogelijk pogingen (maximaal 6) voor tot 1.000 punten.',
    ],
    rulesStepsEn: [
      'Begin with 1 revealed tile and type any sovereign country.',
      'Each miss flips another tile and gives distance in km plus compass bearing.',
      'Solve in as few guesses as possible (up to 6) to earn up to 1,000 points.',
    ],
    exampleTitleNl: 'Voorbeeldronde Vlag Onthullen',
    exampleTitleEn: 'Worked example round',
    exampleCaptionNl: 'Combineer vlagkleuren met kompasrichting:',
    exampleCaptionEn: 'Combine flag patterns with compass clues:',
    exampleRows: [
      {
        labelNl: 'Poging 1',
        labelEn: 'Guess 1',
        valueNl: 'Zweden → 415 km ↗ (2e tegel opent: blauw-wit kruis)',
        valueEn: 'Sweden → 415 km ↗ (2nd tile opens: blue-white cross)',
      },
      {
        labelNl: 'Poging 2',
        labelEn: 'Guess 2',
        valueNl: 'Finland → 🎯 840 / 1.000 pt (🟥🎯⬜⬜⬜⬜)',
        valueEn: 'Finland → 🎯 840 / 1,000 pts (🟥🎯⬜⬜⬜⬜)',
      },
    ],
    faqs: [
      {
        questionNl: 'Wil je alle 197 vlaggen achter elkaar oefenen?',
        questionEn: 'Want to practice all 197 flags in one run?',
        answerNl:
          'Gebruik de 197 Vlaggen Quiz op dailyglobe.nl/vlaggen-quiz om alle vlaggen tegen de klok per continent te trainen.',
        answerEn:
          'Try the timed All 197 Flags Quiz at dailyglobe.nl/vlaggen-quiz to drill every national flag by continent.',
      },
    ],
    relatedGames: ['silhouette', 'heatmap', 'capitalsprint'],
  },

  silhouette: {
    gameId: 'silhouette',
    flagship: true,
    headingNl: 'Omtrek-Raadspel: herken landen aan hun silhouet (Nederlands Worldle)',
    headingEn: 'Silhouette Guesser: identify mystery countries from their outline',
    introNl:
      'Herken het dagelijkse mysterieland puur aan zijn landomtrek. Met haarscherpe vectorcontouren van alle 197 landen krijg je na elke gok de exacte afstand in km, kompasrichting en nabijheid.',
    introEn:
      'Identify the daily mystery country purely from its crisp Natural Earth silhouette. Every guess returns exact kilometer distance, compass bearing, and proximity percentage.',
    rulesStepsNl: [
      'Bestudeer de vorm van het land (in de Moeilijke modus is de omtrek willekeurig gedraaid).',
      'Typ een land uit de 197 soevereine staten; je hebt maximaal 6 pogingen.',
      'Gebruik kompasrichting en afstand om direct naar het juiste werelddeel en land te navigeren.',
    ],
    rulesStepsEn: [
      'Inspect the isolated country silhouette (rotated randomly in Hard Mode).',
      'Guess from all 197 sovereign nations within 6 tries.',
      'Triangulate using kilometer distance, compass arrow, and proximity percentage.',
    ],
    exampleTitleNl: 'Voorbeeldronde Omtrek-Raadspel',
    exampleTitleEn: 'Worked example round',
    exampleCaptionNl: 'Trianguleren in 3 pogingen:',
    exampleCaptionEn: 'Triangulating in 3 guesses:',
    exampleRows: [
      {
        labelNl: 'Poging 1',
        labelEn: 'Guess 1',
        valueNl: 'Spanje → 1.720 km ↘ (81% nabijheid)',
        valueEn: 'Spain → 1,720 km ↘ (81% proximity)',
      },
      {
        labelNl: 'Poging 2',
        labelEn: 'Guess 2',
        valueNl: 'Griekenland → 🎯 840 / 1.000 pt',
        valueEn: 'Greece → 🎯 840 / 1,000 pts',
      },
    ],
    faqs: [
      {
        questionNl: 'Zitten alle 197 landen van de wereld in het Omtrek-Raadspel?',
        questionEn: 'Does Silhouette Guesser include all 197 countries?',
        answerNl:
          'Ja, alle 197 soevereine landen zijn inbegrepen met 50m Natural Earth vectorgeometrie, waarbij kleine eilandstaten met gebalanceerde weging voorkomen.',
        answerEn:
          'Yes — all 197 sovereign nations are rendered with 50m Natural Earth vector geometry.',
      },
    ],
    relatedGames: ['heatmap', 'borderroute', 'flagreveal'],
  },

  geogrid: {
    gameId: 'geogrid',
    flagship: true,
    headingNl: 'GeoGrid 3×3: combineer aardrijkskundige kenmerken in een logisch raster',
    headingEn: 'GeoGrid 3×3: match row and column geography constraints',
    introNl:
      'Vul het 3×3-raster met 9 unieke landen die voldoen aan zowel de rij- als de kolomvoorwaarde — zoals continent, kustlijn, beginstletter, buurlanden of bevolkingsgrootte.',
    introEn:
      'Fill all 9 cells with unique countries satisfying both row and column geography constraints — from continents and coastlines to letter rules and population brackets.',
    rulesStepsNl: [
      'Kies een leeg vakje en lees zowel de rij- als de kolomregel.',
      'Vul een uniek land in dat aan beide voorwaarden voldoet (elk land mag maar één keer gebruikt worden).',
      'Je hebt 12 beurten om alle 9 vakken te vullen; een vol bord levert de maximale 1.000 punten op.',
    ],
    rulesStepsEn: [
      'Select any open cell and check both its row and column constraints.',
      'Enter a unique country matching both rules (no country may be reused).',
      'Complete all 9 cells within 12 attempts for the full 1,000 points.',
    ],
    exampleTitleNl: 'Voorbeeldvakje GeoGrid 3×3',
    exampleTitleEn: 'Worked GeoGrid cell example',
    exampleCaptionNl: 'Kruispunt van twee voorwaarden:',
    exampleCaptionEn: 'Intersection of two geographic rules:',
    exampleRows: [
      {
        labelNl: 'Rij × Kolom',
        labelEn: 'Row × Column',
        valueNl: 'Europa × Geen zeekust (binnenstaat)',
        valueEn: 'Europe × Landlocked nation',
      },
      {
        labelNl: 'Geldig antwoord',
        labelEn: 'Valid answer',
        valueNl: 'Zwitserland, Oostenrijk of Tsjechië → 🟩 +110 pt',
        valueEn: 'Switzerland, Austria, or Czechia → 🟩 +110 pts',
      },
    ],
    faqs: [
      {
        questionNl: 'Heeft elk vakje in GeoGrid gegarandeerd meerdere antwoorden?',
        questionEn: 'Does every GeoGrid cell guarantee valid answers?',
        answerNl:
          'Ja, de dagelijkse generator controleert vooraf elk van de 9 vakken zodat er altijd meerdere geldige landen bestaan.',
        answerEn:
          'Yes, our deterministic generator validates all 9 intersections upfront to ensure multiple valid nations exist per cell.',
      },
    ],
    relatedGames: ['capitaldeduction', 'borderroute', 'neighborrush'],
  },

  climatedetective: {
    gameId: 'climatedetective',
    flagship: true,
    headingNl: 'Klimaatdetective: herken steden aan hun klimaatgrafiek (Köppen-Geiger)',
    headingEn: 'Climate Detective: match world cities to their climate chart',
    introNl:
      'Lees de maandelijkse temperatuurcurve en neerslagstaafjes zoals in de aardrijkskundeles. Leid het halfrond, zeeklimaat of woestijnklimaat af en koppel de klimaatgrafiek aan de juiste stad.',
    introEn:
      'Read monthly temperature curves and precipitation bars to deduce the hemisphere, Köppen climate zone, and matching world city across 5 daily rounds.',
    rulesStepsNl: [
      'Kijk eerst naar de temperatuurcurve: piekt die in juli (noordelijk halfrond) of januari (zuidelijk halfrond)?',
      'Let op de neerslagverdeling: natte zomers (moesson), droge zomers (Mediterraans Cs) of het hele jaar neerslag (zeeklimaat Cf).',
      'Kies de juiste stad of klik op de klimaatregio voor maximaal 200 punten per ronde (1.000 pt totaal).',
    ],
    rulesStepsEn: [
      'Check the temperature curve first: July peak indicates Northern Hemisphere, January peak indicates Southern Hemisphere.',
      'Inspect rainfall seasonality: dry summers (Mediterranean), wet summers (monsoon), or year-round precipitation (oceanic/tropical).',
      'Match all 5 climate diagrams to score up to 1,000 points.',
    ],
    exampleTitleNl: 'Voorbeeldanalyse klimaatgrafiek',
    exampleTitleEn: 'Worked climate diagram reading',
    exampleCaptionNl: 'Van grafiek naar Köppen-klimaat en stad:',
    exampleCaptionEn: 'From diagram to Köppen class and city:',
    exampleRows: [
      {
        labelNl: 'Signaal',
        labelEn: 'Clue',
        valueNl: 'Temperatuurpiek in januari (~22 °C) + droge zomer, natte winter (juli)',
        valueEn: 'January temperature peak (~22 °C) + dry summer, wet winter (July)',
      },
      {
        labelNl: 'Conclusie',
        labelEn: 'Deduction',
        valueNl: 'Zuidelijk halfrond · Mediterraans Cs-klimaat → Kaapstad 🎯',
        valueEn: 'Southern Hemisphere · Mediterranean Cs climate → Cape Town 🎯',
      },
    ],
    faqs: [
      {
        questionNl: 'Sluit Klimaatdetective aan bij aardrijkskunde op havo/vwo?',
        questionEn: 'Does Climate Detective use standard Köppen climate zones?',
        answerNl:
          'Ja, alle klimaatgrafieken tonen temperatuur (°C) en maandneerslag (mm) met uitleg volgens het Köppen-Geiger klimaatsysteem (A, B, C, D en E-klimaten).',
        answerEn:
          'Yes, every diagram plots monthly °C and mm rainfall paired with official Köppen-Geiger climate classifications (A, B, C, D, E).',
      },
    ],
    relatedGames: ['physicalatlas', 'coordduel', 'antipode'],
  },
};

function buildFallbackGuide(gameId: GameId): GameLandingGuideData {
  const meta = GAMES_CATALOG.find((g) => g.id === gameId)!;
  const nameNl = getGameName(meta, 'nl');
  const nameEn = getGameName(meta, 'en');
  const related = GAMES_CATALOG.filter(
    (g) => g.id !== gameId && (g.category === meta.category || g.featured)
  )
    .slice(0, 3)
    .map((g) => g.id);

  return {
    gameId,
    flagship: false,
    headingNl: `${nameNl}: ${meta.subtitleNl}`,
    headingEn: `${nameEn}: ${meta.subtitleEn}`,
    introNl: `${meta.rulesNl} Elke dag om middernacht staat een nieuwe dagpuzzel klaar op dailyglobe.nl, inclusief archief en een directe emoji-scorekaart voor WhatsApp.`,
    introEn: `${meta.rulesEn} A fresh deterministic puzzle unlocks every midnight on dailyglobe.nl, complete with archive replay and a 1-click WhatsApp emoji score card.`,
    rulesStepsNl: [
      `Formaat: ${meta.formatNl} — speel direct in je browser zonder account.`,
      meta.rulesNl,
      'Na afloop kopieer of deel je direct je spoilervrije emoji-scorekaart inclusief link naar de dagpuzzel.',
    ],
    rulesStepsEn: [
      `Format: ${meta.formatEn} — play instantly in your browser with no sign-up.`,
      meta.rulesEn,
      'When finished, copy or share your spoiler-free emoji score card directly to WhatsApp.',
    ],
    exampleTitleNl: `Zo werkt ${nameNl}`,
    exampleTitleEn: `How ${nameEn} plays`,
    exampleCaptionNl: 'Dagelijks speelklaar op telefoon en desktop:',
    exampleCaptionEn: 'Ready daily on mobile and desktop:',
    exampleRows: [
      {
        labelNl: 'Spelduur',
        labelEn: 'Session length',
        valueNl: meta.formatNl,
        valueEn: meta.formatEn,
      },
      {
        labelNl: 'Dagscore',
        labelEn: 'Daily score',
        valueNl: `Tot ${meta.maxScore.toLocaleString('nl-NL')} punten (gelijk gewogen in Mini Daily 5)`,
        valueEn: `Up to ${meta.maxScore.toLocaleString('en-US')} points (normalized in Mini Daily 5)`,
      },
    ],
    faqs: [
      {
        questionNl: `Kan ik ${nameNl} gratis en zonder account spelen?`,
        questionEn: `Can I play ${nameEn} for free without an account?`,
        answerNl:
          'Ja, alle 20 spellen op dailyglobe.nl zijn volledig gratis, werken zonder account en slaan je reeks en beste scores automatisch op in je browser.',
        answerEn:
          'Yes, all 20 games on dailyglobe.nl are completely free, require no account, and save your streak and best scores locally in your browser.',
      },
    ],
    relatedGames: related,
  };
}

export function getGameLandingGuide(gameId: GameId): GameLandingGuideData {
  return FLAGSHIP_GAME_GUIDES[gameId] ?? buildFallbackGuide(gameId);
}

export function getGuideText(guide: GameLandingGuideData, lang: Lang) {
  return {
    heading: lang === 'nl' ? guide.headingNl : guide.headingEn,
    intro: lang === 'nl' ? guide.introNl : guide.introEn,
    rulesSteps: lang === 'nl' ? guide.rulesStepsNl : guide.rulesStepsEn,
    exampleTitle: lang === 'nl' ? guide.exampleTitleNl : guide.exampleTitleEn,
    exampleCaption: lang === 'nl' ? guide.exampleCaptionNl : guide.exampleCaptionEn,
    exampleRows: guide.exampleRows.map((row) => ({
      label: lang === 'nl' ? row.labelNl : row.labelEn,
      value: lang === 'nl' ? row.valueNl : row.valueEn,
    })),
    faqs: guide.faqs.map((faq) => ({
      question: lang === 'nl' ? faq.questionNl : faq.questionEn,
      answer: lang === 'nl' ? faq.answerNl : faq.answerEn,
    })),
    relatedGames: guide.relatedGames,
  };
}
