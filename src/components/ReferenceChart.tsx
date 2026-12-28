import {Space} from 'lucide-react';
import {
  KEYPAD_KEYS,
  type CipherMethodId,
  type DecoderMode,
  playKeypadTone,
  triggerHaptic,
} from '../lib/decoder';
import {MORSE_MAP, T9_SYMBOL_REFERENCE, getCipherMeta} from '../lib/ciphers';

interface ReferenceChartProps {
  methodId: CipherMethodId;
  mode: DecoderMode;
  soundEnabled: boolean;
  onInsert: (code: string, rawChar: string) => void;
}

const QUICK_EMOJIS = ['😀', '😂', '🔥', '🔐', '✨', '❤️', '🚀', '😎', '✅', '🙏', '💯', '🎉'];
const QUICK_NUMBERS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const QUICK_SYMBOLS = ['!', '?', '.', ',', '@', '#', '$', '%', '&', '*', '-', '+'];

export function ReferenceChart({
  methodId,
  mode,
  soundEnabled,
  onInsert,
}: ReferenceChartProps) {
  const meta = getCipherMeta(methodId);

  const handleSelect = (tone: string, code: string, rawChar: string) => {
    playKeypadTone(tone, soundEnabled);
    triggerHaptic(6);
    onInsert(code, rawChar);
  };

  if (methodId === 'morse') {
    const entries = Object.entries(MORSE_MAP);
    return (
      <div className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Morse Reference</h2>
            <p className="mt-0.5 text-xs skin-text-muted">
              Tap any entry to insert its {mode === 'decode' ? 'Morse code' : 'character'}.
            </p>
          </div>
          <span className="font-mono text-xs skin-text-muted tabular-nums">
            {entries.length} keys
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          {entries.map(([ch, code]) => (
            <button
              key={ch}
              type="button"
              onClick={() => handleSelect('5', code, ch)}
              className="skin-key flex min-h-[46px] flex-col items-center justify-center rounded-lg border px-1.5 py-1.5 transition-transform active:scale-[0.96]"
            >
              <span className="text-sm font-semibold leading-tight">{ch}</span>
              <span className="mt-0.5 font-mono text-[11px] skin-decode-text">{code}</span>
            </button>
          ))}
        </div>

        <p className="text-xs skin-text-muted">
          Emojis and other characters are encoded automatically as{' '}
          <span className="font-mono">[U+HEX]</span> so nothing is ever lost.
        </p>
      </div>
    );
  }

  if (methodId === 't9') {
    return (
      <div className="space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">T9+ Keypad Chart</h2>
            <p className="mt-0.5 text-xs skin-text-muted">
              Tap to insert its {mode === 'decode' ? 'number code' : 'character'}.
            </p>
          </div>
          <span className="font-mono text-xs skin-text-muted tabular-nums">A–Z · 0–9 · Sym</span>
        </div>

        <div className="divide-y skin-divider border-t border-b">
          {KEYPAD_KEYS.map((group) => (
            <div
              key={group.digit}
              className="grid grid-cols-[40px_1fr] items-center gap-2.5 py-2"
            >
              <div className="skin-inset flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-sm font-semibold tabular-nums">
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
                      className="skin-key flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-1.5 py-1 transition-transform active:scale-[0.96]"
                    >
                      <span className="text-sm font-semibold leading-tight">{letter}</span>
                      <span className="mt-0.5 font-mono text-[11px] skin-decode-text tabular-nums">
                        {code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="grid grid-cols-[40px_1fr] items-center gap-2.5 py-2">
            <div className="skin-inset flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-sm font-semibold tabular-nums">
              0
            </div>
            <button
              type="button"
              onClick={() => handleSelect('0', '0', ' ')}
              className="skin-key flex min-h-[44px] items-center justify-between rounded-lg border px-3 transition-transform active:scale-[0.98]"
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Space className="h-4 w-4 skin-text-muted" />
                Space
              </span>
              <span className="font-mono text-xs skin-decode-text tabular-nums">0</span>
            </button>
          </div>
        </div>

        {/* Digits #0 - #9 */}
        <div>
          <h3 className="text-xs font-semibold skin-text-secondary mb-2">
            Numbers (#0 – #9)
          </h3>
          <div className="grid grid-cols-5 gap-1.5">
            {QUICK_NUMBERS.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleSelect(num, `#${num}`, num)}
                className="skin-key flex min-h-[42px] flex-col items-center justify-center rounded-lg border py-1 transition-transform active:scale-[0.95]"
              >
                <span className="font-mono text-sm font-semibold leading-tight">{num}</span>
                <span className="font-mono text-[10px] skin-decode-text">#{num}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Common Symbols */}
        <div>
          <h3 className="text-xs font-semibold skin-text-secondary mb-2">
            Symbols & Punctuation
          </h3>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {T9_SYMBOL_REFERENCE.map((sym) => (
              <button
                key={sym.code}
                type="button"
                onClick={() => handleSelect('sep', sym.code, sym.char)}
                className="skin-key flex min-h-[42px] flex-col items-center justify-center rounded-lg border py-1 transition-transform active:scale-[0.95]"
                title={sym.label}
              >
                <span className="font-mono text-sm font-semibold leading-tight">{sym.char}</span>
                <span className="font-mono text-[10px] skin-decode-text">{sym.code}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Guide + Quick Insert Strip for full-UTF-8 methods (Emoji, AES, Invisible, Bin/Hex, Shift, Base64)
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold">{meta.name}</h2>
        <p className="mt-1 text-xs leading-relaxed skin-text-muted">{meta.description}</p>
      </div>

      <div className="skin-inset rounded-xl border p-3.5 text-xs leading-relaxed skin-text-secondary space-y-1.5">
        <p className="font-semibold">What it supports</p>
        <p className="skin-text-muted">
          Letters (all languages), digits 0–9, punctuation &amp; special symbols, line breaks, and emojis—100% lossless round-trip.
        </p>
      </div>

      {mode === 'encode' && (
        <>
          <div>
            <h3 className="mb-2 text-xs font-semibold skin-text-secondary">Quick Emojis</h3>
            <div className="grid grid-cols-6 gap-1.5">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => handleSelect('7', em, em)}
                  className="skin-key flex min-h-[44px] items-center justify-center rounded-lg border text-lg transition-transform active:scale-[0.92]"
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold skin-text-secondary">Quick Symbols</h3>
            <div className="grid grid-cols-6 gap-1.5">
              {QUICK_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => handleSelect('sep', sym, sym)}
                  className="skin-key flex min-h-[42px] items-center justify-center rounded-lg border font-mono text-sm font-semibold transition-transform active:scale-[0.92]"
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {methodId === 'invisible' && (
        <div className="skin-inset rounded-xl border p-3.5 text-xs leading-relaxed skin-text-muted">
          <p className="font-semibold skin-text-secondary">How to share in WhatsApp / SMS</p>
          <p className="mt-1">
            Add a normal cover message (like <strong className="skin-text-secondary">&ldquo;See you at 5!&rdquo;</strong>), encode, and copy. When someone pastes that normal-looking message back here in Decode mode, the hidden message pops right out.
          </p>
        </div>
      )}

      {methodId === 'aes' && (
        <div className="skin-inset rounded-xl border p-3.5 text-xs leading-relaxed skin-text-muted">
          <p className="font-semibold skin-text-secondary">Keep your secret key private</p>
          <p className="mt-1">
            AES-256 uses a fresh random salt and IV every time, so encrypting the same message twice creates different codes. Share the secret key separately—it is never saved in history.
          </p>
        </div>
      )}
    </div>
  );
}
