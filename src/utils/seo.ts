import { GAMES_CATALOG, GameId, Lang, getGameName } from '../data/i18n';
import { getGamePath, getPassportPath, getSectionPath, getTypingQuizPath } from './router';

export type SeoSection = 'hub' | 'practice' | 'archive' | 'friends' | 'passport';
export type SeoTypingQuizMode = 'countries' | 'capitals' | 'flags';

export interface PageSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  htmlLang: Lang;
  ogLocale: string;
  ogLocaleAlternate: string;
  imageAlt: string;
}

const DEFAULT_ORIGIN = 'https://dailyglobe.nl';

export function buildPageSeoMeta(params: {
  section: SeoSection;
  gameId?: GameId | null;
  typingQuizMode?: SeoTypingQuizMode | null;
  lang: Lang;
  origin?: string;
}): PageSeoMeta {
  const { section, gameId, typingQuizMode, lang } = params;
  const origin = (params.origin || DEFAULT_ORIGIN).replace(/\/+$/, '');
  const ogLocale = lang === 'nl' ? 'nl_NL' : 'en_US';
  const ogLocaleAlternate = lang === 'nl' ? 'en_US' : 'nl_NL';
  const imageAlt =
    lang === 'nl'
      ? 'dailyglobe.nl — 20 dagelijkse aardrijkskundespellen en Spoor-dle NS-treinpuzzel'
      : 'dailyglobe.nl — 20 daily geography games and Spoor-dle Dutch NS rail challenge';
  const totalGames = GAMES_CATALOG.length;

  if (typingQuizMode) {
    const title =
      lang === 'nl'
        ? typingQuizMode === 'countries'
          ? 'Alle 197 Landen Typen — Oefenquiz | dailyglobe.nl'
          : typingQuizMode === 'capitals'
            ? 'Alle 197 Hoofdsteden Typen — Oefenquiz | dailyglobe.nl'
            : '197 Vlaggen Quiz — Oefenmodus | dailyglobe.nl'
        : typingQuizMode === 'countries'
          ? 'Type All 197 Countries — Timed Quiz | dailyglobe.nl'
          : typingQuizMode === 'capitals'
            ? 'Type All 197 Capitals — Timed Quiz | dailyglobe.nl'
            : 'All 197 World Flags Quiz — Practice | dailyglobe.nl';

    const description =
      lang === 'nl'
        ? typingQuizMode === 'countries'
          ? 'Typ alle 197 landen van de wereld tegen de klok op dailyglobe.nl. Filter op continent, sla je beste tijd op en vul je Wereldpaspoort.'
          : typingQuizMode === 'capitals'
            ? 'Typ alle 197 wereldhoofdsteden tegen de klok op dailyglobe.nl. Oefen per continent en houd je snelste score lokaal bij.'
            : 'Herken alle 197 landenvlaggen tegen de klok in de gratis 197 Vlaggen Quiz op dailyglobe.nl. Filter per continent en daag vrienden uit.'
        : typingQuizMode === 'countries'
          ? 'Type all 197 sovereign countries against the clock on dailyglobe.nl. Filter by continent, save your best time, and fill your World Passport.'
          : typingQuizMode === 'capitals'
            ? 'Type all 197 world capitals against the clock on dailyglobe.nl. Practice by continent and track your personal best locally.'
            : 'Identify all 197 national flags against the clock in the free 197 Flags Quiz on dailyglobe.nl. Filter by continent and challenge friends.';

    return {
      title,
      description,
      canonicalUrl: `${origin}${getTypingQuizPath(typingQuizMode)}`,
      htmlLang: lang,
      ogLocale,
      ogLocaleAlternate,
      imageAlt,
    };
  }

  if (gameId) {
    const meta = GAMES_CATALOG.find((g) => g.id === gameId);
    if (meta) {
      const gameName = getGameName(meta, lang);
      const subtitle = lang === 'nl' ? meta.subtitleNl : meta.subtitleEn;

      const flagshipMeta: Partial<Record<GameId, { titleNl: string; descNl: string; titleEn: string; descEn: string }>> = {
        spoordle: {
          titleNl: 'Spoor-dle — NS Trein Spel & Reistijd Raden | dailyglobe.nl',
          descNl:
            'Speel Spoor-dle, het dagelijkse NS trein spel op dailyglobe.nl: schat 5 echte NS-reistijden, pak +250 overstapbonus en deel je scorekaart in WhatsApp.',
          titleEn: 'Spoor-dle — Dutch NS Train Game & Rail Daily | dailyglobe.nl',
          descEn:
            'Estimate real NS train travel times across 5 daily Dutch rail routes, earn transfer bonuses, play Survival, or share your score card on dailyglobe.nl.',
        },
        nlprovinces: {
          titleNl: 'NL Provincies & Steden — Steden Quiz | dailyglobe.nl',
          descNl:
            'Test je topografie met de Nederlandse steden quiz op dailyglobe.nl: herken 48 steden uit alle 12 provincies en prik ze op een blinde kaart van Nederland.',
          titleEn: 'Dutch Provinces & Cities — Map Quiz | dailyglobe.nl',
          descEn:
            'Play the Netherlands provinces and cities quiz on dailyglobe.nl: match 48 Dutch cities to all 12 provinces and drop pins on a label-free map.',
        },
        nlwater: {
          titleNl: 'NL Wateren & Landschap — Rivieren Quiz | dailyglobe.nl',
          descNl:
            'Oefen Nederlandse rivieren, meren, Waddeneilanden en landschappen op een blinde kaart van Nederland in de dagelijkse NL Wateren quiz op dailyglobe.nl.',
          titleEn: 'Dutch Waters & Landscapes — Rivers Quiz | dailyglobe.nl',
          descEn:
            'Pinpoint 32 Dutch rivers, lakes, Wadden islands, and polders on a label-free map of the Netherlands in the daily Dutch Waters quiz on dailyglobe.nl.',
        },
        stationpinpointer: {
          titleNl: 'NS Station Prikker — Treinstations Quiz | dailyglobe.nl',
          descNl:
            'Prik elke dag 5 Nederlandse NS-stations op een blinde kaart van Nederland. Test je spoorwegkennis gratis in NS Station Prikker op dailyglobe.nl.',
          titleEn: 'NS Station Pinpointer — Dutch Rail Map | dailyglobe.nl',
          descEn:
            'Drop pins on 5 real Dutch NS railway stations every day on a label-free map of the Netherlands. Free daily rail geography puzzle on dailyglobe.nl.',
        },
        landmarks: {
          titleNl: 'Wereldwonderen — UNESCO Kaartquiz | dailyglobe.nl',
          descNl:
            'Prik elke dag 5 beroemde UNESCO-wereldwonderen op een blinde wereldkaart — van Machu Picchu tot Petra — en deel je emoji-scorekaart op dailyglobe.nl.',
          titleEn: 'World Landmarks & Wonders — Map Quiz | dailyglobe.nl',
          descEn:
            'Locate 5 iconic UNESCO World Landmarks and natural wonders each day on a label-free world map and share your emoji score card on dailyglobe.nl.',
        },
      };

      const custom = flagshipMeta[gameId];
      const title = custom
        ? lang === 'nl'
          ? custom.titleNl
          : custom.titleEn
        : `${gameName} | dailyglobe.nl`;

      const description = custom
        ? lang === 'nl'
          ? custom.descNl
          : custom.descEn
        : lang === 'nl'
          ? `Speel ${gameName} gratis op dailyglobe.nl: ${subtitle}. Dagpuzzel, speluitleg en WhatsApp-scorekaart.`
          : `Play ${gameName} free on dailyglobe.nl: ${subtitle}. Daily puzzle, rules & WhatsApp score card.`;

      return {
        title,
        description,
        canonicalUrl: `${origin}${getGamePath(gameId)}`,
        htmlLang: lang,
        ogLocale,
        ogLocaleAlternate,
        imageAlt,
      };
    }
  }

  if (section === 'practice') {
    return {
      title:
        lang === 'nl'
          ? `Oefenstudio — ${totalGames} Aardrijkskundespellen | dailyglobe.nl`
          : `Practice Studio — ${totalGames} Geography Games | dailyglobe.nl`,
      description:
        lang === 'nl'
          ? `Oefen onbeperkt met alle ${totalGames} aardrijkskunde- en NS-treinspellen op dailyglobe.nl. Filter op categorie, niveau en regio: Wereld, Europa of Nederland.`
          : `Practice unlimited rounds across all ${totalGames} geography and Dutch rail games on dailyglobe.nl. Filter by category, level, and region: World, Europe, or Netherlands.`,
      canonicalUrl: `${origin}${getSectionPath('practice')}`,
      htmlLang: lang,
      ogLocale,
      ogLocaleAlternate,
      imageAlt,
    };
  }

  if (section === 'archive') {
    return {
      title:
        lang === 'nl'
          ? 'Archiefkalender — Gemiste Dagpuzzels | dailyglobe.nl'
          : 'Archive Calendar — Past Daily Puzzles | dailyglobe.nl',
      description:
        lang === 'nl'
          ? 'Speel eerdere dagelijkse puzzels en Mini Daily 5-sets terug in de archiefkalender van dailyglobe.nl, inclusief alle Spoor-dle-dagen.'
          : 'Replay missed daily geography puzzles and past Mini Daily 5 sets in the dailyglobe.nl Archive Calendar, including every past Spoor-dle day.',
      canonicalUrl: `${origin}${getSectionPath('archive')}`,
      htmlLang: lang,
      ogLocale,
      ogLocaleAlternate,
      imageAlt,
    };
  }

  if (section === 'passport') {
    return {
      title:
        lang === 'nl'
          ? 'Wereldpaspoort — Alle 197 Landen Verzamelen | dailyglobe.nl'
          : 'World Passport — Collect All 197 Countries | dailyglobe.nl',
      description:
        lang === 'nl'
          ? 'Volg je wereldwijde voortgang op het interactieve Wereldpaspoort van dailyglobe.nl: verzamel alle 197 landen door dagpuzzels en de vlaggenquiz te spelen.'
          : 'Track your global geography progress on the interactive dailyglobe.nl World Passport: collect all 197 sovereign nations across daily puzzles and timed quizzes.',
      canonicalUrl: `${origin}${getPassportPath()}`,
      htmlLang: lang,
      ogLocale,
      ogLocaleAlternate,
      imageAlt,
    };
  }

  if (section === 'friends') {
    return {
      title:
        lang === 'nl'
          ? `Speel met Vrienden — ${totalGames} Spellen & Uitdagingen | dailyglobe.nl`
          : `Play with Friends — ${totalGames} Games & Challenges | dailyglobe.nl`,
      description:
        lang === 'nl'
          ? `Daag vrienden direct uit via een statische uitdagingslink of aangepaste afspeellijst op dailyglobe.nl over alle ${totalGames} aardrijkskunde- en NS-treinspellen.`
          : `Challenge friends with instant shareable challenge links or custom multi-game playlists on dailyglobe.nl across all ${totalGames} geography and Dutch rail games.`,
      canonicalUrl: `${origin}${getSectionPath('friends')}`,
      htmlLang: lang,
      ogLocale,
      ogLocaleAlternate,
      imageAlt,
    };
  }

  return {
    title:
      lang === 'nl'
        ? `dailyglobe.nl — ${totalGames} Aardrijkskundespellen & Spoor-dle`
        : `dailyglobe.nl — ${totalGames} Daily Geography Games & Spoor-dle`,
    description:
      lang === 'nl'
        ? `Speel ${totalGames} gratis dagelijkse aardrijkskunde- en NS-treinpuzzels op dailyglobe.nl, met Spoor-dle, NL Wateren, Mini Daily 5, archief en offline PWA.`
        : `Play ${totalGames} free daily geography & Dutch NS rail puzzles on dailyglobe.nl, including Spoor-dle, Dutch Waters, Mini Daily 5, Archive, and offline PWA.`,
    canonicalUrl: `${origin}/`,
    htmlLang: lang,
    ogLocale,
    ogLocaleAlternate,
    imageAlt,
  };
}

function upsertMeta(selector: string, attrName: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyPageSeoMeta(meta: PageSeoMeta): void {
  if (typeof document === 'undefined') return;

  document.documentElement.lang = meta.htmlLang;
  document.title = meta.title;

  upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', meta.canonicalUrl);
  upsertMeta('meta[property="og:locale"]', 'property', 'og:locale', meta.ogLocale);
  upsertMeta('meta[property="og:locale:alternate"]', 'property', 'og:locale:alternate', meta.ogLocaleAlternate);
  upsertMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', meta.imageAlt);
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
  upsertMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', meta.imageAlt);

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', meta.canonicalUrl);
}
