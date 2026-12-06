import { createSampleSessions } from '../data/positions';
import { SessionRecord, VaultPayload } from '../types';

const GUEST_VAULT_KEY = 'aurapulse_vault_guest';
const ACTIVE_USER_KEY = 'aurapulse_active_user';
const VAULT_PREFIX = 'aurapulse_vault_';

export const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

export function normalizeGmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidGmail(email: string): boolean {
  return GMAIL_REGEX.test(email.trim());
}

export function getVaultKey(gmail: string | null): string {
  if (!gmail) return GUEST_VAULT_KEY;
  return `${VAULT_PREFIX}${normalizeGmail(gmail)}`;
}

// Deterministic client-side SHA-256 hash using Web Crypto with safe fallback
export async function hashPassword(password: string, saltEmail: string): Promise<string> {
  const input = `${normalizeGmail(saltEmail)}::aurapulse::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic FNV-1a style hash if crypto.subtle unavailable
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export function getActiveUserEmail(): string | null {
  try {
    const stored = localStorage.getItem(ACTIVE_USER_KEY);
    if (!stored) return null;
    const normalized = normalizeGmail(stored);
    if (!isValidGmail(normalized)) return null;
    // Verify vault actually exists
    if (!localStorage.getItem(getVaultKey(normalized))) return null;
    return normalized;
  } catch {
    return null;
  }
}

export function setActiveUserEmail(gmail: string | null): void {
  try {
    if (gmail) {
      localStorage.setItem(ACTIVE_USER_KEY, normalizeGmail(gmail));
    } else {
      localStorage.removeItem(ACTIVE_USER_KEY);
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadSessionsForUser(gmail: string | null): SessionRecord[] {
  const key = getVaultKey(gmail);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      if (gmail === null) {
        // First visit in Guest Mode: seed with 3 realistic sample sessions
        const samples = createSampleSessions();
        const guestVault: VaultPayload = {
          email: null,
          sessions: samples,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(key, JSON.stringify(guestVault));
        return samples;
      }
      return [];
    }
    const parsed = JSON.parse(raw) as VaultPayload;
    return Array.isArray(parsed.sessions) ? parsed.sessions : [];
  } catch {
    return gmail === null ? createSampleSessions() : [];
  }
}

export function saveSessionsForUser(gmail: string | null, sessions: SessionRecord[]): void {
  const key = getVaultKey(gmail);
  try {
    const raw = localStorage.getItem(key);
    let payload: VaultPayload;
    if (raw) {
      const existing = JSON.parse(raw) as VaultPayload;
      payload = {
        ...existing,
        sessions,
      };
    } else {
      payload = {
        email: gmail ? normalizeGmail(gmail) : null,
        sessions,
        createdAt: new Date().toISOString(),
      };
    }
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage write error
  }
}

export async function registerPrivateAccount(
  rawEmail: string,
  password: string
): Promise<{ ok: boolean; error?: string; email?: string }> {
  const email = normalizeGmail(rawEmail);
  if (!isValidGmail(email)) {
    return { ok: false, error: 'Please enter a valid @gmail.com address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const key = getVaultKey(email);
  if (localStorage.getItem(key)) {
    return { ok: false, error: 'An account for this Gmail already exists. Please sign in.' };
  }

  const passwordHash = await hashPassword(password, email);
  const vault: VaultPayload = {
    email,
    passwordHash,
    sessions: [],
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(key, JSON.stringify(vault));
  setActiveUserEmail(email);
  return { ok: true, email };
}

export async function signInPrivateAccount(
  rawEmail: string,
  password: string
): Promise<{ ok: boolean; error?: string; email?: string }> {
  const email = normalizeGmail(rawEmail);
  if (!isValidGmail(email)) {
    return { ok: false, error: 'Only @gmail.com addresses are permitted.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const key = getVaultKey(email);
  const raw = localStorage.getItem(key);
  if (!raw) {
    return { ok: false, error: 'No private vault found for this Gmail. Create an account first.' };
  }

  try {
    const vault = JSON.parse(raw) as VaultPayload;
    const candidateHash = await hashPassword(password, email);
    if (vault.passwordHash !== candidateHash) {
      return { ok: false, error: 'Incorrect password for this private vault.' };
    }
    setActiveUserEmail(email);
    return { ok: true, email };
  } catch {
    return { ok: false, error: 'Unable to unlock this vault.' };
  }
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
