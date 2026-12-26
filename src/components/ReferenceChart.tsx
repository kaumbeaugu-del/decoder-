import {Space} from 'lucide-react';
import {
  KEYPAD_KEYS,
  type DecoderMode,
  playKeypadTone,
  triggerHaptic,
} from '../lib/decoder';

interface ReferenceChartProps {
  mode: DecoderMode;
  soundEnabled: boolean;
  onInsert: (code: string, letter: string) => void;
}

export function ReferenceChart({mode, soundEnabled, onInsert}: ReferenceChartProps) {
  const handleSelect = (digit: string, code: string, letter: string) => {
    playKeypadTone(digit, soundEnabled);
    triggerHaptic(6);
    onInsert(code, letter);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Keypad Chart</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {mode === 'decode'
              ? 'Tap any entry to append its number code.'
              : 'Tap any entry to append its letter.'}
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400 tabular-nums">27 keys</span>
      </div>

      <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
        {KEYPAD_KEYS.map((group) => (
          <div
            key={group.digit}
            className="grid grid-cols-[44px_1fr] items-center gap-3 py-2.5"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800/80 font-mono text-base font-semibold text-slate-200 tabular-nums">
              {group.digit}
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {group.letters.map((letter, idx) => {
                const code = group.codes[idx];
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleSelect(group.digit, code, letter)}
                    className="flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-slate-800 bg-slate-900/60 px-2 py-1.5 text-center transition-colors duration-150 hover:border-amber-500/50 hover:bg-slate-800 active:scale-[0.96]"
                    aria-label={`Insert ${letter} (${code})`}
                  >
                    <span className="text-sm font-semibold leading-tight text-slate-100">
                      {letter}
                    </span>
                    <span className="mt-0.5 font-mono text-[11px] leading-tight text-amber-400 tabular-nums">
                      {code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Space row */}
        <div className="grid grid-cols-[44px_1fr] items-center gap-3 py-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800/80 font-mono text-base font-semibold text-slate-200 tabular-nums">
            0
          </div>
          <button
            type="button"
            onClick={() => handleSelect('0', '0', ' ')}
            className="flex min-h-[44px] items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-left transition-colors duration-150 hover:border-amber-500/50 hover:bg-slate-800 active:scale-[0.98]"
            aria-label="Insert space (0)"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Space className="h-4 w-4 text-slate-400" />
              Space
            </span>
            <span className="font-mono text-xs text-amber-400 tabular-nums">0</span>
          </button>
        </div>
      </div>
    </div>
  );
}
