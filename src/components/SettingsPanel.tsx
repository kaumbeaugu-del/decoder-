import {useEffect, useState} from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Fingerprint,
  ImageDown,
  Lock,
  Palette,
  PictureInPicture2,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from 'lucide-react';
import {
  AUTO_LOCK_OPTIONS,
  type AutoLockOption,
  type LockCredentialMode,
  type SecurityConfig,
  createCredentialHash,
  isBiometricAvailable,
  registerBiometric,
  saveSecurityConfig,
} from '../lib/security';
import {SKINS, type SkinId} from '../lib/skins';

interface SettingsPanelProps {
  skin: SkinId;
  onSelectSkin: (skin: SkinId) => void;
  security: SecurityConfig;
  onUpdateSecurity: (next: SecurityConfig) => void;
  onLockNow: () => void;
  onOpenMiniWindow: () => void;
  onPopOutPiP: () => void;
  pipSupported: boolean;
  onOpenInstall: () => void;
  isInstalled: boolean;
}

export function SettingsPanel({
  skin,
  onSelectSkin,
  security,
  onUpdateSecurity,
  onLockNow,
  onOpenMiniWindow,
  onPopOutPiP,
  pipSupported,
  onOpenInstall,
  isInstalled,
}: SettingsPanelProps) {
  const [skinFilter, setSkinFilter] = useState<'All' | 'Dark' | 'Light' | 'Retro'>('All');
  const [editingLock, setEditingLock] = useState(false);
  const [credMode, setCredMode] = useState<LockCredentialMode>(security.mode);
  const [newSecret, setNewSecret] = useState('');
  const [confirmSecret, setConfirmSecret] = useState('');
  const [lockMsg, setLockMsg] = useState<{kind: 'ok' | 'err'; text: string} | null>(null);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void isBiometricAvailable().then((ok) => setBioAvailable(ok));
  }, []);

  const filteredSkins = SKINS.filter((s) => (skinFilter === 'All' ? true : s.category === skinFilter));

  const handleSavePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLockMsg(null);
    const trimmed = newSecret.trim();
    if (credMode === 'pin') {
      if (!/^\d{4,12}$/.test(trimmed)) {
        setLockMsg({kind: 'err', text: 'PIN must be 4 to 12 numbers.'});
        return;
      }
    } else if (trimmed.length < 4) {
      setLockMsg({kind: 'err', text: 'Password must be at least 4 characters.'});
      return;
    }

    if (trimmed !== confirmSecret.trim()) {
      setLockMsg({kind: 'err', text: 'Both entries must match.'});
      return;
    }

    setBusy(true);
    try {
      const {salt, hash, iterations} = await createCredentialHash(trimmed);
      const next: SecurityConfig = {
        ...security,
        enabled: true,
        mode: credMode,
        salt,
        hash,
        iterations,
        failedAttempts: 0,
        lockedUntil: 0,
      };
      saveSecurityConfig(next);
      onUpdateSecurity(next);
      setNewSecret('');
      setConfirmSecret('');
      setEditingLock(false);
      setLockMsg({
        kind: 'ok',
        text: `${credMode === 'pin' ? 'PIN' : 'Password'} lock saved on this device.`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisableLock = () => {
    const next: SecurityConfig = {
      ...security,
      enabled: false,
      salt: '',
      hash: '',
      webAuthnCredentialId: null,
      failedAttempts: 0,
      lockedUntil: 0,
    };
    saveSecurityConfig(next);
    onUpdateSecurity(next);
    setEditingLock(false);
    setLockMsg({kind: 'ok', text: 'App lock turned off.'});
  };

  const handleToggleBiometric = async () => {
    setLockMsg(null);
    if (security.webAuthnCredentialId) {
      const next = {...security, webAuthnCredentialId: null};
      saveSecurityConfig(next);
      onUpdateSecurity(next);
      setLockMsg({kind: 'ok', text: 'Biometric unlock removed.'});
      return;
    }

    if (!security.enabled) {
      setLockMsg({kind: 'err', text: 'Set a PIN or password first as your backup.'});
      return;
    }

    setBusy(true);
    try {
      const res = await registerBiometric();
      if (res.credentialId) {
        const next = {...security, webAuthnCredentialId: res.credentialId};
        saveSecurityConfig(next);
        onUpdateSecurity(next);
        setLockMsg({kind: 'ok', text: 'Fingerprint / face unlock enabled.'});
      } else {
        setLockMsg({kind: 'err', text: res.error ?? 'Could not enable biometrics.'});
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAutoLockChange = (value: AutoLockOption) => {
    const next = {...security, autoLockMs: value};
    saveSecurityConfig(next);
    onUpdateSecurity(next);
  };

  return (
    <div className="space-y-6">
      {/* 1. 10-SKIN THEME GALLERY */}
      <section className="rounded-2xl border skin-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Palette className="h-4 w-4 skin-decode-text" />
              Skins ({SKINS.length} themes)
            </h2>
            <p className="mt-0.5 text-xs skin-text-muted">
              Choose dark, light, or retro looks. Saved automatically on this device.
            </p>
          </div>

          <div className="skin-inset flex items-center gap-1 rounded-lg border p-1">
            {(['All', 'Dark', 'Light', 'Retro'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSkinFilter(cat)}
                className={`min-h-[34px] rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  skinFilter === cat ? 'skin-btn-decode' : 'skin-text-muted hover:opacity-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filteredSkins.map((s) => {
            const active = s.id === skin;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSkin(s.id)}
                className={`flex min-h-[72px] items-center gap-3 rounded-xl border p-3 text-left transition-all active:scale-[0.98] ${
                  active ? 'skin-decode-soft' : 'skin-key'
                }`}
              >
                {/* Mini skin swatch preview */}
                <div
                  className="grid h-11 w-11 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-lg border border-black/15"
                  aria-hidden="true"
                >
                  <span style={{backgroundColor: s.swatches[0]}} />
                  <span style={{backgroundColor: s.swatches[1]}} />
                  <span style={{backgroundColor: s.swatches[2]}} />
                  <span style={{backgroundColor: s.swatches[3]}} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{s.name}</span>
                    {active && <Check className="h-4 w-4 shrink-0 skin-decode-text" />}
                  </div>
                  <p className="mt-0.5 text-[11px] skin-text-muted">
                    {s.category} · {s.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. SECURITY LOCK (PIN / Password + Biometrics) */}
      <section className="rounded-2xl border skin-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              {security.enabled ? (
                <ShieldCheck className="h-4 w-4 skin-encode-text" />
              ) : (
                <Lock className="h-4 w-4 skin-decode-text" />
              )}
              Security Lock
            </h2>
            <p className="mt-0.5 text-xs skin-text-muted">
              {security.enabled
                ? `${security.mode === 'pin' ? 'PIN' : 'Password'} lock is active${
                    security.webAuthnCredentialId ? ' · Biometrics enabled' : ''
                  }`
                : 'Off · Protect your saved history and cipher workspace'}
            </p>
          </div>

          {security.enabled && (
            <button
              type="button"
              onClick={onLockNow}
              className="skin-key flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Lock now</span>
            </button>
          )}
        </div>

        {lockMsg && (
          <p
            className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
              lockMsg.kind === 'ok' ? 'skin-encode-soft border' : 'skin-danger'
            }`}
          >
            {lockMsg.text}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingLock((v) => !v);
              setCredMode(security.mode);
              setLockMsg(null);
            }}
            className="skin-btn-decode min-h-[44px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap"
          >
            {security.enabled
              ? `Change ${security.mode === 'pin' ? 'PIN' : 'password'}`
              : 'Set PIN or password'}
          </button>

          {security.enabled && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleToggleBiometric()}
              className="skin-key flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold whitespace-nowrap disabled:opacity-40"
            >
              <Fingerprint className="h-4 w-4 skin-decode-text" />
              <span>
                {security.webAuthnCredentialId
                  ? 'Remove biometrics'
                  : bioAvailable
                    ? 'Enable fingerprint / face'
                    : 'Biometrics unavailable'}
              </span>
            </button>
          )}

          {security.enabled && (
            <button
              type="button"
              onClick={handleDisableLock}
              className="skin-danger flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold whitespace-nowrap"
            >
              <ShieldOff className="h-4 w-4" />
              <span>Turn off lock</span>
            </button>
          )}
        </div>

        {editingLock && (
          <form onSubmit={(e) => void handleSavePasscode(e)} className="mt-4 space-y-3 border-t skin-divider pt-4">
            <div className="skin-inset grid grid-cols-2 gap-1 rounded-xl border p-1">
              <button
                type="button"
                onClick={() => {
                  setCredMode('pin');
                  setNewSecret('');
                  setConfirmSecret('');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                  credMode === 'pin' ? 'skin-btn-decode' : 'skin-text-muted'
                }`}
              >
                Numeric PIN
              </button>
              <button
                type="button"
                onClick={() => {
                  setCredMode('password');
                  setNewSecret('');
                  setConfirmSecret('');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                  credMode === 'password' ? 'skin-btn-decode' : 'skin-text-muted'
                }`}
              >
                Password
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="password"
                inputMode={credMode === 'pin' ? 'numeric' : 'text'}
                value={newSecret}
                onChange={(e) => setNewSecret(e.target.value)}
                placeholder={credMode === 'pin' ? 'New PIN (4–12 digits)' : 'New password'}
                className="skin-inset min-h-[44px] rounded-xl border px-3.5 text-sm focus:outline-none"
              />
              <input
                type="password"
                inputMode={credMode === 'pin' ? 'numeric' : 'text'}
                value={confirmSecret}
                onChange={(e) => setConfirmSecret(e.target.value)}
                placeholder={credMode === 'pin' ? 'Confirm PIN' : 'Confirm password'}
                className="skin-inset min-h-[44px] rounded-xl border px-3.5 text-sm focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="skin-btn-encode min-h-[42px] rounded-xl px-5 text-xs font-semibold disabled:opacity-40"
              >
                {busy ? 'Securing…' : 'Save lock'}
              </button>
              <button
                type="button"
                onClick={() => setEditingLock(false)}
                className="skin-key min-h-[42px] rounded-xl border px-4 text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {security.enabled && (
          <div className="mt-4 border-t skin-divider pt-4">
            <label htmlFor="auto-lock-select" className="block text-xs font-medium skin-text-secondary">
              Auto-lock timing
            </label>
            <select
              id="auto-lock-select"
              value={security.autoLockMs}
              onChange={(e) => handleAutoLockChange(Number(e.target.value) as AutoLockOption)}
              className="skin-inset mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm focus:outline-none sm:max-w-xs"
            >
              {AUTO_LOCK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <p className="mt-3 text-[11px] leading-relaxed skin-text-muted">
          Your PIN or password is converted into a salted PBKDF2 hash locally—it is never stored in plain text or sent anywhere.
        </p>
      </section>

      {/* 3. QUICK-USE OVER SMS / WHATSAPP & APP INSTALL */}
      <section className="rounded-2xl border skin-surface p-4 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Smartphone className="h-4 w-4 skin-decode-text" />
          Quick-Use for WhatsApp & SMS
        </h2>
        <p className="mt-1 text-xs leading-relaxed skin-text-muted">
          In WhatsApp or SMS, select any message and tap <strong className="skin-text-secondary">Share → my decoder</strong> to open it straight here. You can also launch a compact floating mini window or pop it out in supported Chrome browsers.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenMiniWindow}
            className="skin-key flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold whitespace-nowrap"
          >
            <ExternalLink className="h-4 w-4 skin-decode-text" />
            <span>Open mini window</span>
          </button>

          {pipSupported && (
            <button
              type="button"
              onClick={onPopOutPiP}
              className="skin-key flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold whitespace-nowrap"
            >
              <PictureInPicture2 className="h-4 w-4 skin-encode-text" />
              <span>Pop out floating window</span>
            </button>
          )}

          {!isInstalled && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="skin-btn-decode flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Install App</span>
            </button>
          )}

          <a
            href="/my-decoder-icon-1024.png"
            download="my-decoder-icon.png"
            className="skin-key flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold whitespace-nowrap"
          >
            <ImageDown className="h-4 w-4 skin-decode-text" />
            <span>Download icon</span>
          </a>
        </div>
      </section>
    </div>
  );
}
