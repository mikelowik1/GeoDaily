import React, { useState, useEffect } from 'react';
import { Check, Pencil } from 'lucide-react';
import { Lang } from '../../../data/i18n';
import { formatTime } from '../../../engine/spoordleLogic';

interface TimeInputProps {
  value: number;
  min?: number;
  max?: number;
  lang?: Lang;
  onChange: (minutes: number) => void;
  onSubmit: () => void;
  onNudgeSound?: () => void;
}

const NUDGES = [-15, -5, -1, 1, 5, 15];

export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  min = 1,
  max = 360,
  lang = 'nl',
  onChange,
  onSubmit,
  onNudgeSound,
}) => {
  const [editing, setEditing] = useState(false);
  const [hoursStr, setHoursStr] = useState(String(Math.floor(value / 60)));
  const [minsStr, setMinsStr] = useState(String(value % 60));

  const hourUnit = lang === 'nl' ? 'u' : 'h';
  const ticks = [
    { val: 15, label: '15m' },
    { val: 60, label: `1${hourUnit}` },
    { val: 120, label: `2${hourUnit}` },
    { val: 180, label: `3${hourUnit}` },
    { val: 240, label: `4${hourUnit}` },
    { val: 300, label: `5${hourUnit}` },
    { val: 360, label: `6${hourUnit}` },
  ];

  useEffect(() => {
    if (!editing) {
      setHoursStr(String(Math.floor(value / 60)));
      setMinsStr(String(value % 60).padStart(2, '0'));
    }
  }, [value, editing]);

  const clamp = (val: number) => Math.max(min, Math.min(max, val));

  const handleNudge = (delta: number) => {
    const next = clamp(value + delta);
    if (next !== value) {
      onChange(next);
      onNudgeSound?.();
    }
  };

  const commitManualEdit = () => {
    const h = Math.max(0, parseInt(hoursStr || '0', 10) || 0);
    const m = Math.max(0, parseInt(minsStr || '0', 10) || 0);
    const total = Math.max(min, Math.min(450, h * 60 + m));
    onChange(total);
    setEditing(false);
  };

  const progressPct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));

  return (
    <div className="flex flex-col">
      <div className="flex items-baseline justify-between">
        <label
          htmlFor="reistijd-slider"
          className="text-sm font-semibold text-[#334666] dark:text-[#CBD5E1]"
        >
          {lang === 'nl' ? 'Geschatte reistijd' : 'Estimated travel time'}
        </label>
        <button
          type="button"
          onClick={() => {
            if (editing) {
              commitManualEdit();
            } else {
              setHoursStr(String(Math.floor(value / 60)));
              setMinsStr(String(value % 60));
              setEditing(true);
            }
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#003082] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] dark:text-[#93C5FD]"
        >
          {editing ? (
            <>
              <Check className="h-3.5 w-3.5" />
              {lang === 'nl' ? 'Toepassen' : 'Apply'}
            </>
          ) : (
            <>
              <Pencil className="h-3.5 w-3.5" />
              {lang === 'nl' ? 'Handmatig invullen' : 'Type manually'}
            </>
          )}
        </button>
      </div>

      {/* Big Tabular Time Display or Inline Editor */}
      <div className="my-5 flex items-center justify-center">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitManualEdit();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="number"
              min={0}
              max={7}
              value={hoursStr}
              onChange={(e) => setHoursStr(e.target.value)}
              aria-label={lang === 'nl' ? 'Uren' : 'Hours'}
              autoFocus
              className="font-mono-tabular w-16 rounded-lg border-2 border-[#003082] bg-white px-2.5 py-2 text-center text-2xl font-bold text-[#003082] focus:outline-none dark:border-[#60A5FA] dark:bg-[#0B1220] dark:text-[#F8FAFC]"
            />
            <span className="font-display text-lg font-bold text-[#4B5D7A] dark:text-[#94A3B8]">
              {hourUnit}
            </span>
            <input
              type="number"
              min={0}
              max={59}
              value={minsStr}
              onChange={(e) => setMinsStr(e.target.value)}
              aria-label={lang === 'nl' ? 'Minuten' : 'Minutes'}
              className="font-mono-tabular w-20 rounded-lg border-2 border-[#003082] bg-white px-2.5 py-2 text-center text-2xl font-bold text-[#003082] focus:outline-none dark:border-[#60A5FA] dark:bg-[#0B1220] dark:text-[#F8FAFC]"
            />
            <span className="font-display text-lg font-bold text-[#4B5D7A] dark:text-[#94A3B8]">
              m
            </span>
            <button
              type="submit"
              className="ml-1 rounded-lg bg-[#003082] px-3 py-2 text-sm font-semibold text-white hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              OK
            </button>
          </form>
        ) : (
          <button
            type="button"
            data-testid="spoordle-estimate-value"
            onClick={() => {
              setHoursStr(String(Math.floor(value / 60)));
              setMinsStr(String(value % 60));
              setEditing(true);
            }}
            title={
              lang === 'nl'
                ? 'Klik om zelf uren en minuten in te typen'
                : 'Click to type hours and minutes'
            }
            className="font-mono-tabular group rounded-xl px-4 py-1 text-5xl font-bold tracking-tight text-[#003082] transition-colors hover:bg-[#F0F4FA] dark:text-[#FFC917] dark:hover:bg-[#1E293B]"
          >
            {formatTime(value, lang)}
          </button>
        )}
      </div>

      {/* Slider */}
      <div className="mb-2">
        <input
          id="reistijd-slider"
          type="range"
          min={min}
          max={max}
          step={1}
          value={Math.min(max, value)}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onSubmit();
            }
          }}
          style={{
            background: `linear-gradient(to right, #2563EB 0%, #2563EB ${progressPct}%, #64748B55 ${progressPct}%, #64748B55 100%)`,
          }}
          className="spoor-slider"
        />
        <div className="font-mono-tabular mt-2 flex justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          {ticks.map((t) => (
            <button
              key={t.val}
              type="button"
              onClick={() => {
                onChange(t.val);
                onNudgeSound?.();
              }}
              className="hover:text-[#003082] dark:hover:text-[#FFC917]"
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Precision Nudge Controls */}
      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {NUDGES.map((delta) => (
          <button
            key={delta}
            type="button"
            onClick={() => handleNudge(delta)}
            className="font-mono-tabular min-h-[40px] rounded-lg border border-[#DDE4EE] bg-[#F8FAFC] py-2 text-xs font-semibold text-[#1E3356] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] active:scale-[0.98] dark:border-[#243247] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:border-[#60A5FA] dark:hover:bg-[#1E293B]"
          >
            {delta > 0 ? `+${delta}m` : `${delta}m`}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onSubmit}
        className="mt-6 w-full rounded-xl bg-[#003082] px-6 py-3.5 text-base font-bold text-white transition-all hover:bg-[#002363] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
      >
        {lang === 'nl' ? 'Raad reistijd' : 'Lock travel time'}
      </button>
    </div>
  );
};
