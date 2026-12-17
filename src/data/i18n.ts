export type Lang = 'en' | 'nl';

export type GameId =
  | 'spoordle'
  | 'silhouette'
  | 'heatmap'
  | 'borderroute'
  | 'flagreveal'
  | 'pinpointer'
  | 'geogrid'
  | 'capitaldeduction'
  | 'higherlower'
  | 'neighborrush'
  | 'distanceduel'
  | 'capitalsprint'
  | 'stationpinpointer'
  | 'coordduel'
  | 'climatedetective'
  | 'physicalatlas'
  | 'antipode'
  | 'nlwater'
  | 'nlprovinces'
  | 'landmarks';

export type GameCategory = 'netherlands' | 'maps' | 'countries' | 'science';
export type GameCategoryFilter = 'all' | GameCategory;

export type GameDifficulty = 'easy' | 'medium' | 'challenging';
export type GameDifficultyFilter = 'all' | GameDifficulty;

export const GAME_CATEGORIES: readonly {
  id: GameCategoryFilter;
  labelEn: string;
  labelNl: string;
}[] = [
  { id: 'all', labelEn: 'All', labelNl: 'Alle' },
  { id: 'netherlands', labelEn: 'Netherlands', labelNl: 'Nederland' },
  { id: 'maps', labelEn: 'Maps & Pinpointing', labelNl: 'Kaarten & Prikken' },
  { id: 'countries', labelEn: 'Countries & Borders', labelNl: 'Landen & Grenzen' },
  { id: 'science', labelEn: 'Climate & Coordinates', labelNl: 'Klimaat & Coördinaten' },
];

export const GAME_DIFFICULTIES: readonly {
  id: GameDifficultyFilter;
  labelEn: string;
  labelNl: string;
}[] = [
  { id: 'all', labelEn: 'All levels', labelNl: 'Alle niveaus' },
  { id: 'easy', labelEn: 'Easy', labelNl: 'Makkelijk' },
  { id: 'medium', labelEn: 'Medium', labelNl: 'Gemiddeld' },
  { id: 'challenging', labelEn: 'Challenging', labelNl: 'Uitdagend' },
];

export function getDifficultyLabel(difficulty: GameDifficulty, lang: Lang): string {
  const found = GAME_DIFFICULTIES.find((d) => d.id === difficulty);
  if (!found) return difficulty;
  return lang === 'nl' ? found.labelNl : found.labelEn;
}

export interface GameMeta {
  id: GameId;
  category: GameCategory;
  difficulty: GameDifficulty;
  nameEn: string;
  nameNl: string;
  subtitleEn: string;
  subtitleNl: string;
  formatEn: string;
  formatNl: string;
  supportsHardMode?: boolean;
  rulesEn: string;
  rulesNl: string;
  maxScore: number;
  featured?: boolean;
}

export const GAMES_CATALOG: readonly GameMeta[] = [
  {
    id: 'spoordle',
    category: 'netherlands',
    difficulty: 'medium',
    nameEn: 'Spoor-dle',
    nameNl: 'Spoor-dle',
    subtitleEn: 'Dutch NS rail travel times & transfer stations',
    subtitleNl: 'Nederlandse NS-reistijden & overstapstations',
    formatEn: '5 routes · ~2 min',
    formatNl: '5 ritten · ~2 min',
    rulesEn:
      'Estimate the fastest standard NS train travel time across 5 Dutch station pairs from 2,500 real routes. Guessing within ±5 minutes awards 1,000 points (short trips softened with a 45m base). Name a transfer station for +250 bonus points, or use an optional train-type hint (-100 pts). Daily totals normalize Spoor-dle to 1,000 pts so every game carries equal weight.',
    rulesNl:
      'Schat de snelste reguliere NS-treinreistijd voor 5 Nederlandse trajecten uit 2.500 echte ritten. Binnen ±5 minuten levert 1.000 punten op (korte ritten met min. 45m basis). Raad het overstapstation voor +250 bonuspunten of gebruik optioneel een hint (-100 pt). Voor dagtotalen wordt Spoor-dle omgerekend naar 1.000 pt zodat elk spel even zwaar telt.',
    maxScore: 6000,
    featured: true,
  },
  {
    id: 'silhouette',
    category: 'countries',
    difficulty: 'medium',
    nameEn: 'Silhouette Guesser',
    nameNl: 'Omtrek-Raadspel',
    subtitleEn: 'Identify the mystery country from its outline',
    subtitleNl: 'Herken het mysterieland aan de landomtrek',
    formatEn: '6 guesses · ~1 min',
    formatNl: '6 pogingen · ~1 min',
    supportsHardMode: true,
    rulesEn:
      'Identify the mystery country from its isolated Natural Earth outline in up to 6 guesses. Each wrong guess reveals the distance in km, compass direction, and proximity percentage.',
    rulesNl:
      'Raad het mysterieland aan de hand van de geïsoleerde omtrek in maximaal 6 pogingen. Elke foute gok toont de afstand in km, kompasrichting en nabijheidspercentage.',
    maxScore: 1000,
  },
  {
    id: 'heatmap',
    category: 'maps',
    difficulty: 'medium',
    nameEn: 'Heat Map',
    nameNl: 'Warmtekaart',
    subtitleEn: 'Shade countries warmer or colder to find the target',
    subtitleNl: 'Kleur landen warmer of kouder om het doelland te vinden',
    formatEn: 'Par 6 · ~2 min',
    formatNl: 'Doel 6 · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Guess any country on the world map by typing or clicking. Each guessed country fills warmer as you get closer to the hidden target country. In Hard Mode, country hover names are hidden so you navigate purely from map knowledge.',
    rulesNl:
      'Raad een land op de wereldkaart door te typen of klikken. Elk geraden land kleurt warmer naarmate je dichter bij het verborgen doelland komt. In de Moeilijke modus zijn landnamen bij aanwijzen verborgen.',
    maxScore: 1000,
  },
  {
    id: 'borderroute',
    category: 'countries',
    difficulty: 'medium',
    nameEn: 'Border Route',
    nameNl: 'Grensroute',
    subtitleEn: 'Connect Country A to Country B via bordering nations',
    subtitleNl: 'Verbind Land A met Land B via aangrenzende landen',
    formatEn: 'Path puzzle · ~2 min',
    formatNl: 'Routepuzzel · ~2 min',
    rulesEn:
      'Build a continuous chain of bordering countries (including Eurotunnel and Øresund links) connecting the start country to the destination in as close to the optimal shortest path as possible.',
    rulesNl:
      'Bouw een aaneengesloten keten van buurlanden (inclusief Kanaaltunnel en Sontbrug) van het startland naar het eindland in zo dicht mogelijk bij de kortste route.',
    maxScore: 1000,
  },
  {
    id: 'flagreveal',
    category: 'countries',
    difficulty: 'easy',
    nameEn: 'Flag Reveal',
    nameNl: 'Vlag Onthullen',
    subtitleEn: 'Uncover 6 hidden flag tiles with distance clues',
    subtitleNl: 'Onthul 6 vlagtegels met afstands- en richtingsaanwijzingen',
    formatEn: '6 tiles · ~1 min',
    formatNl: '6 tegels · ~1 min',
    supportsHardMode: true,
    rulesEn:
      'A country flag is hidden behind 6 tiles. One tile starts open; each wrong guess flips another tile and gives distance and compass direction to the mystery country.',
    rulesNl:
      'Een landenvlag ligt verborgen achter 6 tegels. Eén tegel is open; elke foute gok opent een nieuwe tegel en geeft afstand en richting tot het mysterieland.',
    maxScore: 1000,
  },
  {
    id: 'pinpointer',
    category: 'maps',
    difficulty: 'medium',
    nameEn: 'Map Pinpointer',
    nameNl: 'Kaartprikker',
    subtitleEn: 'Drop pins on 5 world cities on a label-free map',
    subtitleNl: 'Plaats pinnen bij 5 wereldsteden op een blinde kaart',
    formatEn: '5 cities · ~2 min',
    formatNl: '5 steden · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Click on the label-free world map to place your pin as close as possible to 5 cities. Each round awards up to 200 points (1,000 max) and draws the geodesic arc to the true location.',
    rulesNl:
      'Klik op de blinde wereldkaart om je pin zo dicht mogelijk bij 5 steden te plaatsen. Elke ronde levert tot 200 punten op (max. 1.000) en toont de grootcirkelboog naar de echte locatie.',
    maxScore: 1000,
  },
  {
    id: 'geogrid',
    category: 'countries',
    difficulty: 'challenging',
    nameEn: 'GeoGrid 3×3',
    nameNl: 'GeoGrid 3×3',
    subtitleEn: 'Match row and column geography constraints',
    subtitleNl: 'Combineer rij- en kolomcriteria in een 3×3 raster',
    formatEn: '3×3 grid · ~3 min',
    formatNl: '3×3 raster · ~3 min',
    rulesEn:
      'Fill all 9 cells with unique countries that satisfy BOTH the row and column criteria. Every cell is guaranteed to have valid answers. You have 12 attempts (110 pts per cell; 1,000 pts for a full board).',
    rulesNl:
      'Vul alle 9 vakjes met unieke landen die aan ZOWEL het rij- als het kolomcriterium voldoen. Elk vak heeft gegarandeerd geldige antwoorden. Je hebt 12 pogingen (110 pt per vak; 1.000 pt bij een vol bord).',
    maxScore: 1000,
  },
  {
    id: 'capitaldeduction',
    category: 'countries',
    difficulty: 'challenging',
    nameEn: 'Capital & Stats',
    nameNl: 'Hoofdstad & Feiten',
    subtitleEn: 'Deduce a nation from currency, language & population',
    subtitleNl: 'Leid een land af via valuta, taal, bevolking en afstand',
    formatEn: '7 guesses · ~2 min',
    formatNl: '7 pogingen · ~2 min',
    rulesEn:
      'Use attribute clues after every guess — continent, capital initial, currency, language, population (higher/lower), and compass distance — to pinpoint the mystery country within 7 tries.',
    rulesNl:
      'Gebruik kenmerken na elke gok — continent, beginletter hoofdstad, valuta, taal, inwoners (hoger/lager) en kompasafstand — om het land binnen 7 pogingen te vinden.',
    maxScore: 1000,
  },
  {
    id: 'higherlower',
    category: 'countries',
    difficulty: 'easy',
    nameEn: 'Higher or Lower',
    nameNl: 'Hoger of Lager',
    subtitleEn: 'Compare population and land area across 10 nation duels',
    subtitleNl: 'Vergelijk inwoneraantal en oppervlakte in 10 landenduellen',
    formatEn: '10 duels · ~1 min',
    formatNl: '10 duellen · ~1 min',
    rulesEn:
      'Compare two countries on population or land area (km²) across 10 rounds. Decide whether the second nation is higher or lower than the first. Each correct call earns 100 points.',
    rulesNl:
      'Vergelijk twee landen op inwoneraantal of oppervlakte (km²) in 10 rondes. Kies of het tweede land hoger of lager scoort dan het eerste. Elk goed antwoord levert 100 punten op.',
    maxScore: 1000,
  },
  {
    id: 'neighborrush',
    category: 'countries',
    difficulty: 'medium',
    nameEn: 'Neighbor Rush',
    nameNl: 'Buurlanden Race',
    subtitleEn: 'Name every bordering country of the highlighted nation',
    subtitleNl: 'Noem alle buurlanden van het gemarkeerde land',
    formatEn: '3 lives · ~1 min',
    formatNl: '3 levens · ~1 min',
    rulesEn:
      'Type every land-bordering neighbor of the highlighted country from memory. The zoomable map reveals each neighbor as you find it (no map clicking or name spoilers). Up to 3 wrong guesses are allowed.',
    rulesNl:
      'Typ alle landgrenzende buurlanden van het gemarkeerde land uit je hoofd. De zoombare kaart onthult elk gevonden buurland (geen klikken of naamspoilers op de kaart). Je mag maximaal 3 fouten maken.',
    maxScore: 1000,
  },
  {
    id: 'distanceduel',
    category: 'maps',
    difficulty: 'easy',
    nameEn: 'Distance Duel',
    nameNl: 'Afstandsduel',
    subtitleEn: 'Decide which of two world cities is closer to the target',
    subtitleNl: 'Kies welke van twee wereldsteden dichter bij het doel ligt',
    formatEn: '8 duels · ~2 min',
    formatNl: '8 duellen · ~2 min',
    rulesEn:
      'Across 8 rounds, pick which of two cities is closer by great-circle distance to the target city. After each choice, both geodesic arcs and exact km distances are revealed on the map.',
    rulesNl:
      'Kies in 8 rondes welke van twee steden hemelsbreed het dichtst bij de doelstad ligt. Na elke keuze zie je beide grootcirkelbogen en exacte kilometers op de kaart.',
    maxScore: 1000,
  },
  {
    id: 'capitalsprint',
    category: 'countries',
    difficulty: 'easy',
    nameEn: 'Capital Sprint',
    nameNl: 'Hoofdsteden Sprint',
    subtitleEn: '60-second rapid-fire world capitals quiz with streak bonuses',
    subtitleNl: '60 seconden snelle hoofdstedenquiz met reeksbonussen',
    formatEn: '60s sprint',
    formatNl: '60 sec. sprint',
    rulesEn:
      'Match as many countries to their capitals as you can in 60 seconds using buttons or keys 1–4. Each correct answer scores 50 points plus streak bonuses up to 1,000 points.',
    rulesNl:
      'Koppel in 60 seconden zoveel mogelijk landen aan hun hoofdstad via knoppen of toetsen 1–4. Elk goed antwoord levert 50 punten plus reeksbonus op tot maximaal 1.000 punten.',
    maxScore: 1000,
  },
  {
    id: 'stationpinpointer',
    category: 'netherlands',
    difficulty: 'medium',
    nameEn: 'NS Station Pinpointer',
    nameNl: 'NS Station Prikker',
    subtitleEn: 'Locate 5 Dutch NS railway stations on a label-free NL map',
    subtitleNl: 'Prik 5 Nederlandse NS-stations op een blinde kaart van NL',
    formatEn: '5 stations · ~2 min',
    formatNl: '5 stations · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Zoom and click on the label-free Netherlands rail map to pinpoint 5 Dutch NS stations. Within 4 km awards 200 points per station (1,000 max); optional province hints cost 20 points.',
    rulesNl:
      'Zoom in en klik op de blinde spoorkaart van Nederland om 5 NS-stations aan te wijzen. Binnen 4 km levert 200 punten op (max. 1.000); een optionele provinciehint kost 20 punten.',
    maxScore: 1000,
  },
  {
    id: 'coordduel',
    category: 'science',
    difficulty: 'challenging',
    nameEn: 'Latitude & Meridian Showdown',
    nameNl: 'Breedte- & Lengtegraad Duel',
    subtitleEn: 'Which city is further north or east? Beat cartographic illusions',
    subtitleNl: 'Welke stad ligt noordelijker of oostelijker? Doorzie kaartillusies',
    formatEn: '8 duels · ~2 min',
    formatNl: '8 duellen · ~2 min',
    rulesEn:
      'Across 8 rounds alternating latitude (further North) and longitude (further East), compare deceptive world pairs like Rome vs. New York or Lima vs. Miami. Parallels and meridians appear on the map after each choice.',
    rulesNl:
      'Vergelijk in 8 rondes afwisselend breedtegraad (noordelijker) en lengtegraad (oostelijker) tussen verrassende paren zoals Rome en New York. Na elke keuze verschijnen de exacte parallellen of meridianen op de kaart.',
    maxScore: 1000,
  },
  {
    id: 'climatedetective',
    category: 'science',
    difficulty: 'challenging',
    nameEn: 'Climate Detective',
    nameNl: 'Klimaatdetective',
    subtitleEn: 'Identify world cities from Walter-Lieth climographs & Köppen clues',
    subtitleNl: 'Herken wereldsteden aan klimaatdiagrammen en Köppen-codes',
    formatEn: '5 stations · ~2 min',
    formatNl: '5 stations · ~2 min',
    rulesEn:
      'Read monthly temperature curves (°C) and precipitation bars (mm) across 5 real climate stations to deduce the city. Use an optional Köppen code & elevation hint for -50 points.',
    rulesNl:
      'Lees maandelijkse temperatuurlijnen (°C) en neerslagstaven (mm) van 5 echte weerstations om de juiste stad te kiezen. Een optionele Köppen-code en hoogtehint kost 50 punten.',
    maxScore: 1000,
  },
  {
    id: 'physicalatlas',
    category: 'science',
    difficulty: 'challenging',
    nameEn: 'Physical Atlas',
    nameNl: 'Fysische Atlas',
    subtitleEn: 'Pinpoint iconic straits, mountain ranges, deserts, deltas & trenches',
    subtitleNl: 'Prik beroemde zeestraten, gebergten, woestijnen, delta’s en troggen',
    formatEn: '5 landforms · ~2 min',
    formatNl: '5 locaties · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Drop pins on a label-free world map to locate 5 iconic physical geography landforms — from the Strait of Malacca to the Atacama Desert and Mariana Trench. Up to 200 points per round (1,000 max); optional physical clues cost 20 points.',
    rulesNl:
      'Plaats pinnen op een blinde wereldkaart bij 5 beroemde fysisch-geografische verschijnselen — van Straat Malakka tot de Atacamawoestijn en Marianentrog. Tot 200 punten per ronde (max. 1.000); een optionele hint kost 20 punten.',
    maxScore: 1000,
  },
  {
    id: 'antipode',
    category: 'maps',
    difficulty: 'challenging',
    nameEn: 'Antipode Hunter',
    nameNl: 'Tegenvoeter Jager',
    subtitleEn: 'Tunnel through Earth’s center to pinpoint the opposite side of the globe',
    subtitleNl: 'Graaf dwars door de aarde en prik de exacte tegenvoeter op de aardbol',
    formatEn: '5 cities · ~2 min',
    formatNl: '5 steden · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Given an origin city pinned on the globe, click where you would emerge if you tunneled straight through Earth’s center (-latitude, longitude ±180°). Up to 200 points per round across 5 cities (1,000 max).',
    rulesNl:
      'Vanaf een startstad op de wereldkaart prik je de plek aan de exact andere kant van de aarde (-breedtegraad, lengtegraad ±180°). Tot 200 punten per ronde over 5 steden (max. 1.000).',
    maxScore: 1000,
  },
  {
    id: 'nlwater',
    category: 'netherlands',
    difficulty: 'medium',
    nameEn: 'Dutch Waters & Landscapes',
    nameNl: 'NL Wateren & Landschap',
    subtitleEn: 'Pinpoint Dutch rivers, lakes, estuaries, Delta Works & glacial ridges',
    subtitleNl: 'Prik Nederlandse rivieren, meren, Deltawerken, stuwwallen & eilanden',
    formatEn: '5 locations · ~2 min',
    formatNl: '5 locaties · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Zoom and drop pins on a label-free physical map of the Netherlands across 5 iconic rivers, lakes, estuaries, islands, and landscapes. Within 8 km awards 200 points (1,000 max); optional province hints cost 20 points. Learn a short geography fact after every round.',
    rulesNl:
      'Zoom in en plaats pinnen op een blinde fysische kaart van Nederland bij 5 bekende rivieren, meren, Deltawerken, Waddeneilanden en stuwwallen. Binnen 8 km levert 200 punten op (max. 1.000); een optionele provinciehint kost 20 punten. Na elke ronde krijg je een korte aardrijkskunde-uitleg.',
    maxScore: 1000,
  },
  {
    id: 'nlprovinces',
    category: 'netherlands',
    difficulty: 'easy',
    nameEn: 'Dutch Provinces & Cities',
    nameNl: 'NL Provincies & Steden',
    subtitleEn: 'Pick the Dutch province and pinpoint 5 cities across the Netherlands',
    subtitleNl: 'Kies de juiste provincie en prik 5 Nederlandse steden op de kaart',
    formatEn: '5 cities · ~2 min',
    formatNl: '5 steden · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Across 5 daily rounds featuring Dutch provincial capitals and major cities, first select the right province (+50 pts) and then drop your pin on the label-free Netherlands map (+150 pts within 6 km; 1,000 max). Optional regional hints cost 20 points.',
    rulesNl:
      'Kies in 5 dagelijkse rondes eerst de juiste Nederlandse provincie (+50 pt) bij een provinciehoofdstad of regionale stad en plaats daarna je pin op de blinde kaart van Nederland (+150 pt binnen 6 km; max. 1.000). Een optionele regiohint kost 20 punten.',
    maxScore: 1000,
  },
  {
    id: 'landmarks',
    category: 'maps',
    difficulty: 'easy',
    nameEn: 'World Landmarks',
    nameNl: 'Wereldwonderen',
    subtitleEn: 'Pinpoint 5 iconic UNESCO sites, monuments & natural wonders',
    subtitleNl: 'Prik 5 beroemde wereldwonderen, monumenten en UNESCO-erfgoed',
    formatEn: '5 wonders · ~2 min',
    formatNl: '5 wonderen · ~2 min',
    supportsHardMode: true,
    rulesEn:
      'Zoom and drop pins on a label-free world map to pinpoint 5 famous monuments, ancient sites, and natural wonders across the globe. Within 45 km awards 200 points (1,000 max); optional country hints cost 30 points.',
    rulesNl:
      'Zoom in en plaats pinnen op een blinde wereldkaart bij 5 beroemde monumenten, erfgoedlocaties en natuurwonderen. Binnen 45 km levert 200 punten op (max. 1.000); een optionele landhint kost 30 punten.',
    maxScore: 1000,
  },
];

export function getGameName(meta: GameMeta, lang: Lang): string {
  return lang === 'nl' ? meta.nameNl : meta.nameEn;
}

export function getGameFormat(meta: GameMeta, lang: Lang): string {
  return lang === 'nl' ? meta.formatNl : meta.formatEn;
}

const CONTINENT_NL_MAP: Record<string, string> = {
  Europe: 'Europa',
  Asia: 'Azië',
  Africa: 'Afrika',
  'North America': 'Noord-Amerika',
  'South America': 'Zuid-Amerika',
  Oceania: 'Oceanië',
  Antarctica: 'Antarctica',
};

export function formatContinent(continent: string, lang: Lang): string {
  if (lang === 'nl') {
    return CONTINENT_NL_MAP[continent] ?? continent;
  }
  return continent;
}

export const UI_TEXT = {
  en: {
    brand: 'dailyglobe.nl',
    navHub: 'Daily Hub',
    navPractice: 'Practice',
    navArchive: 'Archive',
    navFriends: 'Friends',
    dailyGauntlet: 'Daily Gauntlet',
    miniDaily: 'Mini Daily 5',
    dailyChallenges: 'Daily Challenges',
    nextResetIn: 'Next dailies in',
    streakDays: 'day streak',
    completedToday: 'completed today',
    offlineReady: 'Offline cache: Today + 7 days ready',
    featuredDaily: 'Featured Dutch Rail Daily',
    globalSuite: 'Global Geography Suite',
    notPlayed: 'Not played',
    inProgress: 'In progress',
    completed: 'Completed',
    playDaily: 'Play Daily',
    play: 'Play',
    replayView: 'View Result',
    continuePlay: 'Continue',
    backToHub: 'Back to Hub',
    rules: 'Rules',
    stats: 'Stats',
    colorblind: 'Colorblind Palette',
    soundFx: 'Sound FX',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    guestProfile: 'Player Name',
    submitGuess: 'Submit Guess',
    lockEstimate: 'Lock Travel Time',
    minutes: 'min',
    directTrain: 'Direct train (no transfer)',
    transferRequired: 'Transfer required — Overstap Bonus!',
    transferPrompt: 'Name a primary transfer station (+250 pts)',
    skipTransfer: 'Skip Bonus',
    submitTransfer: 'Claim Bonus',
    nextRound: 'Next Round',
    finishGame: 'View Results',
    shareResult: 'Copy Emoji Result',
    copied: 'Copied to clipboard',
    playAgain: 'Play New Seed',
    nextGauntlet: 'Next Gauntlet Game',
    nextMiniDaily: 'Next in Mini Daily 5',
    gauntletComplete: 'Daily Gauntlet Complete',
    gauntletSubtitle: 'All unplayed dailies chained back-to-back with one combined summary card.',
    miniDailyComplete: 'Mini Daily 5 Complete',
    miniDailySubtitle: 'Today’s rotating 5-game daily sprint — identical for every player worldwide.',
    archiveTitle: 'Daily Archive',
    archiveSubtitle: 'Replay any past daily puzzle or Mini Daily 5 from the calendar.',
    practiceTitle: 'Unlimited Practice',
    practiceSubtitle: 'Train any game endlessly with fresh seeds, category filters, and regional scopes.',
    friendsTitle: 'Play with Friends',
    friendsSubtitle: 'Challenge friends across all 20 games or build custom shareable playlists. Same seeded puzzles, zero accounts or servers.',
    createAsync: 'Async Challenge',
    createLive: 'Live Friend Lobby',
    privateLeagues: 'Private Daily Leagues',
    joinCodeLabel: 'Enter 6-character room or league code',
    joinButton: 'Join',
    createMatch: 'Create Private Match',
    copyInviteLink: 'Copy Invite Link',
    startMatch: 'Start Live Match',
    waitingRoom: 'Waiting Room',
    roundOf: 'Round',
    guessPlaceholderCountry: 'Type a country (e.g. Netherlands, UK, Brazil)...',
    guessPlaceholderStation: "Type a Dutch station (e.g. Utrecht CS, Den Bosch, 's-Gravenhage)...",
  },
  nl: {
    brand: 'dailyglobe.nl',
    navHub: 'Dagelijks',
    navPractice: 'Oefenen',
    navArchive: 'Archief',
    navFriends: 'Vrienden',
    dailyGauntlet: 'Dagmarathon',
    miniDaily: 'Mini Daily 5',
    dailyChallenges: 'Dagelijkse Uitdagingen',
    nextResetIn: 'Nieuwe puzzels over',
    streakDays: 'dagen reeks',
    completedToday: 'vandaag voltooid',
    offlineReady: 'Offline cache: Vandaag + 7 dagen gereed',
    featuredDaily: 'Uitgelicht: Nederlands Spoor',
    globalSuite: 'Wereldwijde Aardrijkskunde',
    notPlayed: 'Niet gespeeld',
    inProgress: 'Bezig',
    completed: 'Voltooid',
    playDaily: 'Speel Dagelijks',
    play: 'Speel',
    replayView: 'Bekijk Uitslag',
    continuePlay: 'Verder spelen',
    backToHub: 'Terug naar Overzicht',
    rules: 'Spelregels',
    stats: 'Statistieken',
    colorblind: 'Kleurenblind-palet',
    soundFx: 'Geluid',
    darkMode: 'Donkere modus',
    lightMode: 'Lichte modus',
    guestProfile: 'Spelersnaam',
    submitGuess: 'Bevestig Gok',
    lockEstimate: 'Bevestig Reistijd',
    minutes: 'min',
    directTrain: 'Rechtstreekse trein (geen overstap)',
    transferRequired: 'Overstap vereist — Overstapbonus!',
    transferPrompt: 'Noem een belangrijk overstapstation (+250 pt)',
    skipTransfer: 'Overslaan',
    submitTransfer: 'Claim Bonus',
    nextRound: 'Volgende Ronde',
    finishGame: 'Bekijk Uitslag',
    shareResult: 'Kopieer Emoji-uitslag',
    copied: 'Gekopieerd naar klembord',
    playAgain: 'Nieuwe Oefenronde',
    nextGauntlet: 'Volgende Dagmarathon-spel',
    nextMiniDaily: 'Volgende in Mini Daily 5',
    gauntletComplete: 'Dagmarathon Voltooid',
    gauntletSubtitle: 'Alle openstaande dagelijkse spellen achter elkaar met één gecombineerde uitslagkaart.',
    miniDailyComplete: 'Mini Daily 5 Voltooid',
    miniDailySubtitle: 'De wisselende 5-spellen sprint van vandaag — gelijk voor elke speler wereldwijd.',
    archiveTitle: 'Dagelijks Archief',
    archiveSubtitle: 'Speel elke eerdere dagelijkse puzzel of Mini Daily 5 opnieuw via de kalender.',
    practiceTitle: 'Onbeperkt Oefenen',
    practiceSubtitle: 'Oefen elk spel eindeloos met nieuwe puzzels, categorie- en regiofilters.',
    friendsTitle: 'Speel met Vrienden',
    friendsSubtitle: 'Daag vrienden uit in alle 20 spellen of stel een eigen afspeellijst samen via een deelbare link. Exact dezelfde puzzels, zonder account of server.',
    createAsync: 'Asynchrone Uitdaging',
    createLive: 'Live Vriendenlobby',
    privateLeagues: 'Privé Dagcompetities',
    joinCodeLabel: 'Voer 6-tekencode van kamer of competitie in',
    joinButton: 'Deelnemen',
    createMatch: 'Maak Privéwedstrijd',
    copyInviteLink: 'Kopieer Uitnodigingslink',
    startMatch: 'Start Live Wedstrijd',
    waitingRoom: 'Wachtkamer',
    roundOf: 'Ronde',
    guessPlaceholderCountry: 'Typ een land (bijv. Nederland, VK, Brazilië)...',
    guessPlaceholderStation: "Typ een NS-station (bijv. Utrecht CS, Den Bosch, 's-Gravenhage)...",
  },
} as const;
