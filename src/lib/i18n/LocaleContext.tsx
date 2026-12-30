"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Locale as DateFnsLocale } from "date-fns";
import { enGB } from "@/lib/i18n/dictionaries/en-GB";
import { ptBR } from "@/lib/i18n/dictionaries/pt-BR";
import { getDateFnsLocale } from "@/lib/i18n/formatters";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  type Dictionary,
  type Locale,
} from "@/lib/i18n/types";

const DICTIONARIES: Record<Locale, Dictionary> = {
  "en-GB": enGB,
  "pt-BR": ptBR,
};

function isSupportedLocale(value: string | null | undefined): value is Locale {
  return value === "en-GB" || value === "pt-BR";
}

function readStoredLocale(): Locale | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(stored)) {
      return stored;
    }
    const cookieMatch = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${LOCALE_COOKIE_NAME}=`));
    const cookieVal = cookieMatch?.split("=")[1];
    if (isSupportedLocale(cookieVal)) {
      return cookieVal;
    }
  } catch {
    return null;
  }
  return null;
}

function persistLocale(locale: Locale): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore storage write errors in restricted browsing contexts.
  }
}

let inMemoryLocale: Locale | null = null;
const localeListeners = new Set<() => void>();

function subscribeLocale(listener: () => void): () => void {
  localeListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      localeListeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === LOCALE_STORAGE_KEY) {
      inMemoryLocale = isSupportedLocale(event.newValue)
        ? event.newValue
        : null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    localeListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getClientLocaleSnapshot(fallback: Locale): Locale {
  if (inMemoryLocale) {
    return inMemoryLocale;
  }
  const stored = readStoredLocale();
  return stored ?? fallback;
}

function notifyLocaleListeners(): void {
  for (const listener of localeListeners) {
    listener();
  }
}

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Dictionary;
  dateLocale: DateFnsLocale;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export interface LocaleProviderProps {
  children: ReactNode;
  initialLocale?: Locale;
}

export function LocaleProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: LocaleProviderProps) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    () => getClientLocaleSnapshot(initialLocale),
    () => initialLocale,
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    inMemoryLocale = next;
    persistLocale(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
    notifyLocaleListeners();
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: DICTIONARIES[locale],
      dateLocale: getDateFnsLocale(locale),
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return context;
}
