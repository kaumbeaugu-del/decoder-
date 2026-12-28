import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Grid3X3,
  History,
  KeyRound,
  List,
  Lock,
  PictureInPicture2,
  Settings,
  Share2,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {
  type CipherMethodId,
  type DecoderMode,
  type HistoryEntry,
  KEYPAD_KEYS,
  SAMPLE_DECODE_INPUT,
  type TranslationResult,
  looksLikeCode,
  playKeypadTone,
  triggerHaptic,
} from './lib/decoder';
import {
  CIPHER_METHODS,
  detectCipherFormat,
  getCipherMeta,
  runCipher,
} from './lib/ciphers';
import {
  SKIN_STORAGE_KEY,
  type SkinId,
  applySkin,
  loadSavedSkin,
} from './lib/skins';
import {
  DEFAULT_SECURITY_CONFIG,
  type SecurityConfig,
  clearSecurityConfig,
  loadSecurityConfig,
  saveSecurityConfig,
} from './lib/security';
import {
  type AppLanguage,
  I18N,
  LANG_STORAGE_KEY,
  loadSavedLanguage,
} from './lib/i18n';
import {KeypadPanel} from './components/KeypadPanel';
import {ReferenceChart} from './components/ReferenceChart';
import {HistoryPanel} from './components/HistoryPanel';
import {SettingsPanel} from './components/SettingsPanel';
import {LockScreen} from './components/LockScreen';
import {FloatingMiniWindow} from './components/FloatingMiniWindow';
import {InstallModal} from './components/InstallModal';
import {AppDrawer, type DrawerDestination} from './components/AppDrawer';
import {MethodsSection} from './components/MethodsSection';
import {GUIDE_DONE_KEY, OnboardingGuide} from './components/OnboardingGuide';
import {
  AboutPanel,
  ContactSupportPanel,
  UpdatePanel,
} from './components/SupportAboutPanels';
import {usePWAInstall} from './hooks/usePWAInstall';
import {useOnlineStatus} from './hooks/useOnlineStatus';

const APP_VERSION = 'v2.1';
const HISTORY_KEY = 'my_decoder_history_v1';
const SOUND_KEY = 'my_decoder_sound_v1';
const MAX_HISTORY = 80;

type MainTab =
  | 'decoder'
  | 'chart'
  | 'history'
  | 'settings'
  | 'methods'
  | 'update'
  | 'support'
  | 'about';

type SideTab = 'chart' | 'history' | 'settings' | 'methods' | 'update' | 'support' | 'about';

interface DocumentPiPWindow {
  document: Document;
  close: () => void;
}

interface DocumentPiPAPI {
  requestWindow: (opts?: {width?: number; height?: number}) => Promise<DocumentPiPWindow>;
}

function getDocPiP(): DocumentPiPAPI | null {
  if (typeof window === 'undefined') return null;
  const api = (window as unknown as {documentPictureInPicture?: DocumentPiPAPI})
    .documentPictureInPicture;
  return api && typeof api.requestWindow === 'function' ? api : null;
}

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

function hasCompletedGuide(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(GUIDE_DONE_KEY) === 'true';
  } catch {
    return false;
  }
}

function readInitialLaunchParams(): {
  mode: DecoderMode;
  methodId: CipherMethodId;
  input: string;
  sharedNotice: boolean;
} {
  if (typeof window === 'undefined') {
    return {mode: 'decode', methodId: 't9', input: SAMPLE_DECODE_INPUT, sharedNotice: false};
  }
  const params = new URLSearchParams(window.location.search);
  const shared = [params.get('text'), params.get('title'), params.get('url')]
    .filter((v): v is string => Boolean(v && v.trim()))
    .join(' ')
    .trim();

  if (shared) {
    const detected = detectCipherFormat(shared);
    return {
      mode: detected ? 'decode' : 'encode',
      methodId: detected ?? 't9',
      input: shared,
      sharedNotice: true,
    };
  }

  const modeParam = params.get('mode');
  if (modeParam === 'encode') {
    return {
      mode: 'encode',
      methodId: 't9',
      input: getCipherMeta('t9').sampleEncode,
      sharedNotice: false,
    };
  }
  return {mode: 'decode', methodId: 't9', input: SAMPLE_DECODE_INPUT, sharedNotice: false};
}

export default function App() {
  const initialLaunch = useMemo(() => readInitialLaunchParams(), []);

  const [skin, setSkin] = useState<SkinId>(() => loadSavedSkin());
  const [language, setLanguage] = useState<AppLanguage>(() => loadSavedLanguage());
  const t = I18N[language];

  const [security, setSecurity] = useState<SecurityConfig>(() => loadSecurityConfig());
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => !loadSecurityConfig().enabled);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showGuide, setShowGuide] = useState<boolean>(() => !hasCompletedGuide());

  const [methodId, setMethodId] = useState<CipherMethodId>(initialLaunch.methodId);
  const [mode, setMode] = useState<DecoderMode>(initialLaunch.mode);
  const [input, setInput] = useState<string>(initialLaunch.input);
  const [secretKey, setSecretKey] = useState<string>('');
  const [showSecretKey, setShowSecretKey] = useState<boolean>(false);
  const [coverMessage, setCoverMessage] = useState<string>('');
  const [binHexMode, setBinHexMode] = useState<'hex' | 'binary'>('hex');
  const [base64Scramble, setBase64Scramble] = useState<boolean>(true);

  const [result, setResult] = useState<TranslationResult>({
    output: '',
    tokens: [],
    unknownCount: 0,
  });
  const [computing, setComputing] = useState(false);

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
  const [mobileTab, setMobileTab] = useState<MainTab>('decoder');
  const [sideTab, setSideTab] = useState<SideTab>('chart');
  const [miniOpen, setMiniOpen] = useState<boolean>(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const [copied, setCopied] = useState(false);
  const [sharedToast, setSharedToast] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<string>(
    initialLaunch.sharedNotice ? 'Opened shared message — ready to translate.' : '',
  );

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();
  const pipSupported = useMemo(() => Boolean(getDocPiP()), []);

  const activeMeta = useMemo(() => getCipherMeta(methodId), [methodId]);

  // Apply & persist active skin
  useEffect(() => {
    applySkin(skin);
    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, skin);
    } catch {
      // Ignore storage errors
    }
  }, [skin]);

  // Persist language
  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  // Clear one-time share target query params
  useEffect(() => {
    if (initialLaunch.sharedNotice && window.history.replaceState) {
      window.history.replaceState({}, '', '/');
    }
  }, [initialLaunch.sharedNotice]);

  // Persist history & sound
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

  // Auto-lock timer
  useEffect(() => {
    if (!security.enabled || security.autoLockMs < 0) return;

    const handleVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        if (security.autoLockMs === 0) {
          setIsUnlocked(false);
        }
      } else if (hiddenAtRef.current !== null) {
        const elapsed = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (elapsed >= security.autoLockMs) {
          setIsUnlocked(false);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [security.enabled, security.autoLockMs]);

  // Compute cipher output asynchronously
  useEffect(() => {
    let cancelled = false;
    setComputing(true);
    void runCipher(methodId, mode, input, {
      secretKey,
      coverMessage,
      binHexMode,
      base64Scramble,
    }).then((res) => {
      if (cancelled) return;
      setResult(res);
      setComputing(false);
    });
    return () => {
      cancelled = true;
    };
  }, [methodId, mode, input, secretKey, coverMessage, binHexMode, base64Scramble]);

  const activeToken = useMemo(() => {
    if (mode !== 'decode' || methodId !== 't9') return '';
    const parts = input.split(',');
    return parts[parts.length - 1]?.trim() ?? '';
  }, [input, mode, methodId]);

  const detectedHint = useMemo(() => {
    if (!input.trim()) return null;
    const detected = detectCipherFormat(input);
    if (detected && detected !== methodId) {
      return detected;
    }
    return null;
  }, [input, methodId]);

  const showModeHint = useMemo(() => {
    if (methodId !== 't9') return false;
    const trimmed = input.trim();
    if (!trimmed) return false;
    if (mode === 'decode' && !looksLikeCode(trimmed) && /[a-zA-Z]/.test(trimmed)) {
      return true;
    }
    if (mode === 'encode' && looksLikeCode(trimmed) && trimmed.includes(',')) {
      return true;
    }
    return false;
  }, [input, mode, methodId]);

  const flashNotice = useCallback((msg: string) => {
    setBannerNotice(msg);
    window.setTimeout(() => setBannerNotice((prev) => (prev === msg ? '' : prev)), 2600);
  }, []);

  const finishGuide = () => {
    setShowGuide(false);
    try {
      window.localStorage.setItem(GUIDE_DONE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const handleDrawerNavigate = (dest: DrawerDestination) => {
    if (dest === 'decoder') {
      setMobileTab('decoder');
      return;
    }
    setMobileTab(dest);
    setSideTab(dest);
  };

  const saveToHistory = (
    entryInput: string,
    entryOutput: string,
    entryMode: DecoderMode,
    entryMethod: CipherMethodId,
  ) => {
    const cleanInput = entryInput.trim();
    if (!cleanInput || !entryOutput) return;

    setHistory((prev) => {
      const existing = prev.find(
        (item) =>
          item.mode === entryMode &&
          (item.methodId ?? 't9') === entryMethod &&
          item.input === cleanInput &&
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
        methodId: entryMethod,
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

  const handleSelectMethod = (nextMethod: CipherMethodId) => {
    if (nextMethod !== methodId) {
      playKeypadTone('action', soundEnabled);
      triggerHaptic(6);
      setMethodId(nextMethod);
    }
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

  const handleLoadSample = async () => {
    playKeypadTone('action', soundEnabled);
    if (mode === 'encode') {
      setInput(activeMeta.sampleEncode);
      return;
    }
    if (activeMeta.sampleDecode) {
      setInput(activeMeta.sampleDecode);
      return;
    }
    const sampleKey = methodId === 'aes' && !secretKey ? 'demo123' : secretKey;
    if (methodId === 'aes' && !secretKey) {
      setSecretKey('demo123');
      flashNotice('Sample key set to demo123.');
    }
    const enc = await runCipher(methodId, 'encode', activeMeta.sampleEncode, {
      secretKey: sampleKey,
      coverMessage: methodId === 'invisible' ? 'Hey, see you at 5!' : '',
      binHexMode,
      base64Scramble,
    });
    setInput(enc.output);
  };

  const handlePasteQuick = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) {
        flashNotice('Clipboard is empty.');
        return;
      }
      playKeypadTone('action', soundEnabled);
      triggerHaptic(8);
      setInput(clip);
      const detected = detectCipherFormat(clip);
      if (detected) {
        setMethodId(detected);
        setMode('decode');
        flashNotice(`Detected ${getCipherMeta(detected).name} — ready to decode.`);
      } else {
        flashNotice('Pasted from clipboard.');
      }
    } catch {
      flashNotice('Clipboard access blocked — long-press inside the box to paste.');
    }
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
        await navigator.share({title: 'my decoder', text: result.output});
        setSharedToast(true);
        window.setTimeout(() => setSharedToast(false), 1500);
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopy();
  };

  const handlePopOutPiP = async () => {
    const pipApi = getDocPiP();
    if (!pipApi) {
      setMiniOpen(true);
      flashNotice('Opened in-app floating mini window.');
      return;
    }
    try {
      const pipWin = await pipApi.requestWindow({width: 340, height: 320});
      const d = pipWin.document;
      d.title = 'my decoder — Quick';
      const style = d.createElement('style');
      style.textContent = `
        * { box-sizing: border-box; font-family: system-ui, sans-serif; }
        body { margin: 0; padding: 12px; background: #0c1729; color: #f1f5f9; }
        .row { display: flex; gap: 6px; margin-bottom: 8px; }
        select, button, textarea { border-radius: 10px; border: 1px solid #334155; font-size: 13px; }
        select, textarea { background: #08111f; color: #f1f5f9; padding: 8px; }
        select { flex: 1; }
        textarea { width: 100%; height: 74px; resize: none; font-family: monospace; }
        button { padding: 8px 12px; background: #f59e0b; color: #0c1729; font-weight: 700; cursor: pointer; border: none; }
        button.sec { background: #1e293b; color: #e2e8f0; border: 1px solid #334155; }
        .out { margin-top: 8px; padding: 10px; border-radius: 10px; background: #08111f; border: 1px solid #334155; min-height: 54px; font-family: monospace; color: #fcd34d; word-break: break-word; font-size: 13px; }
      `;
      d.head.appendChild(style);

      const topRow = d.createElement('div');
      topRow.className = 'row';
      const sel = d.createElement('select');
      for (const m of CIPHER_METHODS) {
        const opt = d.createElement('option');
        opt.value = m.id;
        opt.textContent = m.shortName;
        if (m.id === methodId) opt.selected = true;
        sel.appendChild(opt);
      }
      const modeBtn = d.createElement('button');
      let pipMode: DecoderMode = mode;
      modeBtn.textContent = pipMode === 'decode' ? 'Decode' : 'Encode';

      const pasteBtn = d.createElement('button');
      pasteBtn.className = 'sec';
      pasteBtn.textContent = 'Paste';

      topRow.append(sel, modeBtn, pasteBtn);

      const ta = d.createElement('textarea');
      ta.placeholder = 'Type or paste message…';
      ta.value = input;

      const outDiv = d.createElement('div');
      outDiv.className = 'out';
      outDiv.textContent = result.output || 'Result appears here';

      const botRow = d.createElement('div');
      botRow.className = 'row';
      botRow.style.marginTop = '8px';
      const copyBtn = d.createElement('button');
      copyBtn.style.flex = '1';
      copyBtn.textContent = 'Copy Result';
      botRow.appendChild(copyBtn);

      d.body.append(topRow, ta, outDiv, botRow);

      const updateOut = async () => {
        const res = await runCipher(sel.value as CipherMethodId, pipMode, ta.value, {
          secretKey,
          coverMessage,
          binHexMode,
          base64Scramble,
        });
        outDiv.textContent = res.error || res.output || 'Result appears here';
      };

      sel.addEventListener('change', () => void updateOut());
      ta.addEventListener('input', () => void updateOut());
      modeBtn.addEventListener('click', () => {
        pipMode = pipMode === 'decode' ? 'encode' : 'decode';
        modeBtn.textContent = pipMode === 'decode' ? 'Decode' : 'Encode';
        void updateOut();
      });
      pasteBtn.addEventListener('click', async () => {
        try {
          const clip = await pipWin.document.defaultView?.navigator.clipboard.readText();
          if (clip) {
            ta.value = clip;
            const det = detectCipherFormat(clip);
            if (det) {
              sel.value = det;
              pipMode = 'decode';
              modeBtn.textContent = 'Decode';
            }
            void updateOut();
          }
        } catch {
          // Ignore clipboard block
        }
      });
      copyBtn.addEventListener('click', async () => {
        if (!outDiv.textContent) return;
        try {
          await navigator.clipboard.writeText(outDiv.textContent);
          copyBtn.textContent = 'Copied!';
          setTimeout(() => {
            copyBtn.textContent = 'Copy Result';
          }, 1200);
        } catch {
          // Ignore copy errors
        }
      });
    } catch {
      setMiniOpen(true);
    }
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

  const handleChartInsert = (code: string, rawChar: string) => {
    if (methodId === 't9' && mode === 'decode') {
      setInput((prev) => {
        const trimmed = prev.trimEnd();
        if (!trimmed || trimmed.endsWith(',')) return `${trimmed}${code}`;
        return `${trimmed},${code}`;
      });
    } else if (methodId === 'morse' && mode === 'decode') {
      setInput((prev) => {
        const trimmed = prev.trimEnd();
        return trimmed ? `${trimmed} ${code}` : code;
      });
    } else {
      setInput((prev) => `${prev}${rawChar}`);
    }
    setMobileTab('decoder');
  };

  const handlePrimaryAction = () => {
    if (!input.trim() || result.error || !result.output) return;
    playKeypadTone('action', soundEnabled);
    triggerHaptic(10);
    saveToHistory(input, result.output, mode, methodId);
  };

  const handleLoadHistory = (entry: HistoryEntry) => {
    playKeypadTone('action', soundEnabled);
    setMethodId(entry.methodId ?? 't9');
    setMode(entry.mode);
    setInput(entry.input);
    setMobileTab('decoder');
  };

  const handleEmergencyReset = () => {
    clearSecurityConfig();
    setSecurity(DEFAULT_SECURITY_CONFIG);
    setHistory([]);
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Ignore storage errors
    }
    setIsUnlocked(true);
  };

  const renderSidePanelContent = (activeView: SideTab) => {
    if (activeView === 'chart') {
      return (
        <div className="rounded-2xl border skin-surface p-4 shadow-xl shadow-black/15 sm:p-5">
          <ReferenceChart
            methodId={methodId}
            mode={mode}
            soundEnabled={soundEnabled}
            onInsert={handleChartInsert}
          />
        </div>
      );
    }
    if (activeView === 'history') {
      return (
        <div className="rounded-2xl border skin-surface p-4 shadow-xl shadow-black/15 sm:p-5">
          <HistoryPanel
            entries={history}
            onLoad={handleLoadHistory}
            onTogglePin={(id) =>
              setHistory((prev) =>
                prev.map((item) => (item.id === id ? {...item, pinned: !item.pinned} : item)),
              )
            }
            onDelete={(id) => setHistory((prev) => prev.filter((item) => item.id !== id))}
            onClearAll={() => setHistory([])}
          />
        </div>
      );
    }
    if (activeView === 'methods') {
      return (
        <MethodsSection
          activeMethod={methodId}
          t={t}
          onChooseMethod={(id) => {
            handleSelectMethod(id);
            setMobileTab('decoder');
          }}
        />
      );
    }
    if (activeView === 'update') {
      return (
        <UpdatePanel
          appVersion={APP_VERSION}
          isInstalled={isInstalled}
          onOpenInstall={() => setShowInstallModal(true)}
        />
      );
    }
    if (activeView === 'support') {
      return <ContactSupportPanel />;
    }
    if (activeView === 'about') {
      return (
        <AboutPanel
          appVersion={APP_VERSION}
          onStartGuide={() => setShowGuide(true)}
          onOpenSupport={() => {
            setMobileTab('support');
            setSideTab('support');
          }}
        />
      );
    }
    return (
      <SettingsPanel
        skin={skin}
        onSelectSkin={setSkin}
        security={security}
        onUpdateSecurity={setSecurity}
        onLockNow={() => setIsUnlocked(false)}
        onOpenMiniWindow={() => setMiniOpen(true)}
        onPopOutPiP={() => void handlePopOutPiP()}
        pipSupported={pipSupported}
        onOpenInstall={() => setShowInstallModal(true)}
        isInstalled={isInstalled}
      />
    );
  };

  if (security.enabled && !isUnlocked) {
    return (
      <LockScreen
        config={security}
        soundEnabled={soundEnabled}
        onUnlock={(updated, unlocked) => {
          setSecurity(updated);
          if (unlocked) {
            setIsUnlocked(true);
          }
        }}
        onEmergencyReset={handleEmergencyReset}
      />
    );
  }

  const isDrawerSubView =
    mobileTab === 'methods' ||
    mobileTab === 'update' ||
    mobileTab === 'support' ||
    mobileTab === 'about';

  return (
    <div className="skin-canvas flex min-h-screen flex-col">
      {/* Top Bar Contract */}
      <header className="skin-header sticky top-0 z-30 border-b backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-3 sm:h-16 sm:gap-6 sm:px-6">
          {/* Zone 1: Menu button (three dots + lines matching user screenshot) + brand */}
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <button
              type="button"
              data-tour="menu"
              onClick={() => setDrawerOpen(true)}
              className="skin-key flex h-10 w-10 items-center justify-center rounded-xl border transition-transform active:scale-95"
              aria-label={t.openMenu}
              title={t.openMenu}
            >
              <List className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileTab('decoder')}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap text-left"
            >
              <img
                src="/pwa-192x192.png"
                alt=""
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-lg border skin-divider object-cover sm:h-9 sm:w-9"
              />
              <span className="text-base font-bold tracking-tight sm:text-lg">
                my decoder
              </span>
            </button>
          </div>

          {/* Zone 2: Desktop concise nav links */}
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <button
              type="button"
              onClick={() => setMobileTab('decoder')}
              className="border-b-2 py-1 whitespace-nowrap shrink-0 transition-colors"
              style={{borderColor: 'var(--accent-decode)'}}
            >
              {t.decoder}
            </button>
            <button
              type="button"
              onClick={() => setSideTab('methods')}
              className={`border-b-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
                sideTab === 'methods' ? '' : 'border-transparent skin-text-muted'
              }`}
              style={sideTab === 'methods' ? {borderColor: 'var(--accent-decode)'} : undefined}
            >
              {t.methods}
            </button>
            <button
              type="button"
              onClick={() => setSideTab('history')}
              className={`border-b-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
                sideTab === 'history' ? '' : 'border-transparent skin-text-muted'
              }`}
              style={sideTab === 'history' ? {borderColor: 'var(--accent-decode)'} : undefined}
            >
              {t.history} ({history.length})
            </button>
          </nav>

          {/* Zone 3: Quick action controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {security.enabled && (
              <button
                type="button"
                onClick={() => setIsUnlocked(false)}
                className="skin-key flex h-10 w-10 items-center justify-center rounded-xl border"
                aria-label="Lock app now"
                title="Lock now"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMiniOpen((v) => !v)}
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                miniOpen ? 'skin-decode-soft' : 'skin-key'
              }`}
              aria-label="Toggle floating mini window"
              title="Quick mini window"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="skin-key flex h-10 w-10 items-center justify-center rounded-xl border"
              aria-label={soundEnabled ? 'Mute keypad sound' : 'Enable keypad sound'}
              title={soundEnabled ? 'Sound on' : 'Sound off'}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 skin-text-muted" />
              )}
            </button>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="skin-btn-decode hidden min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 sm:flex sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>{t.installApp}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-24 sm:px-6 sm:pt-7 lg:pb-12">
        {!isOnline && (
          <div className="skin-decode-soft mb-4 flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-medium">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>You are offline. All 8 cipher methods, skins, and saved history work locally.</span>
          </div>
        )}

        {bannerNotice && (
          <div className="skin-encode-soft mb-4 flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium">
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice('')}
              className="underline whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Decoder / Encoder Column */}
          <section
            className={`lg:col-span-7 ${
              mobileTab === 'decoder' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="rounded-2xl border skin-surface p-4 shadow-xl shadow-black/15 sm:p-6">
              {/* Single active Cipher Method button — opens Encode Methods picker */}
              <button
                type="button"
                data-tour="method"
                onClick={() => {
                  setMobileTab('methods');
                  setSideTab('methods');
                }}
                className="skin-inset mb-4 flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors hover:opacity-95 active:scale-[0.99]"
                aria-label={`${t.cipherMethodLabel}: ${activeMeta.name}. Tap to change.`}
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium skin-text-muted">
                    {t.cipherMethodLabel}
                  </span>
                  <span className="block truncate text-sm font-bold">
                    {activeMeta.name}
                  </span>
                </div>
                <span className="shrink-0 text-xs font-semibold skin-decode-text whitespace-nowrap">
                  Change →
                </span>
              </button>

              {/* Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div
                  data-tour="mode"
                  className="skin-inset grid w-full grid-cols-2 rounded-xl border p-1 sm:w-auto"
                  role="tablist"
                  aria-label="Translation mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'decode'}
                    onClick={() => handleSwitchMode('decode')}
                    className={`min-h-[42px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                      mode === 'decode' ? 'skin-btn-decode' : 'skin-text-muted'
                    }`}
                  >
                    {t.decode}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'encode'}
                    onClick={() => handleSwitchMode('encode')}
                    className={`min-h-[42px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                      mode === 'encode' ? 'skin-btn-encode' : 'skin-text-muted'
                    }`}
                  >
                    {t.encode}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-tour="paste"
                    onClick={() => void handlePasteQuick()}
                    className="skin-key flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5 skin-decode-text" />
                    <span>{t.paste}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLoadSample()}
                    className="skin-text-muted min-h-[38px] px-1.5 text-xs font-medium hover:underline whitespace-nowrap shrink-0"
                  >
                    {t.sample}
                  </button>
                </div>
              </div>

              {/* Contextual Method Fields */}
              {(activeMeta.requiresKey || activeMeta.optionalKey) && (
                <div className="mt-4">
                  <label htmlFor="secret-key-input" className="mb-1.5 block text-xs font-medium skin-text-muted">
                    Secret Key {activeMeta.requiresKey ? '(required for AES-256)' : '(optional for extra scramble)'}
                  </label>
                  <div className="relative">
                    <input
                      id="secret-key-input"
                      type={showSecretKey ? 'text' : 'password'}
                      value={secretKey}
                      onChange={(e) => setSecretKey(e.target.value)}
                      placeholder={
                        activeMeta.requiresKey
                          ? 'Enter shared secret password'
                          : 'Leave blank for standard shift or enter a key'
                      }
                      className="skin-inset min-h-[44px] w-full rounded-xl border px-3.5 pr-11 text-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecretKey((v) => !v)}
                      className="skin-text-muted absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg"
                      aria-label={showSecretKey ? 'Hide key' : 'Show key'}
                    >
                      {showSecretKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {methodId === 'invisible' && mode === 'encode' && (
                <div className="mt-4">
                  <label htmlFor="cover-msg-input" className="mb-1.5 block text-xs font-medium skin-text-muted">
                    Visible Cover Message (optional — shown in WhatsApp / SMS)
                  </label>
                  <input
                    id="cover-msg-input"
                    type="text"
                    value={coverMessage}
                    onChange={(e) => setCoverMessage(e.target.value)}
                    placeholder="e.g. Hey, see you at 5!"
                    className="skin-inset min-h-[44px] w-full rounded-xl border px-3.5 text-sm focus:outline-none"
                  />
                </div>
              )}

              {methodId === 'binhex' && (
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-xs skin-text-muted">Format:</span>
                  <div className="skin-inset flex rounded-lg border p-0.5">
                    <button
                      type="button"
                      onClick={() => setBinHexMode('hex')}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${
                        binHexMode === 'hex' ? 'skin-btn-decode' : 'skin-text-muted'
                      }`}
                    >
                      Hex
                    </button>
                    <button
                      type="button"
                      onClick={() => setBinHexMode('binary')}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${
                        binHexMode === 'binary' ? 'skin-btn-decode' : 'skin-text-muted'
                      }`}
                    >
                      Binary
                    </button>
                  </div>
                </div>
              )}

              {methodId === 'base64' && mode === 'encode' && (
                <label className="mt-4 flex items-center gap-2 text-xs skin-text-secondary cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={base64Scramble}
                    onChange={(e) => setBase64Scramble(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>Reverse scramble output (<span className="font-mono">B64R:</span>)</span>
                </label>
              )}

              {/* Input Box */}
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="cipher-input" className="text-xs font-medium skin-text-muted">
                    {mode === 'decode'
                      ? `Paste ${activeMeta.name} message to decode`
                      : 'Message (letters, numbers, symbols & emojis)'}
                  </label>
                  <span className="font-mono text-xs skin-text-muted tabular-nums">
                    {Array.from(input).length} chars
                  </span>
                </div>

                <textarea
                  ref={textareaRef}
                  id="cipher-input"
                  data-tour="input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={3}
                  spellCheck={false}
                  placeholder={
                    mode === 'decode'
                      ? `Paste ${activeMeta.shortName} code here…`
                      : 'Type text, numbers, symbols, or emojis…'
                  }
                  className="skin-inset w-full resize-y rounded-xl border px-4 py-3 font-mono text-sm leading-relaxed focus:outline-none sm:text-base"
                />

                {detectedHint && (
                  <div className="skin-inset mt-2 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs skin-text-secondary">
                    <span>
                      Looks like <strong>{getCipherMeta(detectedHint).name}</strong>. Switch method?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMethodId(detectedHint);
                        setMode('decode');
                      }}
                      className="font-semibold skin-decode-text whitespace-nowrap shrink-0"
                    >
                      Switch
                    </button>
                  </div>
                )}

                {showModeHint && !detectedHint && (
                  <div className="skin-inset mt-2 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs skin-text-secondary">
                    <span>
                      {mode === 'decode'
                        ? 'That looks like plain text. Switch to Encode?'
                        : 'That looks like keypad numbers. Switch to Decode?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode(mode === 'decode' ? 'encode' : 'decode')}
                      className="font-semibold skin-decode-text whitespace-nowrap shrink-0"
                    >
                      Switch
                    </button>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  disabled={!input.trim() || Boolean(result.error) || !result.output}
                  className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-40 sm:flex-none sm:px-6 ${
                    mode === 'decode' ? 'skin-btn-decode' : 'skin-btn-encode'
                  }`}
                >
                  <KeyRound className="h-4 w-4" />
                  <span>
                    {savedNotice
                      ? 'Saved'
                      : mode === 'decode'
                        ? `${t.decode} & Save`
                        : `${t.encode} & Save`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSwap}
                  disabled={!result.output || Boolean(result.error)}
                  className="skin-key flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium disabled:opacity-40 whitespace-nowrap shrink-0 sm:text-sm"
                  aria-label="Swap output to input and flip mode"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  <span>{t.swap}</span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!input}
                  className="skin-key flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium disabled:opacity-40 whitespace-nowrap shrink-0 sm:text-sm"
                  aria-label="Clear input"
                >
                  <Eraser className="h-4 w-4" />
                  <span>{t.clear}</span>
                </button>
              </div>

              {/* Output Screen */}
              <div data-tour="result" className="skin-inset mt-5 rounded-xl border p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium skin-text-muted">
                    Result ·{' '}
                    <span className={mode === 'decode' ? 'skin-decode-text' : 'skin-encode-text'}>
                      {mode === 'decode' ? 'Plain text' : activeMeta.shortName}
                    </span>
                    {result.unknownCount > 0 && (
                      <span className="skin-danger-text"> · {result.unknownCount} unknown</span>
                    )}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      disabled={!result.output}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium skin-text-secondary disabled:opacity-35 whitespace-nowrap shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 skin-encode-text" />
                          <span className="skin-encode-text">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{t.copy}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShare()}
                      disabled={!result.output}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium skin-text-secondary disabled:opacity-35 whitespace-nowrap shrink-0"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{sharedToast ? 'Shared' : t.share}</span>
                    </button>
                  </div>
                </div>

                <div
                  className={`mt-3 min-h-[3.25rem] break-words font-mono text-lg font-semibold leading-relaxed sm:text-xl ${
                    result.error
                      ? 'skin-danger-text text-sm font-medium'
                      : result.output
                        ? mode === 'decode'
                          ? 'skin-decode-text'
                          : 'skin-encode-text'
                        : 'skin-text-muted'
                  }`}
                  aria-live="polite"
                >
                  {computing
                    ? 'Processing…'
                    : result.error
                      ? result.error
                      : result.output ||
                        (mode === 'decode' ? 'Enter or paste code above…' : 'Enter message above…')}
                </div>

                {!result.error && methodId === 'invisible' && mode === 'encode' && result.output && (
                  <p className="mt-2 text-xs skin-text-muted">
                    {coverMessage.trim()
                      ? 'Your secret message is hidden invisibly inside your cover text above — tap Copy to paste into WhatsApp or SMS.'
                      : 'Hidden message ready (zero-width characters are invisible) — tap Copy to paste it.'}
                  </p>
                )}

                {result.tokens.length > 0 && result.tokens.length <= 36 && !result.error && (
                  <div className="mt-4 border-t skin-divider pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {result.tokens.map((tok, idx) => (
                        <div
                          key={`${tok.source}-${idx}`}
                          className={`flex flex-col items-center rounded-lg px-2 py-1 font-mono text-xs tabular-nums ${
                            tok.unknown ? 'skin-danger' : 'skin-surface border'
                          }`}
                        >
                          <span className="text-[10px] skin-text-muted">
                            {tok.source === ' ' ? '␣' : tok.source}
                          </span>
                          <span
                            className={`font-semibold ${
                              tok.unknown
                                ? 'skin-danger-text'
                                : mode === 'decode'
                                  ? 'skin-decode-text'
                                  : 'skin-encode-text'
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

              {/* Touch Keypad (shown for Multi-Tap T9+) */}
              {methodId === 't9' && (
                <div className="mt-5 border-t skin-divider pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-medium skin-text-muted">Touch Keypad</span>
                    <button
                      type="button"
                      onClick={() => setShowKeypad((v) => !v)}
                      className="min-h-[32px] px-2 text-xs font-medium skin-text-muted hover:underline whitespace-nowrap shrink-0"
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
              )}
            </div>
          </section>

          {/* Side Column (Desktop) / Dedicated Views (Mobile) */}
          <aside
            className={`lg:col-span-5 ${
              mobileTab !== 'decoder' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Mobile back link for drawer sub-views (Methods / Settings / Update / Support / About) */}
            {(isDrawerSubView || mobileTab === 'settings') && (
              <button
                type="button"
                onClick={() => setMobileTab('decoder')}
                className="mb-3 flex min-h-[40px] items-center gap-1.5 text-sm font-medium skin-decode-text lg:hidden"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to {t.decoder}</span>
              </button>
            )}

            {/* Desktop side switcher (Settings lives in the top-left menu drawer) */}
            <div className="mb-4 hidden grid-cols-2 rounded-xl border skin-inset p-1 lg:grid">
              <button
                type="button"
                onClick={() => setSideTab('chart')}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  sideTab === 'chart' ? 'skin-btn-decode' : 'skin-text-muted'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                <span>{t.chart}</span>
              </button>
              <button
                type="button"
                onClick={() => setSideTab('history')}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  sideTab === 'history' ? 'skin-btn-decode' : 'skin-text-muted'
                }`}
              >
                <History className="h-3.5 w-3.5" />
                <span>{t.history} ({history.length})</span>
              </button>
            </div>

            {/* Mobile rendered view */}
            <div className="lg:hidden">
              {mobileTab !== 'decoder' && renderSidePanelContent(mobileTab as SideTab)}
            </div>

            {/* Desktop rendered view */}
            <div className="hidden lg:block">
              {renderSidePanelContent(sideTab)}
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile 3-Tab Bottom Navigation Bar (Settings is in the top-left menu drawer) */}
      <nav
        className="skin-header fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-3 items-center">
          {(
            [
              {id: 'decoder', label: t.decode, Icon: KeyRound},
              {id: 'chart', label: t.chart, Icon: Grid3X3},
              {id: 'history', label: t.history, Icon: History},
            ] as const
          ).map(({id, label, Icon}) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMobileTab(id)}
                className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'skin-decode-text' : 'skin-text-muted'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[11px] font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Slide-out Menu Drawer (three-dot list icon) */}
      <AppDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        language={language}
        onChangeLanguage={setLanguage}
        t={t}
        onNavigate={handleDrawerNavigate}
        onStartGuide={() => {
          setMobileTab('decoder');
          setShowGuide(true);
        }}
        appVersion={APP_VERSION}
      />

      {/* First-Time Interactive Step-by-Step Guide (with Skip) */}
      <OnboardingGuide
        isOpen={showGuide && (!security.enabled || isUnlocked)}
        onFinish={finishGuide}
        t={t}
      />

      {/* Draggable Floating Mini Window */}
      <FloatingMiniWindow
        isOpen={miniOpen}
        onClose={() => setMiniOpen(false)}
        onExpandToMain={(txt, nextMethod, nextMode) => {
          setInput(txt);
          setMethodId(nextMethod);
          setMode(nextMode);
          setMiniOpen(false);
          setMobileTab('decoder');
        }}
        onPopOutPiP={() => void handlePopOutPiP()}
        pipSupported={pipSupported}
        initialMethod={methodId}
        secretKey={secretKey}
      />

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
