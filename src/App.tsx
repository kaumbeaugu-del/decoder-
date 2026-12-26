import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  Eraser,
  Grid3X3,
  History,
  KeyRound,
  Share2,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {
  type DecoderMode,
  type HistoryEntry,
  KEYPAD_KEYS,
  SAMPLE_DECODE_INPUT,
  SAMPLE_ENCODE_INPUT,
  looksLikeCode,
  playKeypadTone,
  translate,
  triggerHaptic,
} from './lib/decoder';
import {KeypadPanel} from './components/KeypadPanel';
import {ReferenceChart} from './components/ReferenceChart';
import {HistoryPanel} from './components/HistoryPanel';
import {InstallModal} from './components/InstallModal';
import {usePWAInstall} from './hooks/usePWAInstall';
import {useOnlineStatus} from './hooks/useOnlineStatus';

const HISTORY_KEY = 'my_decoder_history_v1';
const SOUND_KEY = 'my_decoder_sound_v1';
const MAX_HISTORY = 50;

type ActiveTab = 'decoder' | 'chart' | 'history';
type SideTab = 'chart' | 'history';

function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getInitialMode(): DecoderMode {
  if (typeof window === 'undefined') return 'decode';
  const param = new URLSearchParams(window.location.search).get('mode');
  return param === 'encode' ? 'encode' : 'decode';
}

export default function App() {
  const [mode, setMode] = useState<DecoderMode>(() => getInitialMode());
  const [input, setInput] = useState<string>(() =>
    getInitialMode() === 'encode' ? SAMPLE_ENCODE_INPUT : SAMPLE_DECODE_INPUT,
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(SOUND_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [showKeypad, setShowKeypad] = useState<boolean>(true);
  const [mobileTab, setMobileTab] = useState<ActiveTab>('decoder');
  const [sideTab, setSideTab] = useState<SideTab>('chart');
  const [copied, setCopied] = useState(false);
  const [sharedToast, setSharedToast] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota issues
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SOUND_KEY, String(soundEnabled));
    } catch {
      // Ignore storage issues
    }
  }, [soundEnabled]);

  const result = useMemo(() => translate(input, mode), [input, mode]);

  const activeToken = useMemo(() => {
    if (mode !== 'decode') return '';
    const parts = input.split(',');
    return parts[parts.length - 1]?.trim() ?? '';
  }, [input, mode]);

  const showModeHint = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return false;
    if (mode === 'decode' && !looksLikeCode(trimmed) && /[a-zA-Z]/.test(trimmed)) {
      return true;
    }
    if (mode === 'encode' && looksLikeCode(trimmed) && trimmed.includes(',')) {
      return true;
    }
    return false;
  }, [input, mode]);

  const saveToHistory = (entryInput: string, entryOutput: string, entryMode: DecoderMode) => {
    const cleanInput = entryInput.trim();
    if (!cleanInput || !entryOutput) return;

    setHistory((prev) => {
      const existing = prev.find(
        (item) =>
          item.mode === entryMode &&
          item.input.toUpperCase() === cleanInput.toUpperCase() &&
          item.output === entryOutput,
      );
      if (existing) {
        return [
          {...existing, createdAt: Date.now()},
          ...prev.filter((item) => item.id !== existing.id),
        ];
      }
      const next: HistoryEntry = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        mode: entryMode,
        input: cleanInput,
        output: entryOutput,
        createdAt: Date.now(),
        pinned: false,
      };
      return [next, ...prev].slice(0, MAX_HISTORY);
    });

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  };

  const handleSwitchMode = (nextMode: DecoderMode) => {
    if (nextMode === mode) return;
    playKeypadTone('action', soundEnabled);
    triggerHaptic(6);
    setMode(nextMode);
  };

  const handleSwap = () => {
    if (!result.output) return;
    playKeypadTone('action', soundEnabled);
    triggerHaptic(10);
    const nextMode: DecoderMode = mode === 'decode' ? 'encode' : 'decode';
    setInput(result.output);
    setMode(nextMode);
  };

  const handleClear = () => {
    playKeypadTone('back', soundEnabled);
    triggerHaptic(6);
    setInput('');
    textareaRef.current?.focus();
  };

  const handleLoadSample = () => {
    playKeypadTone('action', soundEnabled);
    setInput(mode === 'decode' ? SAMPLE_DECODE_INPUT : SAMPLE_ENCODE_INPUT);
  };

  const handleCopy = async () => {
    if (!result.output) return;
    try {
      await navigator.clipboard.writeText(result.output);
      playKeypadTone('action', soundEnabled);
      triggerHaptic(8);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback textarea selection if clipboard permission is unavailable
      const el = document.createElement('textarea');
      el.value = result.output;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      } finally {
        document.body.removeChild(el);
      }
    }
  };

  const handleShare = async () => {
    if (!result.output) return;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'my decoder',
          text: result.output,
        });
        setSharedToast(true);
        window.setTimeout(() => setSharedToast(false), 1500);
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopy();
  };

  const handleDigitTap = (digit: string) => {
    if (mode === 'encode') {
      setInput((prev) => `${prev}${digit}`);
      return;
    }

    const keyDef = KEYPAD_KEYS.find((k) => k.digit === digit);
    const maxLen = keyDef ? keyDef.letters.length : 3;

    setInput((prev) => {
      const trimmedEnd = prev.trimEnd();
      if (!trimmedEnd || trimmedEnd.endsWith(',')) {
        return `${trimmedEnd}${digit}`;
      }
      const parts = trimmedEnd.split(',');
      const last = parts[parts.length - 1].trim();
      if (last && last.split('').every((c) => c === digit)) {
        if (last.length < maxLen) {
          parts[parts.length - 1] = `${last}${digit}`;
          return parts.join(',');
        }
        // Wrap back to single tap if tapped past max letters for that digit
        parts[parts.length - 1] = digit;
        return parts.join(',');
      }
      return `${trimmedEnd},${digit}`;
    });
  };

  const handleSeparator = () => {
    setInput((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed || trimmed.endsWith(',')) return trimmed;
      return `${trimmed},`;
    });
  };

  const handleSpace = () => {
    if (mode === 'decode') {
      setInput((prev) => {
        const trimmed = prev.trimEnd();
        if (!trimmed) return '0';
        if (trimmed.endsWith(',')) return `${trimmed}0,`;
        return `${trimmed},0,`;
      });
    } else {
      setInput((prev) => `${prev} `);
    }
  };

  const handleBackspace = () => {
    setInput((prev) => prev.slice(0, -1));
  };

  const handleChartInsert = (code: string, letter: string) => {
    if (mode === 'decode') {
      setInput((prev) => {
        const trimmed = prev.trimEnd();
        if (!trimmed || trimmed.endsWith(',')) return `${trimmed}${code}`;
        return `${trimmed},${code}`;
      });
    } else {
      setInput((prev) => `${prev}${letter}`);
    }
    setMobileTab('decoder');
  };

  const handlePrimaryAction = () => {
    if (!input.trim()) return;
    playKeypadTone('action', soundEnabled);
    triggerHaptic(10);
    saveToHistory(input, result.output, mode);
  };

  const handleLoadHistory = (entry: HistoryEntry) => {
    playKeypadTone('action', soundEnabled);
    setMode(entry.mode);
    setInput(entry.input);
    setMobileTab('decoder');
  };

  const handleTogglePin = (id: string) => {
    setHistory((prev) =>
      prev.map((item) => (item.id === id ? {...item, pinned: !item.pinned} : item)),
    );
  };

  const handleDeleteEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="min-h-screen bg-[#0c1729] text-slate-100 flex flex-col">
      {/* Top Bar Contract: clean single row, 3 zones */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0c1729]/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand icon + title */}
          <button
            type="button"
            onClick={() => setMobileTab('decoder')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:rounded-lg"
          >
            <img
              src="/pwa-192x192.png"
              alt=""
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg border border-slate-700/70 object-cover sm:h-9 sm:w-9"
            />
            <span className="text-base font-bold tracking-tight text-white sm:text-lg">
              my decoder
            </span>
          </button>

          {/* Zone 2: Desktop concise nav links */}
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <button
              type="button"
              onClick={() => setMobileTab('decoder')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                mobileTab === 'decoder'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Decoder
            </button>
            <button
              type="button"
              onClick={() => setSideTab('chart')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                sideTab === 'chart'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Keypad Chart
            </button>
            <button
              type="button"
              onClick={() => setSideTab('history')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                sideTab === 'history'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              History ({history.length})
            </button>
          </nav>

          {/* Zone 3: Single primary action (Install App) + subtle sound toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              aria-label={soundEnabled ? 'Mute keypad sound' : 'Enable keypad sound'}
              title={soundEnabled ? 'Sound on' : 'Sound off'}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.97] whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>Install App</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pt-8 md:pb-12">
        {/* Offline notice when disconnected */}
        {!isOnline && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-200">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
            <span>You are offline. All decoding and saved history continue to work locally.</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Decoder / Encoder Column */}
          <section
            className={`lg:col-span-7 ${
              mobileTab === 'decoder' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="rounded-2xl border border-slate-800/90 bg-[#111d33] p-4 shadow-xl shadow-black/25 sm:p-6">
              {/* Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className="grid grid-cols-2 rounded-xl bg-[#08111f] p-1 w-full sm:w-auto"
                  role="tablist"
                  aria-label="Translation mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'decode'}
                    onClick={() => handleSwitchMode('decode')}
                    className={`min-h-[42px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                      mode === 'decode'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Decode · Num → Text
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'encode'}
                    onClick={() => handleSwitchMode('encode')}
                    className={`min-h-[42px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                      mode === 'encode'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Encode · Text → Num
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="min-h-[36px] text-xs font-medium text-slate-400 underline-offset-4 transition-colors hover:text-amber-300 hover:underline whitespace-nowrap shrink-0"
                >
                  Try sample
                </button>
              </div>

              {/* Input Box */}
              <div className="mt-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="cipher-input"
                    className="text-xs font-medium text-slate-400"
                  >
                    {mode === 'decode'
                      ? 'Number codes (comma-separated, 0 for space)'
                      : 'English text (letters A–Z and spaces)'}
                  </label>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {input.length} chars
                  </span>
                </div>

                <textarea
                  ref={textareaRef}
                  id="cipher-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={2}
                  spellCheck={false}
                  autoCapitalize={mode === 'encode' ? 'characters' : 'off'}
                  inputMode={mode === 'decode' ? 'text' : 'text'}
                  placeholder={
                    mode === 'decode'
                      ? 'e.g. 44,33,555,555,666'
                      : 'e.g. HELLO WORLD'
                  }
                  className="w-full resize-none rounded-xl border border-slate-700/70 bg-[#08111f] px-4 py-3.5 font-mono text-base leading-relaxed text-white placeholder:text-slate-600 focus:border-amber-500 focus:outline-none sm:text-lg"
                />

                {showModeHint && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-slate-800/70 px-3 py-2 text-xs text-slate-300">
                    <span>
                      {mode === 'decode'
                        ? 'That looks like plain text. Switch to Encode?'
                        : 'That looks like keypad numbers. Switch to Decode?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode(mode === 'decode' ? 'encode' : 'decode')}
                      className="font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
                    >
                      Switch
                    </button>
                  </div>
                )}
              </div>

              {/* Action Buttons Row */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  disabled={!input.trim()}
                  className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-40 sm:flex-none sm:px-6 ${
                    mode === 'decode'
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  }`}
                >
                  <KeyRound className="h-4 w-4" />
                  <span>
                    {savedNotice
                      ? 'Saved to history'
                      : mode === 'decode'
                        ? 'Decode & Save'
                        : 'Encode & Save'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSwap}
                  disabled={!result.output}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/70 px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 sm:text-sm"
                  aria-label="Swap output to input and flip mode"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  <span>Swap</span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!input}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/50 px-3.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 sm:text-sm"
                  aria-label="Clear input"
                >
                  <Eraser className="h-4 w-4" />
                  <span>Clear</span>
                </button>
              </div>

              {/* Output Screen */}
              <div className="mt-6 rounded-xl border border-slate-700/60 bg-[#08111f] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">
                    Result ·{' '}
                    <span
                      className={
                        mode === 'decode' ? 'text-amber-400' : 'text-emerald-400'
                      }
                    >
                      {mode === 'decode' ? 'Plain text' : 'Keypad code'}
                    </span>
                    {result.unknownCount > 0 && (
                      <span className="text-rose-400">
                        {' '}
                        · {result.unknownCount} unknown
                      </span>
                    )}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      disabled={!result.output}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-35 whitespace-nowrap shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShare()}
                      disabled={!result.output}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-35 whitespace-nowrap shrink-0"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{sharedToast ? 'Shared' : 'Share'}</span>
                    </button>
                  </div>
                </div>

                <div
                  className={`mt-3 min-h-[3.25rem] break-words font-mono text-xl font-semibold tracking-wide leading-relaxed sm:text-2xl ${
                    result.output
                      ? mode === 'decode'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                      : 'text-slate-600'
                  }`}
                  aria-live="polite"
                >
                  {result.output || (mode === 'decode' ? 'Enter codes above…' : 'Enter text above…')}
                </div>

                {/* Token-by-token breakdown */}
                {result.tokens.length > 0 && result.tokens.length <= 40 && (
                  <div className="mt-4 border-t border-slate-800/90 pt-3">
                    <div className="flex flex-wrap gap-x-2 gap-y-2">
                      {result.tokens.map((tok, idx) => (
                        <div
                          key={`${tok.source}-${idx}`}
                          className={`flex flex-col items-center rounded-lg px-2 py-1 font-mono text-xs tabular-nums ${
                            tok.unknown
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-slate-900/90 text-slate-300'
                          }`}
                        >
                          <span className="text-[11px] text-slate-500">
                            {tok.source === ' ' ? '␣' : tok.source}
                          </span>
                          <span
                            className={`font-semibold ${
                              tok.unknown
                                ? 'text-rose-300'
                                : mode === 'decode'
                                  ? 'text-amber-300'
                                  : 'text-emerald-300'
                            }`}
                          >
                            {tok.output === ' ' ? '␣' : tok.output}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Keypad */}
              <div className="mt-5 border-t border-slate-800/80 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    Touch Keypad
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowKeypad((v) => !v)}
                    className="min-h-[32px] px-2 text-xs font-medium text-slate-400 hover:text-slate-100 whitespace-nowrap shrink-0"
                  >
                    {showKeypad ? 'Hide keypad' : 'Show keypad'}
                  </button>
                </div>

                {showKeypad && (
                  <KeypadPanel
                    mode={mode}
                    soundEnabled={soundEnabled}
                    onDigitTap={handleDigitTap}
                    onSeparator={handleSeparator}
                    onSpace={handleSpace}
                    onBackspace={handleBackspace}
                    onSubmit={handlePrimaryAction}
                    activeToken={activeToken}
                  />
                )}
              </div>
            </div>
          </section>

          {/* Side Column (Desktop) / Dedicated Tabs (Mobile) */}
          <aside
            className={`lg:col-span-5 ${
              mobileTab === 'chart' || mobileTab === 'history'
                ? 'block'
                : 'hidden lg:block'
            }`}
          >
            <div className="rounded-2xl border border-slate-800/90 bg-[#111d33] p-4 shadow-xl shadow-black/20 sm:p-6">
              {/* Desktop side panel switcher */}
              <div className="mb-5 hidden grid-cols-2 rounded-xl bg-[#08111f] p-1 lg:grid">
                <button
                  type="button"
                  onClick={() => setSideTab('chart')}
                  className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    sideTab === 'chart'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Grid3X3 className="h-4 w-4" />
                  <span>Keypad Chart</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSideTab('history')}
                  className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    sideTab === 'history'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <History className="h-4 w-4" />
                  <span>History ({history.length})</span>
                </button>
              </div>

              {/* Render chart or history based on active view */}
              <div className={mobileTab === 'chart' ? 'block lg:hidden' : 'hidden'}>
                <ReferenceChart
                  mode={mode}
                  soundEnabled={soundEnabled}
                  onInsert={handleChartInsert}
                />
              </div>

              <div className={mobileTab === 'history' ? 'block lg:hidden' : 'hidden'}>
                <HistoryPanel
                  entries={history}
                  onLoad={handleLoadHistory}
                  onTogglePin={handleTogglePin}
                  onDelete={handleDeleteEntry}
                  onClearAll={handleClearHistory}
                />
              </div>

              <div className="hidden lg:block">
                {sideTab === 'chart' ? (
                  <ReferenceChart
                    mode={mode}
                    soundEnabled={soundEnabled}
                    onInsert={handleChartInsert}
                  />
                ) : (
                  <HistoryPanel
                    entries={history}
                    onLoad={handleLoadHistory}
                    onTogglePin={handleTogglePin}
                    onDelete={handleDeleteEntry}
                    onClearAll={handleClearHistory}
                  />
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (under 15% sticky height cap together with top bar) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800/90 bg-[#0c1729]/95 backdrop-blur-md pb-safe lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-3 items-center">
          <button
            type="button"
            onClick={() => setMobileTab('decoder')}
            className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
              mobileTab === 'decoder' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="h-5 w-5" />
            <span className="text-[11px] font-medium">Decode</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('chart')}
            className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
              mobileTab === 'chart' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Grid3X3 className="h-5 w-5" />
            <span className="text-[11px] font-medium">Chart</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('history')}
            className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
              mobileTab === 'history' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="h-5 w-5" />
            <span className="text-[11px] font-medium">
              History{history.length > 0 ? ` (${history.length})` : ''}
            </span>
          </button>
        </div>
      </nav>

      {/* Install & Icon Download Modal */}
      <InstallModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstall={install}
      />
    </div>
  );
}
