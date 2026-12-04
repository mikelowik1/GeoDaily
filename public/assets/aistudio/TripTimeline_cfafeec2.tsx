import React from 'react';
import { Clock, TrainFront } from 'lucide-react';
import { RouteItem } from '../types';
import { cleanStationName, formatTime } from '../utils/gameLogic';

interface TripTimelineProps {
  route: RouteItem;
}

export const TripTimeline: React.FC<TripTimelineProps> = ({ route }) => {
  const hasDetails = route.details && route.details.length > 0;

  return (
    <div className="mt-5 border-t border-[#DDE4EE] pt-4 dark:border-[#243454]">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="font-display text-sm font-bold text-[#003082] dark:text-white">
          Reisadvies
        </h4>
        <span className="font-mono-tabular text-xs font-semibold text-[#4B5D7A] dark:text-[#9BB0D1]">
          Totaal {formatTime(route.reistijd)}
        </span>
      </div>

      <div className="space-y-0.5 text-left">
        {hasDetails ? (
          <>
            <StationStop
              name={cleanStationName(route.details![0].van || route.vertrek)}
              variant="start"
            />
            {route.details!.map((step, index) => {
              const isLast = index === route.details!.length - 1;
              if (step.type === 'rit') {
                return (
                  <React.Fragment key={`rit-${index}`}>
                    <div className="ml-[5px] flex items-center gap-2 border-l-2 border-[#003082]/35 py-2 pl-4 text-xs text-[#334666] dark:border-[#FFC917]/45 dark:text-[#C4D3EA]">
                      <TrainFront className="h-3.5 w-3.5 shrink-0 text-[#003082] dark:text-[#FFC917]" />
                      <span className="font-semibold">{step.product || 'Trein'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{formatTime(step.minuten)}</span>
                    </div>
                    <StationStop
                      name={cleanStationName(step.naar || route.aankomst)}
                      variant={isLast ? 'end' : 'transfer'}
                    />
                  </React.Fragment>
                );
              }
              return (
                <div
                  key={`overstap-${index}`}
                  className="ml-[5px] flex items-center gap-2 border-l-2 border-dashed border-[#B45309]/50 py-1.5 pl-4 text-xs text-[#92400E] dark:border-[#FFC917]/50 dark:text-[#FCD34D]"
                >
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>Overstaptijd</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-semibold">
                    {formatTime(step.minuten)}
                  </span>
                </div>
              );
            })}
          </>
        ) : (
          <>
            <StationStop name={cleanStationName(route.vertrek)} variant="start" />
            {route.overstappen && route.overstappen.length > 0 ? (
              route.overstappen.map((transfer, idx) => (
                <React.Fragment key={`tr-${idx}`}>
                  <div className="ml-[5px] flex items-center gap-2 border-l-2 border-[#003082]/35 py-2 pl-4 text-xs text-[#4B5D7A] dark:border-[#FFC917]/45 dark:text-[#A5B8D8]">
                    <TrainFront className="h-3.5 w-3.5 shrink-0" />
                    <span>Overstap</span>
                  </div>
                  <StationStop name={cleanStationName(transfer)} variant="transfer" />
                </React.Fragment>
              ))
            ) : (
              <div className="ml-[5px] flex items-center gap-2 border-l-2 border-[#003082]/35 py-2 pl-4 text-xs text-[#334666] dark:border-[#FFC917]/45 dark:text-[#C4D3EA]">
                <TrainFront className="h-3.5 w-3.5 shrink-0 text-[#003082] dark:text-[#FFC917]" />
                <span>Rechtstreekse verbinding</span>
              </div>
            )}
            <StationStop name={cleanStationName(route.aankomst)} variant="end" />
          </>
        )}
      </div>
    </div>
  );
};

const StationStop: React.FC<{
  name: string;
  variant: 'start' | 'transfer' | 'end';
}> = ({ name, variant }) => {
  const dotStyles =
    variant === 'start'
      ? 'bg-[#FFC917] ring-2 ring-[#003082] dark:ring-[#FFC917]'
      : variant === 'transfer'
        ? 'bg-white ring-2 ring-[#003082] dark:bg-[#0D1526] dark:ring-[#FFC917]'
        : 'bg-[#003082] ring-2 ring-[#003082] dark:bg-[#FFC917] dark:ring-[#FFC917]';

  return (
    <div className="flex items-center gap-3 py-0.5">
      <span className={`h-3 w-3 shrink-0 rounded-full ${dotStyles}`} aria-hidden="true" />
      <span className="text-sm font-semibold text-[#0F1B33] dark:text-white">{name}</span>
    </div>
  );
};
