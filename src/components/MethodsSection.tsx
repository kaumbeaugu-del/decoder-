import {Check, Layers} from 'lucide-react';
import {CIPHER_METHODS} from '../lib/ciphers';
import type {CipherMethodId} from '../lib/decoder';
import type {Translations} from '../lib/i18n';

interface MethodsSectionProps {
  activeMethod: CipherMethodId;
  t: Translations;
  onChooseMethod: (methodId: CipherMethodId) => void;
}

const SIMPLE_DETAILS: Record<
  CipherMethodId,
  {bestFor: string; simpleHow: string; exampleOut: string}
> = {
  t9: {
    bestFor: 'Classic phone keypad codes',
    simpleHow:
      'Turns A–Z into repeated digits (2=A, 44=H). Now also handles numbers (#0–#9), symbols (exc = !), and emojis (u1f510).',
    exampleOut: '44,33,555,555,666,0,#1',
  },
  emoji: {
    bestFor: 'Fun chat codes on WhatsApp / SMS',
    simpleHow:
      'Converts every letter, number, symbol, and emoji into a row of copy-safe emojis. Paste the emojis back to read the text.',
    exampleOut: '😀😁😂🤣😃😄😅',
  },
  aes: {
    bestFor: 'Private secrets with a password',
    simpleHow:
      'Locks your message with real AES-256 encryption using a secret key you choose. Nobody can read it without that exact key.',
    exampleOut: 'ENC2:k8fQ3pL9mN...',
  },
  invisible: {
    bestFor: 'Hiding text inside a normal message',
    simpleHow:
      'Packs your secret message into invisible characters hidden inside a normal sentence like "See you at 5!".',
    exampleOut: 'See you at 5! [hidden inside]',
  },
  morse: {
    bestFor: 'Classic dot-dash messages',
    simpleHow:
      'Uses dots and dashes for letters, numbers, and punctuation—and adds [U+HEX] tags so emojis are never lost.',
    exampleOut: '... --- ... / ..--- ----- ..--- -....',
  },
  binhex: {
    bestFor: 'Compact Hex or 0/1 Binary codes',
    simpleHow:
      'Converts any message (letters, numbers, symbols, emojis) into exact computer Hex (48 69) or Binary (01001000).',
    exampleOut: '48 69 21 20 f0 9f 98 8e',
  },
  shift: {
    bestFor: 'Quick scrambled codes with optional key',
    simpleHow:
      'Shifts every byte of your message using an optional key and turns it into a short shareable code starting with SHF1:.',
    exampleOut: 'SHF1:a7B2kL9x...',
  },
  base64: {
    bestFor: 'Fast compact text encoding',
    simpleHow:
      'Turns any text, number, symbol, or emoji into short URL-safe letters and numbers, with optional reverse scramble.',
    exampleOut: 'B64R:==wM3kTN...',
  },
};

export function MethodsSection({
  activeMethod,
  t,
  onChooseMethod,
}: MethodsSectionProps) {
  return (
    <section className="rounded-2xl border skin-surface p-4 shadow-xl shadow-black/15 sm:p-6">
      <div className="mb-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Layers className="h-5 w-5 skin-decode-text" />
          {t.methods}
        </h2>
        <p className="mt-1 text-xs leading-relaxed skin-text-muted">
          Choose how you want to encode or decode your message. Every method supports letters, numbers, special symbols, and emojis.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CIPHER_METHODS.map((method) => {
          const isSelected = method.id === activeMethod;
          const detail = SIMPLE_DETAILS[method.id];

          return (
            <div
              key={method.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                isSelected ? 'skin-decode-soft' : 'skin-inset'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold">{method.name}</h3>
                    <p className="mt-0.5 text-[11px] skin-text-muted">{detail.bestFor}</p>
                  </div>
                  {isSelected && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold skin-decode-text whitespace-nowrap">
                      <Check className="h-3.5 w-3.5" />
                      {t.activeMethod}
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed skin-text-secondary">
                  {detail.simpleHow}
                </p>

                <div className="mt-3 rounded-lg border skin-divider px-2.5 py-2 font-mono text-[11px] skin-text-muted truncate">
                  {detail.exampleOut}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onChooseMethod(method.id)}
                className={`mt-3 min-h-[42px] w-full rounded-xl text-xs font-semibold transition-transform active:scale-[0.98] ${
                  isSelected ? 'skin-btn-decode' : 'skin-key border'
                }`}
              >
                {isSelected ? t.activeMethod : t.useMethod}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
