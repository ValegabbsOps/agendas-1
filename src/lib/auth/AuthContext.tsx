"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";
import { getDataMode, getRepository, type DataMode } from "@/lib/repositories";
import {
  authenticateLocalAccount,
  createDemoSessionUser,
  readLocalSession,
  registerLocalAccount,
  writeLocalSession,
  type AuthUser,
} from "@/lib/auth/localAccounts";
import type { PartnerProfile } from "@/types/domain";

export type { AuthUser } from "@/lib/auth/localAccounts";
export type AuthMode = DataMode;

export type AuthErrorCode =
  | "invalidCredentials"
  | "emailAlreadyInUse"
  | "weakPassword"
  | "popupClosed"
  | "googleUnavailable"
  | "demoUnavailable"
  | "networkError"
  | "generic";

export class AuthError extends Error {
  public readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message?: string) {
    super(message ?? code);
    this.name = "AuthError";
    this.code = code;
  }
}

export interface AuthContextValue {
  user: AuthUser | null;
  partner: PartnerProfile | null;
  loading: boolean;
  authMode: AuthMode;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInDemoPartner: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshPartner: () => Promise<PartnerProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(error: unknown): AuthError {
  if (error instanceof AuthError) {
    return error;
  }
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-email":
      return new AuthError("invalidCredentials");
    case "auth/email-already-in-use":
      return new AuthError("emailAlreadyInUse");
    case "auth/weak-password":
      return new AuthError("weakPassword");
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return new AuthError("popupClosed");
    case "auth/network-request-failed":
      return new AuthError("networkError");
    default:
      return new AuthError("generic");
  }
}

export interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const authMode: AuthMode = useMemo(() => getDataMode(), []);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPartnerForUid = useCallback(async (uid: string): Promise<PartnerProfile | null> => {
    try {
      return await getRepository().getPartnerByOwnerUid(uid);
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (authMode === "firebase" && isFirebaseConfigured()) {
      const auth = getFirebaseAuth();
      if (!auth) {
        queueMicrotask(() => {
          if (active) {
            setUser(null);
            setPartner(null);
            setLoading(false);
          }
        });
        return () => {
          active = false;
        };
      }

      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (!active) {
          return;
        }
        if (!fbUser) {
          setUser(null);
          setPartner(null);
          setLoading(false);
          return;
        }

        const nextUser: AuthUser = {
          uid: fbUser.uid,
          email: fbUser.email ?? "",
          displayName: fbUser.displayName ?? null,
        };
        const fetchedPartner = await loadPartnerForUid(fbUser.uid);
        if (!active) {
          return;
        }
        setUser(nextUser);
        setPartner(fetchedPartner);
        setLoading(false);
      });

      return () => {
        active = false;
        unsubscribe();
      };
    }

    // Local Demo hydration.
    async function hydrateLocal() {
      const session = readLocalSession();
      if (!session) {
        if (active) {
          setUser(null);
          setPartner(null);
          setLoading(false);
        }
        return;
      }

      const fetchedPartner = await loadPartnerForUid(session.uid);
      if (active) {
        setUser(session);
        setPartner(fetchedPartner);
        setLoading(false);
      }
    }

    void hydrateLocal();

    return () => {
      active = false;
    };
  }, [authMode, loadPartnerForUid]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<void> => {
      if (authMode === "firebase") {
        const auth = getFirebaseAuth();
        if (!auth) {
          throw new AuthError("networkError");
        }
        try {
          const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
          const nextUser: AuthUser = {
            uid: cred.user.uid,
            email: cred.user.email ?? email.trim(),
            displayName: cred.user.displayName ?? null,
          };
          const fetchedPartner = await loadPartnerForUid(cred.user.uid);
          setUser(nextUser);
          setPartner(fetchedPartner);
          return;
        } catch (error) {
          throw mapFirebaseAuthError(error);
        }
      }

      const result = await authenticateLocalAccount(email, password);
      if ("errorCode" in result) {
        throw new AuthError(result.errorCode);
      }
      const fetchedPartner = await loadPartnerForUid(result.user.uid);
      setUser(result.user);
      setPartner(fetchedPartner);
    },
    [authMode, loadPartnerForUid],
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string,
    ): Promise<void> => {
      if (authMode === "firebase") {
        const auth = getFirebaseAuth();
        if (!auth) {
          throw new AuthError("networkError");
        }
        try {
          const cred = await createUserWithEmailAndPassword(
            auth,
            email.trim(),
            password,
          );
          const cleanName = displayName?.trim();
          if (cleanName) {
            await updateProfile(cred.user, { displayName: cleanName }).catch(
              () => undefined,
            );
          }
          const nextUser: AuthUser = {
            uid: cred.user.uid,
            email: cred.user.email ?? email.trim(),
            displayName: cleanName ?? cred.user.displayName ?? null,
          };
          setUser(nextUser);
          setPartner(null);
          return;
        } catch (error) {
          throw mapFirebaseAuthError(error);
        }
      }

      const result = await registerLocalAccount(email, password, displayName);
      if ("errorCode" in result) {
        throw new AuthError(result.errorCode);
      }
      setUser(result.user);
      setPartner(null);
    },
    [authMode],
  );

  const signInWithGoogle = useCallback(async (): Promise<void> => {
    if (authMode !== "firebase") {
      throw new AuthError("googleUnavailable");
    }
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new AuthError("networkError");
    }
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const nextUser: AuthUser = {
        uid: cred.user.uid,
        email: cred.user.email ?? "",
        displayName: cred.user.displayName ?? null,
      };
      const fetchedPartner = await loadPartnerForUid(cred.user.uid);
      setUser(nextUser);
      setPartner(fetchedPartner);
    } catch (error) {
      throw mapFirebaseAuthError(error);
    }
  }, [authMode, loadPartnerForUid]);

  const signInDemoPartner = useCallback(async (): Promise<void> => {
    if (authMode !== "local-demo") {
      throw new AuthError("demoUnavailable");
    }
    const demoUser = createDemoSessionUser();
    writeLocalSession(demoUser);
    const fetchedPartner = await loadPartnerForUid(demoUser.uid);
    setUser(demoUser);
    setPartner(fetchedPartner);
  }, [authMode, loadPartnerForUid]);

  const signOut = useCallback(async (): Promise<void> => {
    if (authMode === "firebase") {
      const auth = getFirebaseAuth();
      if (auth) {
        await firebaseSignOut(auth);
      }
    } else {
      writeLocalSession(null);
    }
    setUser(null);
    setPartner(null);
  }, [authMode]);

  const refreshPartner = useCallback(async (): Promise<PartnerProfile | null> => {
    const activeUid =
      user?.uid ?? (authMode === "local-demo" ? readLocalSession()?.uid : undefined);
    if (!activeUid) {
      setPartner(null);
      return null;
    }
    const fetchedPartner = await loadPartnerForUid(activeUid);
    setPartner(fetchedPartner);
    return fetchedPartner;
  }, [authMode, loadPartnerForUid, user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      partner,
      loading,
      authMode,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signInDemoPartner,
      signOut,
      refreshPartner,
    }),
    [
      user,
      partner,
      loading,
      authMode,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signInDemoPartner,
      signOut,
      refreshPartner,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
