"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { DEFAULT_LOCALE } from "@/lib/i18n/types";

export interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <LocaleProvider initialLocale={DEFAULT_LOCALE}>
        <TooltipProvider delayDuration={150}>
          {children}
          <Toaster position="bottom-right" richColors />
        </TooltipProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
