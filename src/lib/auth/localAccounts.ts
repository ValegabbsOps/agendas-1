import { DEMO_OWNER_UID } from "@/lib/repositories/seed";

export const LOCAL_SESSION_KEY = "sched_local_session";
export const LOCAL_ACCOUNTS_KEY = "sched_local_accounts";
export const DEMO_PARTNER_EMAIL = "owner@mayfairatelier.co.uk";
export const DEMO_PARTNER_DISPLAY_NAME = "Mayfair Atelier";

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string | null;
}

export interface LocalAccountRecord {
  uid: string;
  email: string;
  displayName: string | null;
  passwordHash: string;
  createdAt: string;
}

let inMemorySession: AuthUser | null = null;
let inMemoryAccounts: LocalAccountRecord[] = [];

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

function fallbackDigest(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

/**
 * Lightweight client-side digest strictly for local-demo simulation so
 * demo passwords are not written verbatim into localStorage.
 */
async function hashLocalPassword(email: string, password: string): Promise<string> {
  const payload = `sched-demo:${normaliseEmail(email)}:${password}`;
  if (typeof globalThis.crypto?.subtle?.digest === "function") {
    try {
      const encoded = new TextEncoder().encode(payload);
      const buffer = await globalThis.crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      return fallbackDigest(payload);
    }
  }
  return fallbackDigest(payload);
}

export function readLocalSession(): AuthUser | null {
  if (!canUseStorage()) {
    return inMemorySession;
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (typeof parsed.uid === "string" && typeof parsed.email === "string") {
      return {
        uid: parsed.uid,
        email: parsed.email,
        displayName:
          typeof parsed.displayName === "string" ? parsed.displayName : null,
      };
    }
    return null;
  } catch {
    return inMemorySession;
  }
}

export function writeLocalSession(user: AuthUser | null): void {
  inMemorySession = user;
  if (!canUseStorage()) {
    return;
  }
  try {
    if (!user) {
      window.localStorage.removeItem(LOCAL_SESSION_KEY);
    } else {
      window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage quota/privacy restrictions in local-demo mode.
  }
}

function readLocalAccounts(): LocalAccountRecord[] {
  if (!canUseStorage()) {
    return inMemoryAccounts;
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (entry): entry is LocalAccountRecord =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as LocalAccountRecord).uid === "string" &&
        typeof (entry as LocalAccountRecord).email === "string" &&
        typeof (entry as LocalAccountRecord).passwordHash === "string",
    );
  } catch {
    return inMemoryAccounts;
  }
}

function writeLocalAccounts(accounts: LocalAccountRecord[]): void {
  inMemoryAccounts = accounts;
  if (!canUseStorage()) {
    return;
  }
  try {
    window.localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota/privacy restrictions in local-demo mode.
  }
}

export function createDemoSessionUser(): AuthUser {
  return {
    uid: DEMO_OWNER_UID,
    email: DEMO_PARTNER_EMAIL,
    displayName: DEMO_PARTNER_DISPLAY_NAME,
  };
}

export async function registerLocalAccount(
  email: string,
  password: string,
  displayName?: string,
): Promise<{ user: AuthUser } | { errorCode: "emailAlreadyInUse" }> {
  const normEmail = normaliseEmail(email);
  const accounts = readLocalAccounts();

  if (
    normEmail === DEMO_PARTNER_EMAIL ||
    accounts.some((account) => normaliseEmail(account.email) === normEmail)
  ) {
    return { errorCode: "emailAlreadyInUse" };
  }

  const uid =
    typeof globalThis.crypto?.randomUUID === "function"
      ? `local-${globalThis.crypto.randomUUID().slice(0, 12)}`
      : `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const cleanName = displayName?.trim() || null;
  const passwordHash = await hashLocalPassword(normEmail, password);
  const newAccount: LocalAccountRecord = {
    uid,
    email: normEmail,
    displayName: cleanName,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeLocalAccounts([...accounts, newAccount]);

  const sessionUser: AuthUser = {
    uid: newAccount.uid,
    email: newAccount.email,
    displayName: newAccount.displayName,
  };
  writeLocalSession(sessionUser);
  return { user: sessionUser };
}

export async function authenticateLocalAccount(
  email: string,
  password: string,
): Promise<{ user: AuthUser } | { errorCode: "invalidCredentials" }> {
  const normEmail = normaliseEmail(email);
  const accounts = readLocalAccounts();
  const account = accounts.find(
    (entry) => normaliseEmail(entry.email) === normEmail,
  );
  if (!account) {
    return { errorCode: "invalidCredentials" };
  }

  const candidateHash = await hashLocalPassword(normEmail, password);
  if (candidateHash !== account.passwordHash) {
    return { errorCode: "invalidCredentials" };
  }

  const sessionUser: AuthUser = {
    uid: account.uid,
    email: account.email,
    displayName: account.displayName,
  };
  writeLocalSession(sessionUser);
  return { user: sessionUser };
}
