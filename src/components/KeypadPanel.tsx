import {Delete, CornerDownLeft, Space} from 'lucide-react';
import {
  KEYPAD_KEYS,
  type DecoderMode,
  playKeypadTone,
  triggerHaptic,
} from '../lib/decoder';

interface KeypadPanelProps {
  mode: DecoderMode;
  soundEnabled: boolean;
  onDigitTap: (digit: string) => void;
  onSeparator: () => void;
  onSpace: () => void;
  onBackspace: () => void;
  onSubmit: () => void;
  activeToken?: string;
}

export function KeypadPanel({
  mode,
  soundEnabled,
  onDigitTap,
  onSeparator,
  onSpace,
  onBackspace,
  onSubmit,
  activeToken,
}: KeypadPanelProps) {
  const handlePress = (tone: string, action: () => void) => {
    playKeypadTone(tone, soundEnabled);
    triggerHaptic(8);
    action();
  };

  return (
    <div className="select-none" aria-label="Multi-tap numeric keypad">
      <div className="grid grid-cols-3 gap-2.5">
        {KEYPAD_KEYS.map((key) => {
          const isCurrentDigit =
            mode === 'decode' &&
            Boolean(activeToken) &&
            activeToken!.startsWith(key.digit) &&
            activeToken!.split('').every((c) => c === key.digit);
          const selectedIndex = isCurrentDigit
            ? (activeToken!.length - 1) % key.letters.length
            : -1;

          return (
            <button
              key={key.digit}
              type="button"
              onClick={() => handlePress(key.digit, () => onDigitTap(key.digit))}
              className={`group relative flex min-h-[60px] flex-col items-center justify-center rounded-xl border transition-all duration-150 active:scale-[0.96] sm:min-h-[64px] ${
                isCurrentDigit
                  ? 'border-amber-500/70 bg-amber-500/12 text-amber-100'
                  : 'border-slate-700/60 bg-slate-800/70 text-slate-100 hover:border-slate-600 hover:bg-slate-800'
              }`}
              aria-label={`Key ${key.digit} for ${key.letters.join(', ')}`}
            >
              <span className="font-mono text-xl font-semibold leading-none tabular-nums">
                {key.digit}
              </span>
              <span className="mt-1.5 flex items-center gap-1 font-mono text-[11px] tracking-wider">
                {key.letters.map((letter, idx) => (
                  <span
                    key={letter}
                    className={
                      idx === selectedIndex
                        ? 'font-bold text-amber-400'
                        : 'text-slate-400 group-hover:text-slate-300'
                    }
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </button>
          );
        })}

        {/* Utility bottom row: Separator / Backspace / Space */}
        <button
          type="button"
          onClick={() => handlePress('back', onBackspace)}
          className="flex min-h-[60px] flex-col items-center justify-center rounded-xl border border-slate-700/60 bg-slate-800/50 text-slate-300 transition-all duration-150 hover:border-slate-600 hover:bg-slate-800 hover:text-white active:scale-[0.96] sm:min-h-[64px]"
          aria-label="Backspace"
        >
          <Delete className="h-5 w-5" />
          <span className="mt-1 text-[11px] font-medium text-slate-400">Delete</span>
        </button>

        {/* Bottom centered 0 key */}
        <button
          type="button"
          onClick={() => handlePress('0', onSpace)}
          className="flex min-h-[60px] flex-col items-center justify-center rounded-xl border border-slate-700/60 bg-slate-800/70 text-slate-100 transition-all duration-150 hover:border-slate-600 hover:bg-slate-800 active:scale-[0.96] sm:min-h-[64px]"
          aria-label={mode === 'decode' ? 'Key 0 for space' : 'Insert space'}
        >
          <span className="font-mono text-xl font-semibold leading-none tabular-nums">0</span>
          <span className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
            <Space className="h-3 w-3" />
            <span>Space</span>
          </span>
        </button>

        {/* Comma / Next Letter separator OR Save/Apply */}
        {mode === 'decode' ? (
          <button
            type="button"
            onClick={() => handlePress('sep', onSeparator)}
            className="flex min-h-[60px] flex-col items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-300 transition-all duration-150 hover:border-amber-400/60 hover:bg-amber-500/20 active:scale-[0.96] sm:min-h-[64px]"
            aria-label="Insert comma separator for next letter"
          >
            <span className="font-mono text-2xl font-bold leading-none">,</span>
            <span className="mt-1 text-[11px] font-medium text-amber-300/90">Next</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handlePress('action', onSubmit)}
            className="flex min-h-[60px] flex-col items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 transition-all duration-150 hover:border-emerald-400/60 hover:bg-emerald-500/25 active:scale-[0.96] sm:min-h-[64px]"
            aria-label="Save encoded result"
          >
            <CornerDownLeft className="h-5 w-5" />
            <span className="mt-1 text-[11px] font-medium text-emerald-200">Save</span>
          </button>
        )}
      </div>

      <p className="mt-3 text-center text-xs text-slate-400">
        {mode === 'decode'
          ? 'Tap the same key repeatedly for B, C, or tap Next (,) to start the same digit again.'
          : 'Tap letters in the Chart tab, or type directly above to encode instantly.'}
      </p>
    </div>
  );
}
