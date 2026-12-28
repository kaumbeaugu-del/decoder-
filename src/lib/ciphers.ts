import {
  type CipherMethodId,
  type DecoderMode,
  type TokenBreakdown,
  type TranslationResult,
  ENG_TO_NUM,
  NUM_TO_ENG,
} from './decoder';

export interface CipherMethodMeta {
  id: CipherMethodId;
  name: string;
  shortName: string;
  description: string;
  requiresKey?: boolean;
  optionalKey?: boolean;
  supportsCover?: boolean;
  supportsBinHex?: boolean;
  sampleEncode: string;
  sampleDecode: string;
}

export const CIPHER_METHODS: CipherMethodMeta[] = [
  {
    id: 't9',
    name: 'Multi-Tap T9+',
    shortName: 'T9+',
    description:
      'Original phone-keypad code, upgraded to support digits (#0–#9), punctuation symbols, and emojis losslessly.',
    sampleEncode: 'MY DECODER 2026! 🔐',
    sampleDecode: '6,999,0,3,33,222,666,3,33,777,0,#2,#0,#2,#6,exc,0,u1f510',
  },
  {
    id: 'emoji',
    name: 'Emoji Cipher',
    shortName: 'Emoji',
    description:
      'Turns any message—numbers, symbols, languages, and emojis—into a string of 100% copy-safe emojis.',
    sampleEncode: 'Meet at 9pm! 🔥',
    sampleDecode: '', // computed lazily below
  },
  {
    id: 'aes',
    name: 'AES-256-GCM',
    shortName: 'AES-256',
    description:
      'Strong password-locked encryption using Web Crypto (PBKDF2 SHA-256 + random salt & IV). Supports everything.',
    requiresKey: true,
    sampleEncode: 'PIN 4829 · Meet @ 7pm 🔒',
    sampleDecode: '',
  },
  {
    id: 'invisible',
    name: 'Invisible Text',
    shortName: 'Hidden',
    description:
      'Hides your secret message (including numbers & emojis) as invisible characters inside a normal cover message.',
    supportsCover: true,
    sampleEncode: 'Code 7742 😉',
    sampleDecode: '',
  },
  {
    id: 'morse',
    name: 'Extended Morse',
    shortName: 'Morse',
    description:
      'Classic dots and dashes for letters, numbers, and punctuation—plus [U+HEX] tags so emojis survive untouched.',
    sampleEncode: 'SOS 2026! 🚀',
    sampleDecode: '... --- ... / ..--- ----- ..--- -.... -.-.-- / [U+1F680]',
  },
  {
    id: 'binhex',
    name: 'Binary / Hex',
    shortName: 'Bin/Hex',
    description:
      'Exact UTF-8 byte armor in compact Hexadecimal or classic 8-bit Binary. Handles numbers, symbols, and emojis.',
    supportsBinHex: true,
    sampleEncode: 'Hi! 123 😎',
    sampleDecode: '48 69 21 20 31 32 33 20 f0 9f 98 8e',
  },
  {
    id: 'shift',
    name: 'Secret Shift',
    shortName: 'Shift',
    description:
      'Keyed byte-shift scramble producing a compact shareable string. Use the same secret key to unlock.',
    optionalKey: true,
    sampleEncode: 'Secret #99 ✨',
    sampleDecode: '',
  },
  {
    id: 'base64',
    name: 'Base64 Scramble',
    shortName: 'Base64',
    description:
      'Compact URL-safe Base64 encoding (with optional reversed scramble) for fast SMS and WhatsApp pasting.',
    sampleEncode: 'Order #42 ready! ✅',
    sampleDecode: '',
  },
];

export function getCipherMeta(id: CipherMethodId): CipherMethodMeta {
  return CIPHER_METHODS.find((m) => m.id === id) ?? CIPHER_METHODS[0];
}

// ============================================================================
// 1. MULTI-TAP T9+ (100% compatible with original A-Z & 0 space, plus lossless
//    digits #0-#9, common symbols, newlines, and u<hex> Unicode/emojis)
// ============================================================================

export const T9_SYMBOLS: Record<string, string> = {
  dot: '.',
  com: ',',
  exc: '!',
  qst: '?',
  at: '@',
  hsh: '#',
  dlr: '$',
  pct: '%',
  amp: '&',
  ast: '*',
  lpr: '(',
  rpr: ')',
  mns: '-',
  und: '_',
  pls: '+',
  eq: '=',
  col: ':',
  scl: ';',
  apo: "'",
  quo: '"',
  slh: '/',
  bsl: '\\',
  lt: '<',
  gt: '>',
  til: '~',
  crt: '^',
  pip: '|',
  lbr: '{',
  rbr: '}',
  lbk: '[',
  rbk: ']',
  grv: '`',
  nl: '\n',
};

const CHAR_TO_T9_SYMBOL: Record<string, string> = Object.fromEntries(
  Object.entries(T9_SYMBOLS).map(([k, v]) => [v, k]),
);

export const T9_SYMBOL_REFERENCE: {code: string; char: string; label: string}[] = [
  {code: 'dot', char: '.', label: 'Period'},
  {code: 'com', char: ',', label: 'Comma'},
  {code: 'exc', char: '!', label: 'Exclaim'},
  {code: 'qst', char: '?', label: 'Question'},
  {code: 'at', char: '@', label: 'At'},
  {code: 'hsh', char: '#', label: 'Hash'},
  {code: 'dlr', char: '$', label: 'Dollar'},
  {code: 'pct', char: '%', label: 'Percent'},
  {code: 'amp', char: '&', label: 'And'},
  {code: 'ast', char: '*', label: 'Star'},
  {code: 'mns', char: '-', label: 'Dash'},
  {code: 'pls', char: '+', label: 'Plus'},
  {code: 'eq', char: '=', label: 'Equals'},
  {code: 'col', char: ':', label: 'Colon'},
  {code: 'slh', char: '/', label: 'Slash'},
  {code: 'lpr', char: '(', label: 'Open ('},
  {code: 'rpr', char: ')', label: 'Close )'},
  {code: 'apo', char: "'", label: 'Quote'},
];

function encodeT9Plus(rawInput: string): TranslationResult {
  const input = rawInput.trim();
  if (!input) return {output: '', tokens: [], unknownCount: 0};

  const tokens: TokenBreakdown[] = [];
  for (const ch of Array.from(input)) {
    const upper = ch.toUpperCase();
    if (ENG_TO_NUM[upper] !== undefined) {
      tokens.push({source: ch, output: ENG_TO_NUM[upper], unknown: false});
    } else if (/^[0-9]$/.test(ch)) {
      tokens.push({source: ch, output: `#${ch}`, unknown: false});
    } else if (CHAR_TO_T9_SYMBOL[ch] !== undefined) {
      tokens.push({source: ch, output: CHAR_TO_T9_SYMBOL[ch], unknown: false});
    } else {
      const cp = ch.codePointAt(0);
      if (cp !== undefined) {
        tokens.push({
          source: ch,
          output: `u${cp.toString(16)}`,
          unknown: false,
        });
      } else {
        tokens.push({source: ch, output: '?', unknown: true});
      }
    }
  }

  return {
    output: tokens.map((t) => t.output).join(','),
    tokens,
    unknownCount: tokens.filter((t) => t.unknown).length,
  };
}

function decodeT9Plus(rawInput: string): TranslationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return {output: '', tokens: [], unknownCount: 0};

  const parts = trimmed.split(',');
  const tokens: TokenBreakdown[] = [];
  let unknownCount = 0;

  for (const part of parts) {
    const tok = part.trim();
    const low = tok.toLowerCase();

    if (!tok) {
      tokens.push({source: '∅', output: '?', unknown: true});
      unknownCount += 1;
    } else if (NUM_TO_ENG[tok] !== undefined) {
      tokens.push({source: tok, output: NUM_TO_ENG[tok], unknown: false});
    } else if (/^#[0-9]$/.test(tok)) {
      tokens.push({source: tok, output: tok[1], unknown: false});
    } else if (T9_SYMBOLS[low] !== undefined) {
      tokens.push({source: tok, output: T9_SYMBOLS[low], unknown: false});
    } else if (/^u[0-9a-f]{1,6}$/i.test(tok)) {
      const cp = parseInt(tok.slice(1), 16);
      try {
        const ch = String.fromCodePoint(cp);
        tokens.push({source: tok, output: ch, unknown: false});
      } catch {
        tokens.push({source: tok, output: '?', unknown: true});
        unknownCount += 1;
      }
    } else {
      tokens.push({source: tok, output: '?', unknown: true});
      unknownCount += 1;
    }
  }

  return {
    output: tokens.map((t) => t.output).join(''),
    tokens,
    unknownCount,
  };
}

// ============================================================================
// 2. EMOJI CIPHER (256 strictly unique single-codepoint emojis -> UTF-8 bytes)
// ============================================================================

export const EMOJI_ALPHABET: string[] = Array.from(
  // 256 distinct single-codepoint emojis (no ZWJ, no FE0F, no skin modifiers)
  '😀😁😂🤣😃😄😅😆😉😊😋😎😍😘🥰😗' + // 00-0F (16)
    '😙😚☺🙂🤗🤩🤔🤨😐😑😶🙄😏😣😥😮' + // 10-1F (16) — wait, ☺ is U+263A (1 cp)
    '🤐😯😪😫🥱😴😌😛😜😝🤤😒😓😔😕🙃' + // 20-2F (16)
    '🤑😲🙁😖😞😟😤😢😭😦😧😨😩🤯😬😰' + // 30-3F (16)
    '😱🥵🥶😳🤪😵😡😠🤬😷🤒🤕🤢🤮🤧😇' + // 40-4F (16)
    '🥳🥺🤠🤡🤥🤫🤭🧐🤓😈👿👹👺💀👻👽' + // 50-5F (16)
    '👾🤖💩😺😸😹😻😼😽🙀😿😾🙈🙉🙊🐶' + // 60-6F (16)
    '🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧' + // 70-7F (16)
    '🐦🐤🐣🐥🦆🦅🦉🦇🐺🐗🐴🦄🐝🐛🦋🐌' + // 80-8F (16)
    '🐞🐜🦟🦗🐢🐍🦎🦖🦕🐙🦑🦐🦞🦀🐡🐠' + // 90-9F (16)
    '🐟🐬🐳🐋🦈🐊🐅🐆🦓🦍🦧🐘🦛🦏🐪🐫' + // A0-AF (16)
    '🦒🦘🐃🐂🐄🐎🐖🐏🐑🦙🐐🦌🐕🐩🐓🦃' + // B0-BF (16)
    '🦚🦜🦢🦩🕊🐇🦝🦨🦡🦦🦥🐁🐀🐿🦔🍏' + // C0-CF (16)
    '🍎🍐🍊🍋🍌🍉🍇🍓🍈🍒🍑🥭🍍🥥🥝🍅' + // D0-DF (16)
    '🍆🥑🥦🥬🥒🌶🌽🥕🧄🧅🥔🍠🥐🥯🍞🥖' + // E0-EF (16)
    '🥨🧀🥚🍳🧈🥞🧇🥓🥩🍗🍖🦴🌭🍔🍟🍕', // F0-FF (16)
);

const EMOJI_TO_BYTE = new Map<string, number>();
EMOJI_ALPHABET.forEach((em, idx) => {
  EMOJI_TO_BYTE.set(em, idx);
});

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', {fatal: true});

function encodeEmoji(input: string): TranslationResult {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  const bytes = textEncoder.encode(input);
  const out = Array.from(bytes, (b) => EMOJI_ALPHABET[b]).join('');
  return {
    output: out,
    tokens:
      input.length <= 24
        ? Array.from(input).map((ch) => ({
            source: ch,
            output: Array.from(textEncoder.encode(ch), (b) => EMOJI_ALPHABET[b]).join(''),
            unknown: false,
          }))
        : [],
    unknownCount: 0,
  };
}

function decodeEmoji(input: string): TranslationResult {
  const cleaned = input.replace(/\s+/g, '');
  if (!cleaned) return {output: '', tokens: [], unknownCount: 0};
  const chars = Array.from(cleaned);
  const bytes: number[] = [];
  let unknownCount = 0;

  for (const ch of chars) {
    const byteVal = EMOJI_TO_BYTE.get(ch);
    if (byteVal === undefined) {
      unknownCount += 1;
    } else {
      bytes.push(byteVal);
    }
  }

  if (bytes.length === 0) {
    return {
      output: '',
      tokens: [],
      unknownCount,
      error: 'No valid Emoji Cipher symbols found.',
    };
  }

  try {
    const decoded = textDecoder.decode(new Uint8Array(bytes));
    return {output: decoded, tokens: [], unknownCount};
  } catch {
    return {
      output: '',
      tokens: [],
      unknownCount,
      error: 'Emoji sequence is incomplete or corrupted (make sure all emojis were copied).',
    };
  }
}

// ============================================================================
// BASE64 URL-SAFE HELPERS
// ============================================================================

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array<ArrayBuffer> {
  const normalized = str.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ============================================================================
// 3. AES-256-GCM SECRET KEY (Web Crypto PBKDF2 SHA-256 + Salt + IV)
// ============================================================================

async function deriveAesKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    {name: 'PBKDF2'},
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 120000,
      hash: 'SHA-256',
    },
    keyMaterial,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encodeAes(input: string, secretKey: string): Promise<TranslationResult> {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  if (!secretKey) {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Enter a secret key above to lock this message with AES-256.',
    };
  }
  const saltBuf = new ArrayBuffer(16);
  const salt = new Uint8Array(saltBuf);
  crypto.getRandomValues(salt);
  const ivBuf = new ArrayBuffer(12);
  const iv = new Uint8Array(ivBuf);
  crypto.getRandomValues(iv);

  const key = await deriveAesKey(secretKey, salt);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, textEncoder.encode(input)),
  );

  const combined = new Uint8Array(salt.length + iv.length + ciphertext.length);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(ciphertext, salt.length + iv.length);

  return {
    output: `ENC2:${bytesToBase64Url(combined)}`,
    tokens: [],
    unknownCount: 0,
  };
}

async function decodeAes(input: string, secretKey: string): Promise<TranslationResult> {
  const trimmed = input.trim();
  if (!trimmed) return {output: '', tokens: [], unknownCount: 0};
  if (!secretKey) {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Enter the secret key to decrypt this AES-256 message.',
    };
  }
  const payload = trimmed.startsWith('ENC2:') ? trimmed.slice(5) : trimmed;
  try {
    const combined = base64UrlToBytes(payload);
    if (combined.length < 29) {
      return {
        output: '',
        tokens: [],
        unknownCount: 0,
        error: 'Encrypted text is too short or incomplete.',
      };
    }
    const salt = new Uint8Array(combined.slice(0, 16).buffer);
    const iv = new Uint8Array(combined.slice(16, 28).buffer);
    const ciphertext = combined.slice(28);
    const key = await deriveAesKey(secretKey, salt);
    const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv}, key, ciphertext);
    return {
      output: textDecoder.decode(new Uint8Array(plain)),
      tokens: [],
      unknownCount: 0,
    };
  } catch {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Could not decrypt — wrong secret key or damaged message.',
    };
  }
}

// ============================================================================
// 4. INVISIBLE TEXT (Zero-Width Steganography with optional cover text)
// ============================================================================

const ZW_ZERO = '\u200B'; // Zero-width space
const ZW_ONE = '\u200C'; // Zero-width non-joiner
const ZW_MARK = '\u200D'; // Zero-width joiner framing marker

function encodeInvisible(input: string, coverMessage: string): TranslationResult {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  const bytes = textEncoder.encode(input);
  let bits = '';
  for (const b of bytes) {
    bits += b.toString(2).padStart(8, '0');
  }
  const hiddenPayload =
    ZW_MARK +
    Array.from(bits, (bit) => (bit === '1' ? ZW_ONE : ZW_ZERO)).join('') +
    ZW_MARK;

  const cover = coverMessage.trim();
  const output = cover ? `${cover}${hiddenPayload}` : hiddenPayload;
  return {
    output,
    tokens: [
      {source: `${input.length} chars`, output: `${bytes.length} hidden bytes`, unknown: false},
    ],
    unknownCount: 0,
  };
}

function decodeInvisible(input: string): TranslationResult {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  const start = input.indexOf(ZW_MARK);
  const end = start >= 0 ? input.indexOf(ZW_MARK, start + 1) : -1;

  const rawSlice =
    start >= 0 && end > start
      ? input.slice(start + 1, end)
      : Array.from(input)
          .filter((ch) => ch === ZW_ZERO || ch === ZW_ONE)
          .join('');

  if (!rawSlice) {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'No hidden invisible message found inside this text.',
    };
  }

  let bits = '';
  for (const ch of rawSlice) {
    if (ch === ZW_ZERO) bits += '0';
    else if (ch === ZW_ONE) bits += '1';
  }

  if (bits.length < 8) {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Hidden message is incomplete.',
    };
  }

  const byteCount = Math.floor(bits.length / 8);
  const bytes = new Uint8Array(byteCount);
  for (let i = 0; i < byteCount; i += 1) {
    bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  }

  try {
    return {
      output: textDecoder.decode(bytes),
      tokens: [],
      unknownCount: 0,
    };
  } catch {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Hidden invisible data was altered or cut off.',
    };
  }
}

// ============================================================================
// 5. EXTENDED MORSE CODE (A-Z, 0-9, punctuation, [U+HEX] for emojis/Unicode)
// ============================================================================

export const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
  ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
  '"': '.-..-.', '$': '...-..-', '@': '.--.-.',
};

const REVERSE_MORSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([k, v]) => [v, k]),
);

function encodeMorse(input: string): TranslationResult {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  const tokens: TokenBreakdown[] = [];
  const outParts: string[] = [];

  for (const ch of Array.from(input)) {
    if (ch === ' ') {
      outParts.push('/');
      tokens.push({source: '␣', output: '/', unknown: false});
    } else if (MORSE_MAP[ch.toUpperCase()] !== undefined) {
      const m = MORSE_MAP[ch.toUpperCase()];
      outParts.push(m);
      tokens.push({source: ch, output: m, unknown: false});
    } else {
      const cp = ch.codePointAt(0);
      const tag = cp !== undefined ? `[U+${cp.toString(16).toUpperCase()}]` : '?';
      outParts.push(tag);
      tokens.push({source: ch, output: tag, unknown: cp === undefined});
    }
  }

  return {
    output: outParts.join(' '),
    tokens,
    unknownCount: tokens.filter((t) => t.unknown).length,
  };
}

function decodeMorse(input: string): TranslationResult {
  const trimmed = input.trim();
  if (!trimmed) return {output: '', tokens: [], unknownCount: 0};

  const parts = trimmed.split(/\s+/);
  const tokens: TokenBreakdown[] = [];
  let unknownCount = 0;

  for (const tok of parts) {
    if (tok === '/' || tok === '|') {
      tokens.push({source: tok, output: ' ', unknown: false});
    } else if (REVERSE_MORSE[tok] !== undefined) {
      tokens.push({source: tok, output: REVERSE_MORSE[tok], unknown: false});
    } else if (/^\[U\+[0-9A-F]{1,6}\]$/i.test(tok)) {
      const cp = parseInt(tok.slice(3, -1), 16);
      try {
        tokens.push({source: tok, output: String.fromCodePoint(cp), unknown: false});
      } catch {
        tokens.push({source: tok, output: '?', unknown: true});
        unknownCount += 1;
      }
    } else {
      tokens.push({source: tok, output: '?', unknown: true});
      unknownCount += 1;
    }
  }

  return {
    output: tokens.map((t) => t.output).join(''),
    tokens,
    unknownCount,
  };
}

// ============================================================================
// 6. BINARY / HEX ARMOR (Lossless UTF-8 bytes)
// ============================================================================

function encodeBinHex(input: string, subMode: 'hex' | 'binary'): TranslationResult {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  const bytes = textEncoder.encode(input);
  const parts = Array.from(bytes, (b) =>
    subMode === 'binary' ? b.toString(2).padStart(8, '0') : b.toString(16).padStart(2, '0'),
  );
  return {
    output: parts.join(' '),
    tokens:
      bytes.length <= 32
        ? parts.map((p, i) => ({
            source: `0x${bytes[i].toString(16).padStart(2, '0')}`,
            output: p,
            unknown: false,
          }))
        : [],
    unknownCount: 0,
  };
}

function decodeBinHex(input: string, subMode: 'hex' | 'binary'): TranslationResult {
  const trimmed = input.trim();
  if (!trimmed) return {output: '', tokens: [], unknownCount: 0};

  const parts = trimmed.split(/\s+/);
  // Auto-detect binary vs hex cleanly even if user left toggle on the other option
  const isBinary =
    parts.every((p) => /^[01]+$/.test(p)) &&
    (subMode === 'binary' || parts.some((p) => p.length === 8));

  const bytes: number[] = [];
  if (isBinary) {
    const joined = parts.join('');
    if (!/^[01]+$/.test(joined) || joined.length % 8 !== 0) {
      return {
        output: '',
        tokens: [],
        unknownCount: 0,
        error: 'Binary must contain groups of 8 ones and zeros.',
      };
    }
    for (let i = 0; i < joined.length; i += 8) {
      bytes.push(parseInt(joined.slice(i, i + 8), 2));
    }
  } else {
    const compact = trimmed.replace(/[^0-9a-fA-F]/g, '');
    if (!compact || compact.length % 2 !== 0) {
      return {
        output: '',
        tokens: [],
        unknownCount: 0,
        error: 'Hexadecimal must contain pairs of 0–9 / A–F characters.',
      };
    }
    for (let i = 0; i < compact.length; i += 2) {
      bytes.push(parseInt(compact.slice(i, i + 2), 16));
    }
  }

  try {
    return {
      output: textDecoder.decode(new Uint8Array(bytes)),
      tokens: [],
      unknownCount: 0,
    };
  } catch {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Decoded bytes are not valid text.',
    };
  }
}

// ============================================================================
// 7. SECRET SYMBOL SHIFT (Keyed UTF-8 byte shift -> URL-safe Base64)
// ============================================================================

async function deriveShiftStream(secretKey: string, length: number): Promise<Uint8Array> {
  const effective = secretKey || 'my-decoder-default-shift';
  const stream = new Uint8Array(length);
  let offset = 0;
  let block = 0;
  while (offset < length) {
    const digest = new Uint8Array(
      await crypto.subtle.digest(
        'SHA-256',
        textEncoder.encode(`${effective}:${block}`),
      ),
    );
    const take = Math.min(digest.length, length - offset);
    stream.set(digest.subarray(0, take), offset);
    offset += take;
    block += 1;
  }
  return stream;
}

async function encodeShift(input: string, secretKey: string): Promise<TranslationResult> {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  const bytes = textEncoder.encode(input);
  const stream = await deriveShiftStream(secretKey, bytes.length);
  const shifted = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) {
    shifted[i] = (bytes[i] + stream[i]) & 0xff;
  }
  return {
    output: `SHF1:${bytesToBase64Url(shifted)}`,
    tokens: [],
    unknownCount: 0,
  };
}

async function decodeShift(input: string, secretKey: string): Promise<TranslationResult> {
  const trimmed = input.trim();
  if (!trimmed) return {output: '', tokens: [], unknownCount: 0};
  const payload = trimmed.startsWith('SHF1:') ? trimmed.slice(5) : trimmed;
  try {
    const shifted = base64UrlToBytes(payload);
    const stream = await deriveShiftStream(secretKey, shifted.length);
    const plain = new Uint8Array(shifted.length);
    for (let i = 0; i < shifted.length; i += 1) {
      plain[i] = (shifted[i] - stream[i] + 256) & 0xff;
    }
    return {
      output: textDecoder.decode(plain),
      tokens: [],
      unknownCount: 0,
    };
  } catch {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Wrong shift key or invalid SHF1 code.',
    };
  }
}

// ============================================================================
// 8. BASE64 URL-SAFE SCRAMBLE (Optional reversed mode for obfuscation)
// ============================================================================

function encodeBase64Scramble(input: string, scramble: boolean): TranslationResult {
  if (!input) return {output: '', tokens: [], unknownCount: 0};
  const b64 = bytesToBase64Url(textEncoder.encode(input));
  const out = scramble ? `B64R:${Array.from(b64).reverse().join('')}` : b64;
  return {output: out, tokens: [], unknownCount: 0};
}

function decodeBase64Scramble(input: string): TranslationResult {
  const trimmed = input.trim();
  if (!trimmed) return {output: '', tokens: [], unknownCount: 0};
  try {
    const isRev = trimmed.startsWith('B64R:');
    const raw = isRev ? Array.from(trimmed.slice(5)).reverse().join('') : trimmed;
    const bytes = base64UrlToBytes(raw);
    return {
      output: textDecoder.decode(bytes),
      tokens: [],
      unknownCount: 0,
    };
  } catch {
    return {
      output: '',
      tokens: [],
      unknownCount: 0,
      error: 'Invalid Base64 text.',
    };
  }
}

// ============================================================================
// UNIFIED TRANSLATE DISPATCHER + SMART FORMAT DETECTION
// ============================================================================

export interface TranslateOptions {
  secretKey?: string;
  coverMessage?: string;
  binHexMode?: 'hex' | 'binary';
  base64Scramble?: boolean;
}

export async function runCipher(
  methodId: CipherMethodId,
  mode: DecoderMode,
  input: string,
  options: TranslateOptions = {},
): Promise<TranslationResult> {
  switch (methodId) {
    case 't9':
      return mode === 'encode' ? encodeT9Plus(input) : decodeT9Plus(input);
    case 'emoji':
      return mode === 'encode' ? encodeEmoji(input) : decodeEmoji(input);
    case 'aes':
      return mode === 'encode'
        ? encodeAes(input, options.secretKey ?? '')
        : decodeAes(input, options.secretKey ?? '');
    case 'invisible':
      return mode === 'encode'
        ? encodeInvisible(input, options.coverMessage ?? '')
        : decodeInvisible(input);
    case 'morse':
      return mode === 'encode' ? encodeMorse(input) : decodeMorse(input);
    case 'binhex':
      return mode === 'encode'
        ? encodeBinHex(input, options.binHexMode ?? 'hex')
        : decodeBinHex(input, options.binHexMode ?? 'hex');
    case 'shift':
      return mode === 'encode'
        ? encodeShift(input, options.secretKey ?? '')
        : decodeShift(input, options.secretKey ?? '');
    case 'base64':
      return mode === 'encode'
        ? encodeBase64Scramble(input, options.base64Scramble ?? true)
        : decodeBase64Scramble(input);
  }
}

/**
 * Inspects pasted or shared text and detects if it matches one of the cipher formats
 * so quick-use from WhatsApp/SMS can jump straight to the right decoder.
 */
export function detectCipherFormat(text: string): CipherMethodId | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('ENC2:')) return 'aes';
  if (trimmed.startsWith('SHF1:')) return 'shift';
  if (trimmed.startsWith('B64R:')) return 'base64';
  if (text.includes(ZW_MARK) || text.includes(ZW_ZERO) || text.includes(ZW_ONE)) {
    return 'invisible';
  }
  const compact = trimmed.replace(/\s+/g, '');
  const chars = Array.from(compact);
  if (chars.length >= 2 && chars.every((c) => EMOJI_TO_BYTE.has(c))) {
    return 'emoji';
  }
  if (/^[.\-\/\s\[\]U+0-9A-Fa-f]+$/.test(trimmed) && (trimmed.includes('.') || trimmed.includes('-'))) {
    if (trimmed.split(/\s+/).some((t) => REVERSE_MORSE[t] !== undefined)) {
      return 'morse';
    }
  }
  if (/^([01]{8}\s*)+$/.test(trimmed) && trimmed.replace(/\s+/g, '').length >= 16) {
    return 'binhex';
  }
  if (/^([0-9a-fA-F]{2}\s+)+[0-9a-fA-F]{2}$/.test(trimmed)) {
    return 'binhex';
  }
  if (/^([02-9]+|#[0-9]|u[0-9a-f]{1,6}|[a-z]{2,3})(,([02-9]+|#[0-9]|u[0-9a-f]{1,6}|[a-z]{2,3}))+$/i.test(trimmed)) {
    return 't9';
  }
  return null;
}
