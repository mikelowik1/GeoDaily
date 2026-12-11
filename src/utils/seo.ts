import { GAMES_CATALOG, GameId, Lang, getGameName } from '../data/i18n';
import { getGamePath, getPassportPath, getSectionPath } from './router';

export type SeoSection = 'hub' | 'practice' | 'archive' | 'friends' | 'passport';

export interface PageSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  htmlLang: Lang;
  ogLocale: string;
}

const DEFAULT_ORIGIN = 'https://dailyglobe.nl';

export function buildPageSeoMeta(params: {
  section: SeoSection;
  gameId?: GameId | null;
  lang: Lang;
  origin?: string;
}): PageSeoMeta {
  const { section, gameId, lang } = params;
  const origin = (params.origin || DEFAULT_ORIGIN).replace(/\/+$/, '');
  const ogLocale = lang === 'nl' ? 'nl_NL' : 'en_US';
  const totalGames = GAMES_CATALOG.length;

  if (gameId) {
    const meta = GAMES_CATALOG.find((g) => g.id === gameId);
    if (meta) {
      const gameName = getGameName(meta, lang);
      const subtitle = lang === 'nl' ? meta.subtitleNl : meta.subtitleEn;
      const title =
        gameId === 'spoordle'
          ? lang === 'nl'
            ? 'Spoor-dle — NS-reistijd raden | dailyglobe.nl'
            : 'Spoor-dle — Dutch NS Rail Daily | dailyglobe.nl'
          : `${gameName} | dailyglobe.nl`;

      const description =
        gameId === 'spoordle'
          ? lang === 'nl'
            ? 'Schat de NS-reistijd voor 5 dagelijkse Nederlandse treintrajecten, scoor overstapbonus, speel Survival of daag vrienden uit op dailyglobe.nl.'
            : 'Estimate real NS train travel times across 5 daily Dutch rail routes, earn transfer bonuses, play Survival, or challenge friends on dailyglobe.nl.'
          : lang === 'nl'
            ? `Speel ${gameName} gratis op dailyglobe.nl: ${subtitle}. Met dagpuzzel, archief en offline PWA.`
            : `Play ${gameName} free on dailyglobe.nl: ${subtitle}. Daily puzzle, archive & offline PWA.`;

      return {
        title,
        description,
        canonicalUrl: `${origin}${getGamePath(gameId)}`,
        htmlLang: lang,
        ogLocale,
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
          ? `Oefen onbeperkt met alle ${totalGames} aardrijkskunde- en NS-treinspellen op dailyglobe.nl. Filter op categorie en regio: Wereld, Europa of Nederland.`
          : `Practice unlimited rounds across all ${totalGames} geography and Dutch rail games on dailyglobe.nl. Filter by category and region: World, Europe, or Netherlands.`,
      canonicalUrl: `${origin}${getSectionPath('practice')}`,
      htmlLang: lang,
      ogLocale,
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
          ? 'Speel eerdere dagelijkse puzzels en Kleine Daily 5-sets terug in de archiefkalender van dailyglobe.nl, inclusief alle Spoor-dle-dagen.'
          : 'Replay missed daily geography puzzles and past Mini Daily 5 sets in the dailyglobe.nl Archive Calendar, including every past Spoor-dle day.',
      canonicalUrl: `${origin}${getSectionPath('archive')}`,
      htmlLang: lang,
      ogLocale,
    };
  }

  if (section === 'passport') {
    return {
      title:
        lang === 'nl'
          ? 'Wereldpaspoort — Alle 197 Landen Verzamelen | dailyglobe.nl'
          : 'Atlas Passport — 197-Country Mastery Map | dailyglobe.nl',
      description:
        lang === 'nl'
          ? 'Volg je wereldwijde voortgang op het interactieve Wereldpaspoort van dailyglobe.nl: verzamel alle 197 landen door dagpuzzels en de vlaggenquiz te spelen.'
          : 'Track your global geography progress on the interactive dailyglobe.nl Atlas Passport: collect all 197 sovereign nations across daily puzzles and timed quizzes.',
      canonicalUrl: `${origin}${getPassportPath()}`,
      htmlLang: lang,
      ogLocale,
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
    };
  }

  return {
    title:
      lang === 'nl'
        ? `dailyglobe.nl — ${totalGames} Aardrijkskundespellen & Spoor-dle`
        : `dailyglobe.nl — ${totalGames} Daily Geography Games & Spoor-dle`,
    description:
      lang === 'nl'
        ? `Speel ${totalGames} gratis dagelijkse aardrijkskunde- en NS-treinpuzzels op dailyglobe.nl, met Spoor-dle, NL Wateren, Kleine Daily 5, archief en offline PWA.`
        : `Play ${totalGames} free daily geography & Dutch NS rail puzzles on dailyglobe.nl, including Spoor-dle, Dutch Waters, Mini Daily 5, Archive, and offline PWA.`,
    canonicalUrl: `${origin}/`,
    htmlLang: lang,
    ogLocale,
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
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', meta.canonicalUrl);
}
