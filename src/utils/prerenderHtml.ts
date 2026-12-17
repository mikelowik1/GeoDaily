import { getGameLandingGuide, getGuideText } from '../data/gameGuides';
import { GAMES_CATALOG, GameId, Lang, getGameName } from '../data/i18n';
import { getGamePath, getPassportPath, getTypingQuizPath, parseRouteFromLocation } from './router';
import { buildPageSeoMeta } from './seo';

const ORIGIN = 'https://dailyglobe.nl';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonLd(obj: unknown): string {
  return JSON.stringify(obj, null, 2).replace(/<\//g, '<\\/');
}

export function getPrerenderRoutes(): string[] {
  const gamePaths = GAMES_CATALOG.map((g) => getGamePath(g.id));
  return [
    ...gamePaths,
    '/kleine-daily',
    getTypingQuizPath('flags'),
    getTypingQuizPath('countries'),
    getTypingQuizPath('capitals'),
    getPassportPath(),
  ];
}

function buildGameStructuredData(gameId: GameId, lang: Lang) {
  const meta = GAMES_CATALOG.find((g) => g.id === gameId)!;
  const guide = getGameLandingGuide(gameId);
  const text = getGuideText(guide, lang);
  const seo = buildPageSeoMeta({ section: 'hub', gameId, lang, origin: ORIGIN });
  const gameName = getGameName(meta, lang);

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebApplication',
      '@id': `${seo.canonicalUrl}#app`,
      name: `${gameName} — dailyglobe.nl`,
      url: seo.canonicalUrl,
      applicationCategory: 'GameApplication',
      genre:
        lang === 'nl'
          ? ['Aardrijkskunde', 'Puzzel', 'Quiz', 'Educatief']
          : ['Geography', 'Puzzle', 'Quiz', 'Educational'],
      operatingSystem: 'All',
      inLanguage: ['nl', 'en'],
      isAccessibleForFree: true,
      image: `${ORIGIN}/og-image.png`,
      description: seo.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'EUR',
      },
    },
    {
      '@type': 'HowTo',
      '@id': `${seo.canonicalUrl}#howto`,
      name: lang === 'nl' ? `Hoe speel je ${gameName}?` : `How to play ${gameName}`,
      description: text.intro,
      step: text.rulesSteps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        text: step,
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'dailyglobe.nl',
          item: `${ORIGIN}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: gameName,
          item: seo.canonicalUrl,
        },
      ],
    },
  ];

  if (text.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${seo.canonicalUrl}#faq`,
      mainEntity: text.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function renderGameSemanticBody(gameId: GameId, lang: Lang): string {
  const meta = GAMES_CATALOG.find((g) => g.id === gameId)!;
  const guide = getGameLandingGuide(gameId);
  const text = getGuideText(guide, lang);
  const gameName = getGameName(meta, lang);

  const stepsHtml = text.rulesSteps
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join('');

  const exampleRowsHtml = text.exampleRows
    .map(
      (row) =>
        `<div style="padding:8px 0;border-bottom:1px solid #e2e7ee;"><dt style="font-size:12px;color:#526075;">${escapeHtml(row.label)}</dt><dd style="margin:2px 0 0;font-weight:600;color:#0f1b2d;">${escapeHtml(row.value)}</dd></div>`
    )
    .join('');

  const faqsHtml = text.faqs
    .map(
      (faq) =>
        `<div style="margin-top:12px;"><dt style="font-weight:600;color:#0f1b2d;">${escapeHtml(faq.question)}</dt><dd style="margin:4px 0 0;color:#425470;">${escapeHtml(faq.answer)}</dd></div>`
    )
    .join('');

  const relatedLinksHtml = text.relatedGames
    .map((relId) => {
      const rel = GAMES_CATALOG.find((g) => g.id === relId);
      if (!rel) return '';
      return `<li><a href="${escapeHtml(getGamePath(rel.id))}">${escapeHtml(getGameName(rel, lang))}</a> — ${escapeHtml(lang === 'nl' ? rel.subtitleNl : rel.subtitleEn)}</li>`;
    })
    .filter(Boolean)
    .join('');

  return `<main style="max-width:860px;margin:32px auto;padding:24px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;line-height:1.65;color:#0f1b2d;">
  <nav aria-label="Breadcrumb" style="font-size:13px;color:#526075;margin-bottom:12px;">
    <a href="/" style="color:#003082;text-decoration:none;font-weight:600;">dailyglobe.nl</a> / <span>${escapeHtml(gameName)}</span>
  </nav>
  <h1 style="font-size:28px;line-height:1.25;margin:0 0 12px;color:#003082;">${escapeHtml(text.heading)}</h1>
  <p style="margin:0 0 20px;color:#334155;">${escapeHtml(text.intro)}</p>
  <section style="margin-bottom:24px;">
    <h2 style="font-size:18px;margin:0 0 8px;">${lang === 'nl' ? 'Spelregels' : 'Rules'}</h2>
    <ol style="padding-left:20px;margin:0;color:#334155;">${stepsHtml}</ol>
  </section>
  <section style="margin-bottom:24px;padding:16px;border:1px solid #dce3ec;border-radius:12px;background:#ffffff;">
    <h2 style="font-size:18px;margin:0 0 6px;">${escapeHtml(text.exampleTitle)}</h2>
    <p style="margin:0 0 12px;font-size:13px;color:#526075;">${escapeHtml(text.exampleCaption)}</p>
    <dl style="margin:0;">${exampleRowsHtml}</dl>
  </section>
  ${
    faqsHtml
      ? `<section style="margin-bottom:24px;"><h2 style="font-size:18px;margin:0 0 8px;">${lang === 'nl' ? 'Veelgestelde vragen' : 'FAQ'}</h2><dl style="margin:0;">${faqsHtml}</dl></section>`
      : ''
  }
  ${
    relatedLinksHtml
      ? `<section><h2 style="font-size:18px;margin:0 0 8px;">${lang === 'nl' ? 'Meer aardrijkskundespellen op dailyglobe.nl' : 'More geography games on dailyglobe.nl'}</h2><ul style="padding-left:20px;margin:0;">${relatedLinksHtml}</ul></section>`
      : ''
  }
</main>`;
}

function replaceMetaTag(html: string, pattern: RegExp, replacement: string): string {
  return pattern.test(html) ? html.replace(pattern, replacement) : html;
}

/**
 * Produces route-specific pre-rendered HTML for crawlers, social preview bots,
 * and static hosting endpoints (e.g. /spoor-dle, /nl-provincies, /nl-wateren,
 * /kleine-daily, /vlaggen-quiz). React cleanly hydrates/replaces #root on mount.
 */
export function prerenderRouteHtml(
  templateHtml: string,
  routePath: string,
  lang: Lang = 'nl'
): string {
  const cleanPath = routePath.split('?')[0] || '/';
  const parsed = parseRouteFromLocation(cleanPath, '');

  const isMiniDaily = parsed.miniDaily;
  const isSpecialRoute =
    Boolean(parsed.gameId) ||
    Boolean(parsed.typingQuizMode) ||
    parsed.passport ||
    isMiniDaily;

  if (!isSpecialRoute) {
    return templateHtml;
  }

  const seo = isMiniDaily
    ? {
        title:
          lang === 'nl'
            ? 'Mini Daily 5 — 5 Dagelijkse Aardrijkskundespellen | dailyglobe.nl'
            : 'Mini Daily 5 — 5 Daily Geography Games | dailyglobe.nl',
        description:
          lang === 'nl'
            ? 'Speel Mini Daily 5 op dailyglobe.nl: elke dag een wisselende selectie van 5 korte aardrijkskunde- en NS-treinpuzzels in 5 minuten, met 1-klik WhatsApp-scorekaart.'
            : 'Play Mini Daily 5 on dailyglobe.nl: a fresh daily 5-minute playlist of 5 geography & Dutch rail puzzles with a 1-click WhatsApp emoji score card.',
        canonicalUrl: `${ORIGIN}/kleine-daily`,
        htmlLang: lang,
        ogLocale: lang === 'nl' ? 'nl_NL' : 'en_US',
        ogLocaleAlternate: lang === 'nl' ? 'en_US' : 'nl_NL',
        imageAlt:
          lang === 'nl'
            ? 'Mini Daily 5 op dailyglobe.nl — 5 dagelijkse aardrijkskundespellen'
            : 'Mini Daily 5 on dailyglobe.nl — 5 daily geography games',
      }
    : buildPageSeoMeta({
        section: parsed.passport ? 'passport' : parsed.section,
        gameId: parsed.gameId,
        typingQuizMode: parsed.typingQuizMode,
        lang,
        origin: ORIGIN,
      });

  let html = templateHtml;
  html = replaceMetaTag(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`
  );
  html = replaceMetaTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`
  );
  html = replaceMetaTag(
    html,
    /<link\s+rel="canonical"[^>]*\/>/i,
    `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`
  );
  html = replaceMetaTag(
    html,
    /<meta\s+property="og:url"[^>]*\/>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`
  );
  html = replaceMetaTag(
    html,
    /<meta\s+property="og:title"[^>]*\/>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`
  );
  html = replaceMetaTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`
  );
  html = replaceMetaTag(
    html,
    /<meta\s+name="twitter:title"[^>]*\/>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`
  );
  html = replaceMetaTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`
  );

  let semanticBody = '';
  if (parsed.gameId) {
    const jsonLd = buildGameStructuredData(parsed.gameId, lang);
    html = replaceMetaTag(
      html,
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">\n${escapeJsonLd(jsonLd)}\n    </script>`
    );
    semanticBody = renderGameSemanticBody(parsed.gameId, lang);
  } else {
    const heading = seo.title.replace(/\s*\|\s*dailyglobe\.nl$/i, '');
    semanticBody = `<main style="max-width:860px;margin:32px auto;padding:24px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;line-height:1.65;color:#0f1b2d;">
  <nav aria-label="Breadcrumb" style="font-size:13px;color:#526075;margin-bottom:12px;">
    <a href="/" style="color:#003082;text-decoration:none;font-weight:600;">dailyglobe.nl</a> / <span>${escapeHtml(heading)}</span>
  </nav>
  <h1 style="font-size:28px;line-height:1.25;margin:0 0 12px;color:#003082;">${escapeHtml(heading)}</h1>
  <p style="margin:0 0 16px;color:#334155;">${escapeHtml(seo.description)}</p>
  <p><a href="/spoor-dle">Spoor-dle (NS trein spel)</a> · <a href="/nl-provincies">NL Provincies &amp; Steden</a> · <a href="/nl-wateren">NL Wateren &amp; Landschap</a> · <a href="/wereldwonderen">Wereldwonderen</a></p>
</main>`;
  }

  // Populate #root with crawlable semantic content (replaced cleanly on React mount)
  html = html.replace('<div id="root"></div>', `<div id="root">${semanticBody}</div>`);
  // Keep <noscript> concise and route-specific as well
  html = replaceMetaTag(
    html,
    /<noscript>[\s\S]*?<\/noscript>/i,
    `<noscript><div style="max-width:720px;margin:16px auto;padding:16px;font-family:system-ui,sans-serif;font-size:14px;color:#334155;">${
      lang === 'nl'
        ? 'Schakel JavaScript in om het interactieve speelbord te spelen op dailyglobe.nl.'
        : 'Enable JavaScript to play the interactive game board on dailyglobe.nl.'
    }</div></noscript>`
  );

  return html;
}
