import {useState} from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  Info,
  Lightbulb,
  Mail,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';

const SUPPORT_EMAIL = 'kaumbe.augu@gmail.com';
const WHATSAPP_DISPLAY = '+2550745516504';
// Standard international wa.me format (drops leading trunk 0 after country code +255)
const WHATSAPP_URL =
  'https://wa.me/255745516504?text=Hello%2C%20I%20need%20help%20with%20my%20decoder%20app.';

export function ContactSupportPanel() {
  const [copiedField, setCopiedField] = useState<'email' | 'wa' | null>(null);

  const copyValue = async (field: 'email' | 'wa', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField((p) => (p === field ? null : p)), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border skin-surface p-4 shadow-xl shadow-black/15 sm:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <MessageCircle className="h-5 w-5 skin-encode-text" />
          Contact &amp; Support
        </h2>
        <p className="mt-1 text-xs leading-relaxed skin-text-muted">
          Have a question, feedback, or need help with <strong className="skin-text-secondary">my decoder</strong>? Reach out directly by email or WhatsApp.
        </p>
      </div>

      {/* Email card */}
      <div className="skin-inset flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="skin-decode-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border">
            <Mail className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium skin-text-muted">Support Email</p>
            <p className="truncate font-mono text-sm font-semibold">{SUPPORT_EMAIL}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void copyValue('email', SUPPORT_EMAIL)}
            className="skin-key flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
          >
            {copiedField === 'email' ? (
              <>
                <Check className="h-3.5 w-3.5 skin-encode-text" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=my%20decoder%20Support`}
            className="skin-btn-decode flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap"
          >
            <span>Send Email</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* WhatsApp card */}
      <div className="skin-inset flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="skin-encode-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium skin-text-muted">WhatsApp</p>
            <p className="truncate font-mono text-sm font-semibold tabular-nums">
              {WHATSAPP_DISPLAY}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void copyValue('wa', WHATSAPP_DISPLAY)}
            className="skin-key flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
          >
            {copiedField === 'wa' ? (
              <>
                <Check className="h-3.5 w-3.5 skin-encode-text" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="skin-btn-encode flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap"
          >
            <span>Open WhatsApp</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="border-t skin-divider pt-3 text-xs leading-relaxed skin-text-muted space-y-1.5">
        <p className="font-semibold skin-text-secondary">Quick answers</p>
        <p>
          <strong className="skin-text-secondary">Forgot your AES secret key?</strong> AES-256 encryption cannot be recovered without the exact secret key you used.
        </p>
        <p>
          <strong className="skin-text-secondary">Share from WhatsApp not showing?</strong> Make sure the updated app is installed on your home screen or APK.
        </p>
      </div>
    </section>
  );
}

interface UpdatePanelProps {
  appVersion: string;
  isInstalled: boolean;
  onOpenInstall: () => void;
}

export function UpdatePanel({appVersion, isInstalled, onOpenInstall}: UpdatePanelProps) {
  const [status, setStatus] = useState<'idle' | 'checking' | 'latest' | 'ready'>('idle');
  const [message, setMessage] = useState('Tap below to check for the latest version.');

  const handleCheckUpdate = async () => {
    setStatus('checking');
    setMessage('Checking for updates…');
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        let foundWaiting = false;
        for (const reg of regs) {
          await reg.update();
          if (reg.waiting || reg.installing) {
            foundWaiting = true;
          }
        }
        if (foundWaiting) {
          setStatus('ready');
          setMessage('An update is ready. Tap Reload App to apply it now.');
          return;
        }
      }
      setStatus('latest');
      setMessage(`You are on the latest version (${appVersion}).`);
    } catch {
      setStatus('latest');
      setMessage('Could not check right now (offline). Try again when connected.');
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border skin-surface p-4 shadow-xl shadow-black/15 sm:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Lightbulb className="h-5 w-5 skin-decode-text" />
          App Update
        </h2>
        <p className="mt-1 text-xs skin-text-muted">
          Installed version: <span className="font-mono font-semibold tabular-nums">{appVersion}</span>
        </p>
      </div>

      <div className="skin-inset rounded-xl border p-4 text-sm skin-text-secondary">
        {message}
      </div>

      <div className="flex flex-wrap gap-2">
        {status === 'ready' ? (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="skin-btn-encode flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reload App</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={status === 'checking'}
            onClick={() => void handleCheckUpdate()}
            className="skin-btn-decode flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${status === 'checking' ? 'animate-spin' : ''}`} />
            <span>{status === 'checking' ? 'Checking…' : 'Check for update'}</span>
          </button>
        )}

        {!isInstalled && (
          <button
            type="button"
            onClick={onOpenInstall}
            className="skin-key flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-medium"
          >
            <Download className="h-4 w-4 skin-decode-text" />
            <span>Install App</span>
          </button>
        )}
      </div>
    </section>
  );
}

interface AboutPanelProps {
  appVersion: string;
  onStartGuide: () => void;
  onOpenSupport: () => void;
}

export function AboutPanel({appVersion, onStartGuide, onOpenSupport}: AboutPanelProps) {
  return (
    <section className="space-y-4 rounded-2xl border skin-surface p-4 shadow-xl shadow-black/15 sm:p-6">
      <div className="flex items-center gap-4">
        <img
          src="/pwa-192x192.png"
          alt="my decoder icon"
          referrerPolicy="no-referrer"
          className="h-16 w-16 shrink-0 rounded-2xl border skin-divider object-cover"
        />
        <div>
          <h2 className="text-lg font-bold">my decoder</h2>
          <p className="text-xs skin-text-muted tabular-nums">
            Version {appVersion} · Offline-first PWA
          </p>
        </div>
      </div>

      <p className="text-sm leading-relaxed skin-text-secondary">
        my decoder transforms messages between plain text and 8 encoding or encryption methods—including your classic Multi-Tap T9+ phone keypad, Emoji Cipher, AES-256-GCM, Invisible Text, Morse Code, Binary/Hex, Secret Shift, and Base64 Scramble.
      </p>

      <div className="skin-inset rounded-xl border p-4 text-xs leading-relaxed skin-text-muted space-y-1">
        <p className="flex items-center gap-1.5 font-semibold skin-text-secondary">
          <Info className="h-3.5 w-3.5" />
          Privacy first
        </p>
        <p>
          Everything runs locally inside your device. Your messages, saved history, PIN/password hash, and secret AES keys are never uploaded to any server.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onStartGuide}
          className="skin-btn-decode flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
        >
          <HelpCircle className="h-4 w-4" />
          <span>Replay guide</span>
        </button>

        <button
          type="button"
          onClick={onOpenSupport}
          className="skin-key flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold"
        >
          <MessageCircle className="h-4 w-4 skin-encode-text" />
          <span>Contact &amp; Support</span>
        </button>
      </div>
    </section>
  );
}
