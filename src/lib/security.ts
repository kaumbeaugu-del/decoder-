export type LockCredentialMode = 'pin' | 'password';

export type AutoLockOption = 0 | 60000 | 300000 | 900000 | -1;

export interface SecurityConfig {
  enabled: boolean;
  mode: LockCredentialMode;
  salt: string;
  hash: string;
  iterations: number;
  webAuthnCredentialId: string | null;
  autoLockMs: AutoLockOption;
  failedAttempts: number;
  lockedUntil: number;
}

export const SECURITY_STORAGE_KEY = 'my_decoder_security_v1';
const PBKDF2_ITERATIONS = 120000;
const MAX_ATTEMPTS_BEFORE_COOLDOWN = 5;
const COOLDOWN_MS = 30000;

export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  enabled: false,
  mode: 'pin',
  salt: '',
  hash: '',
  iterations: PBKDF2_ITERATIONS,
  webAuthnCredentialId: null,
  autoLockMs: 60000,
  failedAttempts: 0,
  lockedUntil: 0,
};

export const AUTO_LOCK_OPTIONS: {value: AutoLockOption; label: string}[] = [
  {value: 0, label: 'Immediately when app hides'},
  {value: 60000, label: 'After 1 minute'},
  {value: 300000, label: 'After 5 minutes'},
  {value: 900000, label: 'After 15 minutes'},
  {value: -1, label: 'Only on app open / manual lock'},
];

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function loadSecurityConfig(): SecurityConfig {
  if (typeof window === 'undefined') return DEFAULT_SECURITY_CONFIG;
  try {
    const raw = window.localStorage.getItem(SECURITY_STORAGE_KEY);
    if (!raw) return DEFAULT_SECURITY_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SecurityConfig>;
    return {
      ...DEFAULT_SECURITY_CONFIG,
      ...parsed,
      enabled: Boolean(parsed.enabled && parsed.hash && parsed.salt),
      mode: parsed.mode === 'password' ? 'password' : 'pin',
      iterations:
        typeof parsed.iterations === 'number' && parsed.iterations >= 10000
          ? parsed.iterations
          : PBKDF2_ITERATIONS,
      webAuthnCredentialId:
        typeof parsed.webAuthnCredentialId === 'string'
          ? parsed.webAuthnCredentialId
          : null,
      autoLockMs: [0, 60000, 300000, 900000, -1].includes(parsed.autoLockMs as number)
        ? (parsed.autoLockMs as AutoLockOption)
        : 60000,
      failedAttempts:
        typeof parsed.failedAttempts === 'number' && parsed.failedAttempts >= 0
          ? parsed.failedAttempts
          : 0,
      lockedUntil:
        typeof parsed.lockedUntil === 'number' && parsed.lockedUntil >= 0
          ? parsed.lockedUntil
          : 0,
    };
  } catch {
    return DEFAULT_SECURITY_CONFIG;
  }
}

export function saveSecurityConfig(config: SecurityConfig): void {
  try {
    window.localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSecurityConfig(): void {
  try {
    window.localStorage.removeItem(SECURITY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function deriveHash(secret: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    {name: 'PBKDF2'},
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return bytesToBase64(new Uint8Array(derived));
}

export async function createCredentialHash(secret: string): Promise<{
  salt: string;
  hash: string;
  iterations: number;
}> {
  const saltBuffer = new ArrayBuffer(16);
  const salt = new Uint8Array(saltBuffer);
  crypto.getRandomValues(salt);
  const hash = await deriveHash(secret, salt, PBKDF2_ITERATIONS);
  return {
    salt: bytesToBase64(salt),
    hash,
    iterations: PBKDF2_ITERATIONS,
  };
}

export async function verifyCredential(
  secret: string,
  config: SecurityConfig,
): Promise<{ok: boolean; updatedConfig: SecurityConfig; waitSeconds: number}> {
  const now = Date.now();
  if (config.lockedUntil > now) {
    return {
      ok: false,
      updatedConfig: config,
      waitSeconds: Math.ceil((config.lockedUntil - now) / 1000),
    };
  }

  if (!config.salt || !config.hash) {
    return {ok: false, updatedConfig: config, waitSeconds: 0};
  }

  const salt = base64ToBytes(config.salt);
  const candidate = await deriveHash(secret, salt, config.iterations);
  const matched = constantTimeEqual(candidate, config.hash);

  if (matched) {
    const updated: SecurityConfig = {
      ...config,
      failedAttempts: 0,
      lockedUntil: 0,
    };
    saveSecurityConfig(updated);
    return {ok: true, updatedConfig: updated, waitSeconds: 0};
  }

  const nextAttempts = config.failedAttempts + 1;
  const shouldThrottle = nextAttempts >= MAX_ATTEMPTS_BEFORE_COOLDOWN;
  const updated: SecurityConfig = {
    ...config,
    failedAttempts: shouldThrottle ? 0 : nextAttempts,
    lockedUntil: shouldThrottle ? now + COOLDOWN_MS : 0,
  };
  saveSecurityConfig(updated);
  return {
    ok: false,
    updatedConfig: updated,
    waitSeconds: shouldThrottle ? Math.ceil(COOLDOWN_MS / 1000) : 0,
  };
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!window.PublicKeyCredential || !navigator.credentials) return false;
  if (!window.isSecureContext) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerBiometric(): Promise<{
  credentialId: string | null;
  error: string | null;
}> {
  try {
    const available = await isBiometricAvailable();
    if (!available) {
      return {
        credentialId: null,
        error: 'Fingerprint or face unlock is not available on this browser or device.',
      };
    }

    const challengeBuffer = new ArrayBuffer(32);
    const challenge = new Uint8Array(challengeBuffer);
    crypto.getRandomValues(challenge);

    const userIdBuffer = new ArrayBuffer(16);
    const userId = new Uint8Array(userIdBuffer);
    crypto.getRandomValues(userId);

    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'my decoder',
          id: window.location.hostname,
        },
        user: {
          id: userId,
          name: 'local-user@my-decoder',
          displayName: 'my decoder user',
        },
        pubKeyCredParams: [
          {alg: -7, type: 'public-key'}, // ES256
          {alg: -257, type: 'public-key'}, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!cred) {
      return {credentialId: null, error: 'Biometric setup was cancelled.'};
    }

    return {
      credentialId: bytesToBase64(new Uint8Array(cred.rawId)),
      error: null,
    };
  } catch {
    return {
      credentialId: null,
      error: 'Could not enable biometric unlock here. You can still use your PIN or password.',
    };
  }
}

export async function verifyBiometric(credentialId: string): Promise<boolean> {
  try {
    const available = await isBiometricAvailable();
    if (!available) return false;

    const challengeBuffer = new ArrayBuffer(32);
    const challenge = new Uint8Array(challengeBuffer);
    crypto.getRandomValues(challenge);

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64ToBytes(credentialId),
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    return Boolean(assertion);
  } catch {
    return false;
  }
}
