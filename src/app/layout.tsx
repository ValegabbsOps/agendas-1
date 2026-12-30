import type { Metadata } from "next";
// impeccable-disable-next-line overused-font -- mandated by master spec
import { Inter, JetBrains_Mono } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Agenda Studio — Multi-tenant Scheduling SaaS",
  description:
    "Intelligent multi-tenant scheduling workspace with accessible Oklab branding, 5-level heatmap calendar, and zero-login bookings.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-foreground flex flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
