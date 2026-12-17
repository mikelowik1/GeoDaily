import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildPageSeoMeta } from './seo';
import { getGamePath, getSectionPath, parseRouteFromLocation } from './router';
import {
  DailyProgressMap,
  buildDailyReminderIcs,
  computeStreakInfo,
  detectBrowserLang,
} from './storage';
import { GAMES_CATALOG } from '../data/i18n';
import { getGameLandingGuide } from '../data/gameGuides';
import { getPrerenderRoutes, prerenderRouteHtml } from './prerenderHtml';
import { buildWhatsAppShareUrl, getMiniDailyShareUrl } from './shareUtils';
import { buildGauntletShareCard } from '../engine/hubHelpers';
import { buildSpoordleShareText } from '../engine/spoordleLogic';

const ROOT = process.cwd();

test('buildPageSeoMeta generates properly sized titles, descriptions & clean paths for all sections & games', () => {
  const cases: Array<Parameters<typeof buildPageSeoMeta>[0]> = [
    { section: 'hub', lang: 'nl' },
    { section: 'hub', lang: 'en' },
    { section: 'practice', lang: 'nl' },
    { section: 'practice', lang: 'en' },
    { section: 'archive', lang: 'nl' },
    { section: 'archive', lang: 'en' },
    { section: 'friends', lang: 'nl' },
    { section: 'friends', lang: 'en' },
    { section: 'passport', lang: 'nl' },
    { section: 'passport', lang: 'en' },
    { section: 'hub', gameId: 'spoordle', lang: 'nl' },
    { section: 'hub', gameId: 'spoordle', lang: 'en' },
    { section: 'hub', gameId: 'nlwater', lang: 'nl' },
    { section: 'hub', gameId: 'nlprovinces', lang: 'nl' },
    { section: 'hub', gameId: 'landmarks', lang: 'nl' },
    { section: 'hub', gameId: 'landmarks', lang: 'en' },
    { section: 'hub', gameId: 'climatedetective', lang: 'nl' },
    { section: 'hub', gameId: 'antipode', lang: 'en' },
    { section: 'practice', typingQuizMode: 'flags', lang: 'nl' },
    { section: 'practice', typingQuizMode: 'flags', lang: 'en' },
    { section: 'practice', typingQuizMode: 'countries', lang: 'nl' },
    { section: 'practice', typingQuizMode: 'capitals', lang: 'en' },
  ];

  for (const input of cases) {
    const meta = buildPageSeoMeta(input);
    assert.ok(meta.title.includes('dailyglobe.nl'), `Title missing brand: ${meta.title}`);
    assert.ok(
      meta.title.length >= 25 && meta.title.length <= 68,
      `Title length out of range (${meta.title.length}): ${meta.title}`
    );
    assert.ok(
      meta.description.length >= 105 && meta.description.length <= 175,
      `Description length out of range (${meta.description.length}): ${meta.description}`
    );
    assert.ok(meta.canonicalUrl.startsWith('https://dailyglobe.nl/'));
    assert.equal(meta.htmlLang, input.lang);
  }

  assert.equal(
    buildPageSeoMeta({ section: 'hub', gameId: 'spoordle', lang: 'nl' }).canonicalUrl,
    'https://dailyglobe.nl/spoor-dle'
  );
  assert.equal(
    buildPageSeoMeta({ section: 'hub', gameId: 'nlwater', lang: 'nl' }).canonicalUrl,
    'https://dailyglobe.nl/nl-wateren'
  );
});

test('Clean path router parses clean landing routes, legacy query params, and static challenge links', () => {
  assert.equal(getGamePath('spoordle'), '/spoor-dle');
  assert.equal(getGamePath('nlwater'), '/nl-wateren');
  assert.equal(getGamePath('nlprovinces'), '/nl-provincies');
  assert.equal(getGamePath('landmarks'), '/wereldwonderen');
  assert.equal(getSectionPath('friends'), '/vrienden');

  assert.equal(parseRouteFromLocation('/spoor-dle', '').gameId, 'spoordle');
  assert.equal(parseRouteFromLocation('/nl-wateren', '').gameId, 'nlwater');
  assert.equal(parseRouteFromLocation('/nl-provincies', '').gameId, 'nlprovinces');
  assert.equal(parseRouteFromLocation('/wereldwonderen', '').gameId, 'landmarks');
  assert.equal(parseRouteFromLocation('/klimaatdetective', '').gameId, 'climatedetective');
  assert.equal(parseRouteFromLocation('/oefenen', '').section, 'practice');
  assert.equal(parseRouteFromLocation('/archief', '').section, 'archive');
  assert.equal(parseRouteFromLocation('/vrienden', '').section, 'friends');
  assert.equal(parseRouteFromLocation('/playlist', '').section, 'friends');
  assert.equal(parseRouteFromLocation('/playlist', '').openPlaylistBuilder, true);
  assert.equal(parseRouteFromLocation('/afspeellijst', '').openPlaylistBuilder, true);
  assert.equal(parseRouteFromLocation('/kleine-daily', '').miniDaily, true);
  assert.equal(parseRouteFromLocation('/paspoort', '').passport, true);
  assert.equal(parseRouteFromLocation('/passport', '').passport, true);
  assert.equal(parseRouteFromLocation('/vlaggen-quiz', '').typingQuizMode, 'flags');

  // Backwards-compatible query parameters
  assert.equal(parseRouteFromLocation('/', '?game=spoordle').gameId, 'spoordle');
  assert.equal(parseRouteFromLocation('/', '?section=archive&lang=en').section, 'archive');
  assert.equal(parseRouteFromLocation('/', '?section=archive&lang=en').langOverride, 'en');
  assert.equal(parseRouteFromLocation('/vrienden', '?challenge=abc123').staticChallengeToken, 'abc123');
  assert.equal(parseRouteFromLocation('/vrienden', '?playlist=plXYZ').customPlaylistToken, 'plXYZ');
});

test('Streak Freeze automatically protects 1 missed day per week after 5 consecutive active days', () => {
  const mkDay = (date: string) => ({
    spoordle: {
      gameId: 'spoordle' as const,
      date,
      status: 'completed' as const,
      score: 4500,
      maxScore: 6000,
      completedAt: Date.now(),
    },
  });

  // 5 consecutive days ending 2026-12-06, missed 2026-12-07, played today 2026-12-08
  const progress: DailyProgressMap = {
    '2026-12-02': mkDay('2026-12-02'),
    '2026-12-03': mkDay('2026-12-03'),
    '2026-12-04': mkDay('2026-12-04'),
    '2026-12-05': mkDay('2026-12-05'),
    '2026-12-06': mkDay('2026-12-06'),
    '2026-12-08': mkDay('2026-12-08'),
  };

  const info = computeStreakInfo(progress, '2026-12-08');
  assert.equal(info.current, 6);
  assert.equal(info.freezeUsedRecently, true);
  assert.equal(info.longest, 6);

  // Daily reminder ICS contains valid VCALENDAR and dailyglobe.nl link
  const ics = buildDailyReminderIcs('nl');
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('RRULE:FREQ=DAILY'));
  assert.ok(ics.includes('https://dailyglobe.nl/'));
});

test('index.html has valid Schema.org JSON-LD (20 games), OpenGraph, Twitter, canonical, and PWA meta tags', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');

  assert.ok(html.includes('<link rel="canonical" href="https://dailyglobe.nl/" />'));
  assert.ok(html.includes('hreflang="nl"'));
  assert.ok(html.includes('hreflang="en"'));
  assert.ok(html.includes('property="og:image" content="https://dailyglobe.nl/og-image.png"'));
  assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"'));
  assert.ok(html.includes('href="/llms.txt"'));

  const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch, 'Missing JSON-LD script block');
  const parsed = JSON.parse(jsonLdMatch[1]) as {
    '@graph': Array<{
      '@type': string;
      numberOfItems?: number;
      itemListElement?: Array<{ name: string }>;
    }>;
  };
  assert.ok(Array.isArray(parsed['@graph']), 'JSON-LD @graph must be an array');
  const types = new Set(parsed['@graph'].map((n) => n['@type']));
  assert.ok(types.has('WebSite'));
  assert.ok(types.has('WebApplication'));
  assert.ok(types.has('ItemList'));
  assert.ok(types.has('FAQPage'));
  const itemList = parsed['@graph'].find((n) => n['@type'] === 'ItemList');
  assert.equal(itemList?.numberOfItems, 20);

  // Verify index.html (<html lang="nl">) is 100% consistent Dutch without mixed English game names
  assert.ok(!html.includes('World Landmarks'), 'Unexpected mixed English "World Landmarks" in Dutch index.html');
  assert.ok(!html.includes('20 Daily Geography Games'), 'Unexpected English title in Dutch index.html');
  assert.deepEqual(
    itemList?.itemListElement?.map((i) => i.name),
    GAMES_CATALOG.map((g) => g.nameNl)
  );
});

test('detectBrowserLang routes Dutch visitors to NL and international visitors to EN', () => {
  assert.equal(detectBrowserLang({ languages: ['nl-NL', 'en-US'], language: 'nl-NL' }), 'nl');
  assert.equal(detectBrowserLang({ languages: ['nl-BE'], language: 'nl-BE' }), 'nl');
  assert.equal(detectBrowserLang({ languages: ['fy-NL'], language: 'fy-NL' }), 'nl');
  assert.equal(detectBrowserLang({ languages: ['en-US', 'nl-NL'], language: 'en-US' }), 'en');
  assert.equal(detectBrowserLang({ languages: ['de-DE', 'fr-FR'], language: 'de-DE' }), 'en');
  assert.equal(detectBrowserLang({ language: 'nl' }), 'nl');
  assert.equal(detectBrowserLang({ language: 'en-GB' }), 'en');
  assert.equal(detectBrowserLang(null), 'nl');
  assert.equal(detectBrowserLang({}), 'nl');
});

test('AI agent rules, robots.txt, llms.txt, llms-full.txt, _redirects, and sitemap.xml are complete and valid', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf-8');
  assert.ok(robots.includes('Sitemap: https://dailyglobe.nl/sitemap.xml'));
  assert.ok(robots.includes('User-agent: OAI-SearchBot'));
  assert.ok(robots.includes('User-agent: PerplexityBot'));
  assert.ok(robots.includes('User-agent: Claude-SearchBot'));

  const llms = fs.readFileSync(path.join(ROOT, 'public/llms.txt'), 'utf-8');
  assert.ok(llms.startsWith('# dailyglobe.nl'));
  assert.ok(llms.includes('/spoor-dle'));
  assert.ok(llms.includes('/nl-wateren'));

  const llmsFull = fs.readFileSync(path.join(ROOT, 'public/llms-full.txt'), 'utf-8');
  assert.ok(llmsFull.includes('2026-08-14T00:00:00'));
  assert.ok(llmsFull.includes('`nlwater`'));

  const wranglerConfig = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf-8');
  assert.ok(wranglerConfig.includes('"not_found_handling": "single-page-application"'));
  assert.equal(fs.existsSync(path.join(ROOT, 'public/_redirects')), false);

  const agentRulesRaw = fs.readFileSync(
    path.join(ROOT, 'public/.well-known/agent-rules.json'),
    'utf-8'
  );
  const agentRules = JSON.parse(agentRulesRaw) as {
    site: { name: string; pwa: boolean };
    agent_policy: { automated_gameplay: string; ai_search_indexing: string };
  };
  assert.equal(agentRules.site.name, 'dailyglobe.nl');
  assert.equal(agentRules.site.pwa, true);
  assert.equal(agentRules.agent_policy.ai_search_indexing, 'allow');
  assert.equal(agentRules.agent_policy.automated_gameplay, 'disallow');

  const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf-8');
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/spoor-dle</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/nl-wateren</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/nl-provincies</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/wereldwonderen</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/playlist</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/vlaggen-quiz</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/paspoort</loc>'));
  assert.ok(sitemap.includes('<loc>https://dailyglobe.nl/llms.txt</loc>'));
});

test('PWA manifest meets <=12 char short_name, icon resolutions, and SW denylist rules', () => {
  const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf-8');
  const shortNameMatch = viteConfig.match(/short_name:\s*'([^']+)'/);
  assert.ok(shortNameMatch, 'short_name must exist in vite.config.ts');
  assert.ok(
    shortNameMatch[1].length <= 12,
    `short_name "${shortNameMatch[1]}" exceeds 12 chars`
  );
  assert.ok(viteConfig.includes("purpose: 'any'"));
  assert.ok(viteConfig.includes("purpose: 'maskable'"));
  assert.ok(viteConfig.includes('navigateFallbackDenylist'));
  assert.ok(viteConfig.includes('404.html'));

  // Required PNG icons must exist on disk
  for (const icon of [
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/apple-touch-icon.png',
    'public/og-image.png',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, icon)), `Missing required asset: ${icon}`);
  }
});

test('WhatsApp emoji share cards include visual emojis and direct daily puzzle links for Spoor-dle, Mini Daily 5, and Daily Gauntlet', () => {
  const spoordleCard = buildSpoordleShareText({
    modeLabel: 'Dagelijkse Uitdaging',
    dayNum: 117,
    maxScore: 6000,
    lang: 'nl',
    scores: [
      {
        timeScore: 1000,
        bonusScore: 0,
        guess: 55,
        realTime: 55,
        vertrek: 'Haarlem',
        aankomst: 'Rotterdam Centraal',
        hadTransfer: false,
        transferCorrect: false,
        hintUsed: false,
      },
      {
        timeScore: 840,
        bonusScore: 250,
        guess: 100,
        realTime: 108,
        vertrek: 'Utrecht Centraal',
        aankomst: 'Groningen',
        hadTransfer: true,
        transferCorrect: true,
        hintUsed: false,
      },
    ],
  });
  assert.ok(spoordleCard.includes('Spoor-dle #117'));
  assert.ok(spoordleCard.endsWith('https://dailyglobe.nl/spoor-dle'));

  const waUrl = buildWhatsAppShareUrl(spoordleCard);
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(waUrl.replace('https://wa.me/?text=', '')).includes('https://dailyglobe.nl/spoor-dle'));

  const miniCard = buildGauntletShareCard(
    '2026-12-17',
    [
      { gameId: 'spoordle', name: 'Spoor-dle', score: 5400, maxScore: 6000 },
      { gameId: 'nlprovinces', name: 'NL Provincies & Steden', score: 900, maxScore: 1000 },
      { gameId: 'pinpointer', name: 'Kaartprikker', score: 750, maxScore: 1000 },
      { gameId: 'flagreveal', name: 'Vlag Onthullen', score: 600, maxScore: 1000 },
      { gameId: 'landmarks', name: 'Wereldwonderen', score: 950, maxScore: 1000 },
    ],
    'Mini Daily 5',
    { shareUrl: getMiniDailyShareUrl(), lang: 'nl' }
  );
  assert.ok(miniCard.includes('Mini Daily 5'));
  assert.ok(miniCard.endsWith('https://dailyglobe.nl/kleine-daily'));

  const gauntletCard = buildGauntletShareCard(
    '2026-12-17',
    GAMES_CATALOG.map((g) => ({ gameId: g.id, name: g.nameNl, score: 800, maxScore: 1000 })),
    'Dagmarathon',
    { shareUrl: 'https://dailyglobe.nl/', lang: 'nl', compactGrid: true }
  );
  assert.ok(gauntletCard.split('\n').length <= 8, 'Compact 20-game WhatsApp grid should stay concise');
  assert.ok(gauntletCard.endsWith('https://dailyglobe.nl/'));
});

test('Flagship game guides and pre-rendered HTML routes provide indexable rules, worked examples, and JSON-LD', () => {
  for (const game of GAMES_CATALOG) {
    const guide = getGameLandingGuide(game.id);
    assert.ok(guide.rulesStepsNl.length >= 2, `Missing Dutch rules for ${game.id}`);
    assert.ok(guide.exampleRows.length >= 2, `Missing worked example for ${game.id}`);
  }

  const routes = getPrerenderRoutes();
  assert.ok(routes.includes('/spoor-dle'));
  assert.ok(routes.includes('/nl-provincies'));
  assert.ok(routes.includes('/nl-wateren'));
  assert.ok(routes.includes('/kleine-daily'));

  const templateHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');

  const spoordleHtml = prerenderRouteHtml(templateHtml, '/spoor-dle', 'nl');
  assert.ok(spoordleHtml.includes('NS Trein Spel'), 'Spoor-dle pre-rendered HTML should target NS trein spel');
  assert.ok(spoordleHtml.includes('<link rel="canonical" href="https://dailyglobe.nl/spoor-dle" />'));
  assert.ok(spoordleHtml.includes('Haarlem → Rotterdam Centraal'));
  assert.ok(spoordleHtml.includes('"@type": "HowTo"'));
  assert.ok(spoordleHtml.includes('"@type": "FAQPage"'));

  const provincesHtml = prerenderRouteHtml(templateHtml, '/nl-provincies', 'nl');
  assert.ok(provincesHtml.includes('Nederlandse steden quiz'), 'NL Provincies HTML should target Nederlandse steden quiz');
  assert.ok(provincesHtml.includes('<link rel="canonical" href="https://dailyglobe.nl/nl-provincies" />'));
  assert.ok(provincesHtml.includes('Zwolle'));

  // Legacy route aliases still resolve cleanly
  assert.equal(parseRouteFromLocation('/vlaggen', '').gameId, 'flagreveal');
  assert.equal(parseRouteFromLocation('/breedtegraad', '').gameId, 'coordduel');
});
