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
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const stored = readStoredLocale();
    if (stored && stored !== initialLocale) {
      setLocaleState(stored);
      document.documentElement.lang = stored;
    } else {
      document.documentElement.lang = initialLocale;
    }
  }, [initialLocale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    persistLocale(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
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
