export type DecoderMode = 'decode' | 'encode';

export interface TokenBreakdown {
  source: string;
  output: string;
  unknown: boolean;
}

export interface TranslationResult {
  output: string;
  tokens: TokenBreakdown[];
  unknownCount: number;
}

export interface HistoryEntry {
  id: string;
  mode: DecoderMode;
  input: string;
  output: string;
  createdAt: number;
  pinned: boolean;
}

export interface KeypadKey {
  digit: string;
  letters: string[];
  codes: string[];
}

// Exact dictionary matching my_decoder_v.1.0__5c6fbbf6.py
export const NUM_TO_ENG: Record<string, string> = {
  '2': 'A',
  '22': 'B',
  '222': 'C',
  '3': 'D',
  '33': 'E',
  '333': 'F',
  '4': 'G',
  '44': 'H',
  '444': 'I',
  '5': 'J',
  '55': 'K',
  '555': 'L',
  '6': 'M',
  '66': 'N',
  '666': 'O',
  '7': 'P',
  '77': 'Q',
  '777': 'R',
  '7777': 'S',
  '8': 'T',
  '88': 'U',
  '888': 'V',
  '9': 'W',
  '99': 'X',
  '999': 'Y',
  '9999': 'Z',
  '0': ' ',
};

export const ENG_TO_NUM: Record<string, string> = Object.fromEntries(
  Object.entries(NUM_TO_ENG).map(([code, char]) => [char, code]),
);

export const KEYPAD_KEYS: KeypadKey[] = [
  {digit: '2', letters: ['A', 'B', 'C'], codes: ['2', '22', '222']},
  {digit: '3', letters: ['D', 'E', 'F'], codes: ['3', '33', '333']},
  {digit: '4', letters: ['G', 'H', 'I'], codes: ['4', '44', '444']},
  {digit: '5', letters: ['J', 'K', 'L'], codes: ['5', '55', '555']},
  {digit: '6', letters: ['M', 'N', 'O'], codes: ['6', '66', '666']},
  {digit: '7', letters: ['P', 'Q', 'R', 'S'], codes: ['7', '77', '777', '7777']},
  {digit: '8', letters: ['T', 'U', 'V'], codes: ['8', '88', '888']},
  {digit: '9', letters: ['W', 'X', 'Y', 'Z'], codes: ['9', '99', '999', '9999']},
];

export const SAMPLE_DECODE_INPUT = '44,33,555,555,666,0,9,666,777,555,3';
export const SAMPLE_ENCODE_INPUT = 'MY DECODER';

export function decodeNumbers(rawInput: string): TranslationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {output: '', tokens: [], unknownCount: 0};
  }

  const rawTokens = trimmed.split(',');
  const tokens: TokenBreakdown[] = [];
  let unknownCount = 0;

  for (const part of rawTokens) {
    const clean = part.trim();
    if (!clean && rawTokens.length > 1) {
      tokens.push({source: '∅', output: '?', unknown: true});
      unknownCount += 1;
      continue;
    }
    const mapped = NUM_TO_ENG[clean];
    if (mapped === undefined) {
      tokens.push({source: clean, output: '?', unknown: true});
      unknownCount += 1;
    } else {
      tokens.push({source: clean, output: mapped, unknown: false});
    }
  }

  return {
    output: tokens.map((t) => t.output).join(''),
    tokens,
    unknownCount,
  };
}

export function encodeText(rawInput: string): TranslationResult {
  const normalized = rawInput.trim().toUpperCase();
  if (!normalized) {
    return {output: '', tokens: [], unknownCount: 0};
  }

  const tokens: TokenBreakdown[] = [];
  let unknownCount = 0;

  for (const char of normalized) {
    const mapped = ENG_TO_NUM[char];
    if (mapped === undefined) {
      tokens.push({source: char, output: '?', unknown: true});
      unknownCount += 1;
    } else {
      tokens.push({source: char, output: mapped, unknown: false});
    }
  }

  return {
    output: tokens.map((t) => t.output).join(','),
    tokens,
    unknownCount,
  };
}

export function translate(input: string, mode: DecoderMode): TranslationResult {
  return mode === 'decode' ? decodeNumbers(input) : encodeText(input);
}

/**
 * Checks whether the input string looks more like comma-separated keypad codes
 * than plain English text (used only for optional smart hints, never overriding user choice).
 */
export function looksLikeCode(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  return /^[02-9,\s]+$/.test(trimmed);
}

// Gentle synthesized tactile click tone (optional, toggleable by user)
let audioCtx: AudioContext | null = null;

export function playKeypadTone(digit: string, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const baseFreqs: Record<string, number> = {
      '2': 392,
      '3': 440,
      '4': 494,
      '5': 523,
      '6': 587,
      '7': 659,
      '8': 698,
      '9': 784,
      '0': 330,
      sep: 620,
      back: 260,
      action: 520,
    };

    const freq = baseFreqs[digit] ?? 440;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, audioCtx.currentTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.075);
  } catch {
    // Ignore audio context errors silently on restricted browsers
  }
}

export function triggerHaptic(durationMs = 8): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignore if vibration is blocked
    }
  }
}
