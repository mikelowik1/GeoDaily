import React from 'react';
import { ArrowRight } from 'lucide-react';
import { getGameLandingGuide, getGuideText } from '../data/gameGuides';
import { GAMES_CATALOG, GameId, Lang, getGameName } from '../data/i18n';
import { getGamePath } from '../utils/router';

interface GameLandingGuideProps {
  gameId: GameId;
  lang: Lang;
  onSelectGame?: (gameId: GameId) => void;
}

export const GameLandingGuide: React.FC<GameLandingGuideProps> = ({
  gameId,
  lang,
  onSelectGame,
}) => {
  const guide = getGameLandingGuide(gameId);
  const text = getGuideText(guide, lang);
  const headingId = `game-guide-heading-${gameId}`;

  const relatedMetas = text.relatedGames
    .map((id) => GAMES_CATALOG.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return (
    <section
      aria-labelledby={headingId}
      data-testid="game-landing-guide"
      className="mt-12 border-t border-[#E2E7EE] pt-8 dark:border-[#243248]"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left column: Search-friendly heading, intro, and numbered rules */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Speluitleg · Regels & voorbeeld'
                : 'Game guide · Rules & worked example'}
            </p>
            <h2
              id={headingId}
              className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#0F1B2D] [text-wrap:balance] sm:text-2xl dark:text-[#F1F5F9]"
            >
              {text.heading}
            </h2>
            <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-[#425470] dark:text-[#CBD5E1]">
              {text.intro}
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
              {lang === 'nl' ? 'Hoe werkt het?' : 'How to play'}
            </h3>
            <ol className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
              {text.rulesSteps.map((step, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#003082] tabular-nums dark:text-[#FFC917]">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {text.faqs.length > 0 && (
            <div className="border-t border-[#E8EDF4] pt-4 dark:border-[#1E293B]">
              <h3 className="font-display text-sm font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {lang === 'nl' ? 'Veelgestelde vragen' : 'Frequently asked questions'}
              </h3>
              <dl className="mt-3 space-y-3">
                {text.faqs.map((faq, idx) => (
                  <div key={idx}>
                    <dt className="text-sm font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                      {faq.question}
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {faq.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        {/* Right column: Concrete worked example + internal links */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-[#DCE3EC] bg-white p-5 dark:border-[#243248] dark:bg-[#111B2E]">
            <h3 className="font-display text-sm font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
              {text.exampleTitle}
            </h3>
            <p className="mt-1 text-xs text-[#526075] dark:text-[#94A3B8]">
              {text.exampleCaption}
            </p>
            <dl className="mt-4 divide-y divide-[#EDF1F6] dark:divide-[#1E293B]">
              {text.exampleRows.map((row, idx) => (
                <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-medium text-[#0F1B2D] tabular-nums sm:text-[13px] dark:text-[#E2E8F0]">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {relatedMetas.length > 0 && (
            <div className="border-t border-[#E8EDF4] pt-4 dark:border-[#1E293B]">
              <h3 className="font-display text-sm font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                {lang === 'nl' ? 'Ook leuk om te spelen' : 'More games to try'}
              </h3>
              <ul className="mt-2.5 divide-y divide-[#EDF1F6] dark:divide-[#1E293B]">
                {relatedMetas.map((related) => {
                  const href = getGamePath(related.id);
                  return (
                    <li key={related.id}>
                      <a
                        href={href}
                        onClick={(e) => {
                          if (!onSelectGame) return;
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onSelectGame(related.id);
                        }}
                        className="group flex min-h-[44px] items-center justify-between gap-3 py-2 text-sm transition-colors hover:text-[#003082] dark:hover:text-[#FFC917]"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[#0F1B2D] group-hover:text-[#003082] dark:text-[#F1F5F9] dark:group-hover:text-[#FFC917]">
                            {getGameName(related, lang)}
                          </div>
                          <div className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {lang === 'nl' ? related.subtitleNl : related.subtitleEn}
                          </div>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#003082] dark:text-[#94A3B8] dark:group-hover:text-[#FFC917]"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
