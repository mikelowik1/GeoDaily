import React, { useState, useEffect } from 'react';
import { Check, Pencil } from 'lucide-react';
import { formatTime } from '../utils/gameLogic';

interface TimeInputProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (minutes: number) => void;
  onSubmit: () => void;
  onNudgeSound?: () => void;
}

const NUDGES = [-15, -5, -1, 1, 5, 15];
const TICKS = [
  { val: 15, label: '15m' },
  { val: 60, label: '1u' },
  { val: 120, label: '2u' },
  { val: 180, label: '3u' },
  { val: 240, label: '4u' },
  { val: 300, label: '5u' },
  { val: 360, label: '6u' },
];

export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  min = 1,
  max = 360,
  onChange,
  onSubmit,
  onNudgeSound,
}) => {
  const [editing, setEditing] = useState(false);
  const [hoursStr, setHoursStr] = useState(String(Math.floor(value / 60)));
  const [minsStr, setMinsStr] = useState(String(value % 60));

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
          className="text-sm font-semibold text-[#334666] dark:text-[#A5B8D8]"
        >
          Geschatte reistijd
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#003082] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] dark:text-[#FFC917]"
        >
          {editing ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Toepassen
            </>
          ) : (
            <>
              <Pencil className="h-3.5 w-3.5" />
              Handmatig invullen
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
              aria-label="Uren"
              autoFocus
              className="font-mono-tabular w-16 rounded-lg border-2 border-[#003082] bg-white px-2.5 py-2 text-center text-2xl font-bold text-[#003082] focus:outline-none dark:border-[#FFC917] dark:bg-[#0D1526] dark:text-white"
            />
            <span className="font-display text-lg font-bold text-[#4B5D7A] dark:text-[#9BB0D1]">
              u
            </span>
            <input
              type="number"
              min={0}
              max={59}
              value={minsStr}
              onChange={(e) => setMinsStr(e.target.value)}
              aria-label="Minuten"
              className="font-mono-tabular w-20 rounded-lg border-2 border-[#003082] bg-white px-2.5 py-2 text-center text-2xl font-bold text-[#003082] focus:outline-none dark:border-[#FFC917] dark:bg-[#0D1526] dark:text-white"
            />
            <span className="font-display text-lg font-bold text-[#4B5D7A] dark:text-[#9BB0D1]">
              m
            </span>
            <button
              type="submit"
              className="ml-1 rounded-lg bg-[#003082] px-3 py-2 text-sm font-semibold text-white hover:bg-[#002363] dark:bg-[#FFC917] dark:text-[#003082]"
            >
              OK
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setHoursStr(String(Math.floor(value / 60)));
              setMinsStr(String(value % 60));
              setEditing(true);
            }}
            title="Klik om zelf uren en minuten in te typen"
            className="font-mono-tabular group rounded-xl px-4 py-1 text-5xl font-bold tracking-tight text-[#003082] transition-colors hover:bg-[#F0F4FA] dark:text-white dark:hover:bg-[#1C2A48]"
          >
            {formatTime(value)}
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
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onSubmit();
            }
          }}
          style={{
            background: `linear-gradient(to right, #003082 0%, #003082 ${progressPct}%, #D5DFEC ${progressPct}%, #D5DFEC 100%)`,
          }}
          className="spoor-slider"
        />
        <div className="font-mono-tabular mt-2 flex justify-between text-[11px] text-[#64748B] dark:text-[#8CA1C4]">
          {TICKS.map((t) => (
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
            className="font-mono-tabular min-h-[40px] rounded-lg border border-[#DDE4EE] bg-[#F8FAFC] py-2 text-xs font-semibold text-[#1E3356] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] active:scale-[0.98] dark:border-[#2A3C60] dark:bg-[#101A2F] dark:text-[#D5E1F5] dark:hover:border-[#FFC917] dark:hover:text-[#FFC917]"
          >
            {delta > 0 ? `+${delta}m` : `${delta}m`}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onSubmit}
        className="mt-6 w-full rounded-xl bg-[#003082] px-6 py-3.5 text-base font-bold text-white transition-all hover:bg-[#002363] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] dark:bg-[#FFC917] dark:text-[#003082] dark:hover:bg-[#eab60e]"
      >
        Raad reistijd
      </button>
    </div>
  );
};
