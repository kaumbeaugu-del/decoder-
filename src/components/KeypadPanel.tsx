import {CornerDownLeft, Delete, Space} from 'lucide-react';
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
              className={`group relative flex min-h-[58px] flex-col items-center justify-center rounded-xl border transition-all duration-150 active:scale-[0.96] sm:min-h-[62px] ${
                isCurrentDigit ? 'skin-decode-soft' : 'skin-key'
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
                        ? 'font-bold skin-decode-text'
                        : 'skin-text-muted'
                    }
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => handlePress('back', onBackspace)}
          className="skin-key flex min-h-[58px] flex-col items-center justify-center rounded-xl border transition-all duration-150 active:scale-[0.96] sm:min-h-[62px]"
          aria-label="Backspace"
        >
          <Delete className="h-5 w-5" />
          <span className="mt-1 text-[11px] font-medium skin-text-muted">Delete</span>
        </button>

        <button
          type="button"
          onClick={() => handlePress('0', onSpace)}
          className="skin-key flex min-h-[58px] flex-col items-center justify-center rounded-xl border transition-all duration-150 active:scale-[0.96] sm:min-h-[62px]"
          aria-label={mode === 'decode' ? 'Key 0 for space' : 'Insert space'}
        >
          <span className="font-mono text-xl font-semibold leading-none tabular-nums">0</span>
          <span className="mt-1.5 flex items-center gap-1 text-[11px] skin-text-muted">
            <Space className="h-3 w-3" />
            <span>Space</span>
          </span>
        </button>

        {mode === 'decode' ? (
          <button
            type="button"
            onClick={() => handlePress('sep', onSeparator)}
            className="skin-decode-soft flex min-h-[58px] flex-col items-center justify-center rounded-xl border transition-all duration-150 active:scale-[0.96] sm:min-h-[62px]"
            aria-label="Insert comma separator for next letter"
          >
            <span className="font-mono text-2xl font-bold leading-none">,</span>
            <span className="mt-1 text-[11px] font-medium">Next</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handlePress('action', onSubmit)}
            className="skin-encode-soft flex min-h-[58px] flex-col items-center justify-center rounded-xl border transition-all duration-150 active:scale-[0.96] sm:min-h-[62px]"
            aria-label="Save encoded result"
          >
            <CornerDownLeft className="h-5 w-5" />
            <span className="mt-1 text-[11px] font-medium">Save</span>
          </button>
        )}
      </div>

      <p className="mt-3 text-center text-xs skin-text-muted">
        {mode === 'decode'
          ? 'Tap repeatedly for B, C, or tap Next (,) to separate letters. Supports #0–#9 digits and symbols.'
          : 'Type numbers, punctuation, or emojis above—all encode losslessly.'}
      </p>
    </div>
  );
}
