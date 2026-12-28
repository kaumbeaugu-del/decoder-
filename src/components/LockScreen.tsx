import {useEffect, useState} from 'react';
import {Delete, Eye, EyeOff, Fingerprint, Lock} from 'lucide-react';
import {
  type SecurityConfig,
  isBiometricAvailable,
  verifyBiometric,
  verifyCredential,
} from '../lib/security';
import {playKeypadTone, triggerHaptic} from '../lib/decoder';

interface LockScreenProps {
  config: SecurityConfig;
  soundEnabled: boolean;
  onUnlock: (updatedConfig: SecurityConfig, unlocked: boolean) => void;
  onEmergencyReset: () => void;
}

export function LockScreen({
  config,
  soundEnabled,
  onUnlock,
  onEmergencyReset,
}: LockScreenProps) {
  const [entry, setEntry] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bioSupported, setBioSupported] = useState(false);
  const [waitSec, setWaitSec] = useState(() =>
    config.lockedUntil > Date.now() ? Math.ceil((config.lockedUntil - Date.now()) / 1000) : 0,
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    void isBiometricAvailable().then((ok) => setBioSupported(ok));
  }, []);

  useEffect(() => {
    if (waitSec <= 0) return;
    const timer = window.setInterval(() => {
      setWaitSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [waitSec]);

  const triggerShake = (msg: string) => {
    setError(msg);
    setShaking(true);
    triggerHaptic(25);
    window.setTimeout(() => setShaking(false), 320);
  };

  const handleSubmit = async (secretToCheck = entry) => {
    if (busy || waitSec > 0 || !secretToCheck) return;
    setBusy(true);
    setError('');
    try {
      const res = await verifyCredential(secretToCheck, config);
      if (res.ok) {
        playKeypadTone('action', soundEnabled);
        triggerHaptic(10);
        onUnlock(res.updatedConfig, true);
      } else {
        setEntry('');
        if (res.waitSeconds > 0) {
          setWaitSec(res.waitSeconds);
          triggerShake(`Too many attempts. Try again in ${res.waitSeconds}s.`);
        } else {
          triggerShake(
            config.mode === 'pin' ? 'Incorrect PIN. Try again.' : 'Incorrect password. Try again.',
          );
        }
        onUnlock(res.updatedConfig, false);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBiometric = async () => {
    if (!config.webAuthnCredentialId || busy) return;
    setBusy(true);
    setError('');
    try {
      const ok = await verifyBiometric(config.webAuthnCredentialId);
      if (ok) {
        playKeypadTone('action', soundEnabled);
        triggerHaptic(12);
        onUnlock({...config, failedAttempts: 0, lockedUntil: 0}, true);
      } else {
        triggerShake('Biometric check cancelled or not recognized.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePinDigit = (digit: string) => {
    if (busy || waitSec > 0) return;
    playKeypadTone(digit, soundEnabled);
    triggerHaptic(6);
    setError('');
    setEntry((prev) => (prev.length < 12 ? `${prev}${digit}` : prev));
  };

  const showBioButton = Boolean(config.webAuthnCredentialId && bioSupported);

  return (
    <div className="skin-canvas fixed inset-0 z-50 flex flex-col items-center justify-center px-5 py-8">
      <div
        className={`w-full max-w-sm rounded-3xl border skin-surface p-6 shadow-2xl shadow-black/30 sm:p-7 ${
          shaking ? 'animate-lock-shake' : ''
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <img
            src="/pwa-192x192.png"
            alt="my decoder"
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-2xl border skin-divider object-cover"
          />
          <h1 className="mt-4 text-xl font-bold tracking-tight">my decoder</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs skin-text-muted">
            <Lock className="h-3.5 w-3.5" />
            <span>
              {config.mode === 'pin' ? 'Enter your PIN to unlock' : 'Enter your password to unlock'}
            </span>
          </p>
        </div>

        {config.mode === 'pin' ? (
          <div className="mt-6">
            <div className="skin-inset flex h-12 items-center justify-center gap-2.5 rounded-xl border px-4">
              {entry.length === 0 ? (
                <span className="text-xs skin-text-muted">PIN digits</span>
              ) : (
                Array.from({length: entry.length}).map((_, i) => (
                  <span
                    key={i}
                    className="h-3 w-3 rounded-full"
                    style={{backgroundColor: 'var(--accent-decode)'}}
                  />
                ))
              )}
            </div>

            {error && (
              <p className="skin-danger-text mt-3 text-center text-xs font-medium" role="alert">
                {error}
              </p>
            )}

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={busy || waitSec > 0}
                  onClick={() => handlePinDigit(d)}
                  className="skin-key flex min-h-[54px] items-center justify-center rounded-xl border font-mono text-xl font-semibold tabular-nums transition-transform active:scale-95 disabled:opacity-40"
                >
                  {d}
                </button>
              ))}

              <button
                type="button"
                disabled={busy || entry.length === 0}
                onClick={() => {
                  playKeypadTone('back', soundEnabled);
                  setEntry((prev) => prev.slice(0, -1));
                }}
                className="skin-key flex min-h-[54px] items-center justify-center rounded-xl border transition-transform active:scale-95 disabled:opacity-40"
                aria-label="Delete digit"
              >
                <Delete className="h-5 w-5" />
              </button>

              <button
                type="button"
                disabled={busy || waitSec > 0}
                onClick={() => handlePinDigit('0')}
                className="skin-key flex min-h-[54px] items-center justify-center rounded-xl border font-mono text-xl font-semibold tabular-nums transition-transform active:scale-95 disabled:opacity-40"
              >
                0
              </button>

              <button
                type="button"
                disabled={busy || waitSec > 0 || entry.length < 4}
                onClick={() => void handleSubmit()}
                className="skin-btn-decode flex min-h-[54px] items-center justify-center rounded-xl text-sm font-semibold transition-transform active:scale-95 disabled:opacity-40"
              >
                {waitSec > 0 ? `${waitSec}s` : 'Unlock'}
              </button>
            </div>
          </div>
        ) : (
          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmit();
            }}
          >
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={entry}
                disabled={busy || waitSec > 0}
                onChange={(e) => {
                  setError('');
                  setEntry(e.target.value);
                }}
                autoFocus
                placeholder="Enter password"
                className="skin-inset w-full rounded-xl border px-4 py-3.5 pr-11 text-sm focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="skin-text-muted absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg"
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p className="skin-danger-text text-center text-xs font-medium" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || waitSec > 0 || !entry}
              className="skin-btn-decode min-h-[48px] w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-40"
            >
              {waitSec > 0 ? `Wait ${waitSec}s` : busy ? 'Checking…' : 'Unlock'}
            </button>
          </form>
        )}

        {showBioButton && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleBiometric()}
            className="skin-key mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-transform active:scale-[0.98] disabled:opacity-40"
          >
            <Fingerprint className="h-4 w-4 skin-decode-text" />
            <span>Unlock with Fingerprint / Face</span>
          </button>
        )}

        <div className="mt-5 border-t skin-divider pt-3 text-center">
          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="skin-text-muted text-xs hover:underline"
            >
              Forgot {config.mode === 'pin' ? 'PIN' : 'password'}?
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs skin-text-secondary">
                Resetting removes the lock and clears saved history on this device.
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onEmergencyReset}
                  className="skin-danger min-h-[36px] rounded-lg px-3 text-xs font-semibold"
                >
                  Reset & Clear
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="skin-key min-h-[36px] rounded-lg border px-3 text-xs font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
