export type Lang = 'en' | 'nl';

export type GameId =
  | 'spoordle'
  | 'silhouette'
  | 'heatmap'
  | 'borderroute'
  | 'flagreveal'
  | 'pinpointer'
  | 'geogrid'
  | 'capitaldeduction';

export interface GameMeta {
  id: GameId;
  nameEn: string;
  nameNl: string;
  subtitleEn: string;
  subtitleNl: string;
  rulesEn: string;
  rulesNl: string;
  maxScore: number;
  featured?: boolean;
}

export const GAMES_CATALOG: readonly GameMeta[] = [
  {
    id: 'spoordle',
    nameEn: 'Spoor-dle',
    nameNl: 'Spoor-dle',
    subtitleEn: 'Dutch NS rail travel times & transfer stations',
    subtitleNl: 'Nederlandse NS-reistijden & overstapstations',
    rulesEn:
      'Estimate the fastest standard NS train travel time across 5 Dutch station pairs from 2,500 real routes. Guessing within ±5 minutes awards 1,000 points (short trips softened with a 45m base). Name a transfer station for +250 bonus points, or use an optional train-type hint (-100 pts).',
    rulesNl:
      'Schat de snelste reguliere NS-treinreistijd voor 5 Nederlandse trajecten uit 2.500 echte ritten. Binnen ±5 minuten levert 1.000 punten op (korte ritten met min. 45m basis). Raad het overstapstation voor +250 bonuspunten of gebruik optioneel een hint (-100 pt).',
    maxScore: 6000,
    featured: true,
  },
  {
    id: 'silhouette',
    nameEn: 'Silhouette Guesser',
    nameNl: ' omtrek-Raadspel',
    subtitleEn: 'Identify the mystery country from its outline',
    subtitleNl: 'Herken het mysterieland aan de landomtrek',
    rulesEn:
      'Identify the mystery country from its isolated Natural Earth outline in up to 6 guesses. Each wrong guess reveals the distance in km, compass direction, and proximity percentage.',
    rulesNl:
      'Raad het mysterieland aan de hand van de geïsoleerde omtrek in maximaal 6 pogingen. Elke foute gok toont de afstand in km, kompasrichting en nabijheidspercentage.',
    maxScore: 1000,
  },
  {
    id: 'heatmap',
    nameEn: 'Heat Map',
    nameNl: 'Warmtekaart',
    subtitleEn: 'Shade countries warmer or colder to find the target',
    subtitleNl: 'Kleur landen warmer of kouder om het doelland te vinden',
    rulesEn:
      'Guess any country on the world map by typing or clicking. Each guessed country fills warmer as you get closer to the hidden target country. Find it in as few guesses as possible.',
    rulesNl:
      'Raad een land op de wereldkaart door te typen of klikken. Elk geraden land kleurt warmer naarmate je dichter bij het verborgen doelland komt. Vind het in zo min mogelijk beurten.',
    maxScore: 1000,
  },
  {
    id: 'borderroute',
    nameEn: 'Border Route',
    nameNl: 'Grensroute',
    subtitleEn: 'Connect Country A to Country B via bordering nations',
    subtitleNl: 'Verbind Land A met Land B via aangrenzende landen',
    rulesEn:
      'Build a continuous chain of bordering countries (including Eurotunnel and Øresund links) connecting the start country to the destination in as close to the optimal shortest path as possible.',
    rulesNl:
      'Bouw een aaneengesloten keten van buurlanden (inclusief Kanaaltunnel en Sontbrug) van het startland naar het eindland in zo dicht mogelijk bij de kortste route.',
    maxScore: 1000,
  },
  {
    id: 'flagreveal',
    nameEn: 'Flag Reveal',
    nameNl: 'Vlag Onthullen',
    subtitleEn: 'Uncover 6 hidden flag tiles with distance clues',
    subtitleNl: 'Onthul 6 vlagtegels met afstands- en richtingsaanwijzingen',
    rulesEn:
      'A country flag is hidden behind 6 tiles. One tile starts open; each wrong guess flips another tile and gives distance and compass direction to the mystery country.',
    rulesNl:
      'Een landenvlag ligt verborgen achter 6 tegels. Eén tegel is open; elke foute gok opent een nieuwe tegel en geeft afstand en richting tot het mysterieland.',
    maxScore: 1000,
  },
  {
    id: 'pinpointer',
    nameEn: 'Map Pinpointer',
    nameNl: 'Kaartprikker',
    subtitleEn: 'Drop pins on 5 world cities on a label-free map',
    subtitleNl: 'Plaats pinnen bij 5 wereldsteden op een blinde kaart',
    rulesEn:
      'Click on the label-free world map to place your pin as close as possible to 5 cities. Each round awards up to 1,000 points and draws the geodesic arc to the true location.',
    rulesNl:
      'Klik op de blinde wereldkaart om je pin zo dicht mogelijk bij 5 steden te plaatsen. Elke ronde levert tot 1.000 punten op en toont de grootcirkelboog naar de echte locatie.',
    maxScore: 5000,
  },
  {
    id: 'geogrid',
    nameEn: 'GeoGrid 3×3',
    nameNl: 'GeoGrid 3×3',
    subtitleEn: 'Match row and column geography constraints',
    subtitleNl: 'Combineer rij- en kolomcriteria in een 3×3 raster',
    rulesEn:
      'Fill all 9 cells with unique countries that satisfy BOTH the row and column criteria. Every cell is guaranteed to have valid answers. You have 12 attempts.',
    rulesNl:
      'Vul alle 9 vakjes met unieke landen die aan ZOWEL het rij- als het kolomcriterium voldoen. Elk vak heeft gegarandeerd geldige antwoorden. Je hebt 12 pogingen.',
    maxScore: 900,
  },
  {
    id: 'capitaldeduction',
    nameEn: 'Capital & Stats',
    nameNl: 'Hoofdstad & Feiten',
    subtitleEn: 'Deduce a nation from currency, language & population',
    subtitleNl: 'Leid een land af via valuta, taal, bevolking en afstand',
    rulesEn:
      'Use attribute clues after every guess — continent, capital initial, currency, language, population (higher/lower), and compass distance — to pinpoint the mystery country within 7 tries.',
    rulesNl:
      'Gebruik kenmerken na elke gok — continent, beginletter hoofdstad, valuta, taal, inwoners (hoger/lager) en kompasafstand — om het land binnen 7 pogingen te vinden.',
    maxScore: 1000,
  },
];

// Clean up any accidental leading space
export function getGameName(meta: GameMeta, lang: Lang): string {
  if (meta.id === 'silhouette' && lang === 'nl') return 'Omtrek-Raadspel';
  return lang === 'nl' ? meta.nameNl : meta.nameEn;
}

export const UI_TEXT = {
  en: {
    brand: 'Atlas & Spoor',
    navHub: 'Daily Hub',
    navPractice: 'Practice',
    navArchive: 'Archive',
    navFriends: 'Friends',
    dailyGauntlet: 'Daily Gauntlet',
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
    replayView: 'View Result',
    continuePlay: 'Continue',
    backToHub: 'Back to Hub',
    rules: 'Rules',
    stats: 'Stats',
    colorblind: 'Colorblind Palette',
    soundFx: 'Sound FX',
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
    gauntletComplete: 'Daily Gauntlet Complete',
    gauntletSubtitle: 'All unplayed dailies chained back-to-back with one combined summary card.',
    archiveTitle: 'Daily Archive',
    archiveSubtitle: 'Replay any past daily puzzle from the deterministic archive calendar.',
    practiceTitle: 'Unlimited Practice',
    practiceSubtitle: 'Train any game endlessly with fresh seeds and regional filters.',
    friendsTitle: 'Play with Friends',
    friendsSubtitle: 'Private invite-only matches via 6-character codes or shareable links. Zero public matchmaking.',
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
    brand: 'Atlas & Spoor',
    navHub: 'Dagelijks',
    navPractice: 'Oefenen',
    navArchive: 'Archief',
    navFriends: 'Vrienden',
    dailyGauntlet: 'Dagelijkse Marathon',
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
    replayView: 'Bekijk Uitslag',
    continuePlay: 'Verder spelen',
    backToHub: 'Terug naar Overzicht',
    rules: 'Spelregels',
    stats: 'Statistieken',
    colorblind: 'Kleurenblind-palet',
    soundFx: 'Geluid',
    guestProfile: 'Spelersnaam',
    submitGuess: 'Bevestig Gok',
    lockEstimate: 'Bevestig Reistijd',
    minutes: 'min',
    directTrain: 'Rechtstreekse trein (geen overstap)',
    transferRequired: 'Overstap vereist — Overstapbonus!',
    transferPrompt: 'Noem een belangrijk overstapstation (+250 pnt)',
    skipTransfer: 'Overslaan',
    submitTransfer: 'Claim Bonus',
    nextRound: 'Volgende Ronde',
    finishGame: 'Bekijk Uitslag',
    shareResult: 'Kopieer Emoji-uitslag',
    copied: 'Gekopieerd naar klembord',
    playAgain: 'Nieuwe Oefenronde',
    nextGauntlet: 'Volgende Marathon-spel',
    gauntletComplete: 'Dagelijkse Marathon Voltooid',
    gauntletSubtitle: 'Alle openstaande dagelijkse spellen achter elkaar met één gecombineerde uitslagkaart.',
    archiveTitle: 'Dagelijks Archief',
    archiveSubtitle: 'Speel elke eerdere dagelijkse puzzel opnieuw via de archiefkalender.',
    practiceTitle: 'Onbeperkt Oefenen',
    practiceSubtitle: 'Oefen elk spel eindeloos met nieuwe zaden en regiofilters.',
    friendsTitle: 'Speel met Vrienden',
    friendsSubtitle: 'Alleen op uitnodiging via 6-tekencode of deellink. Geen openbare matchmaking.',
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
