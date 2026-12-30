"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BrandSplash } from "@/components/brand/BrandSplash";
import { useAuth } from "@/lib/auth/AuthContext";

export interface PartnerAuthGuardProps {
  children: ReactNode;
  requireOnboardingComplete?: boolean;
}

/**
 * Guards authenticated partner routes across Firebase and local-demo modes.
 * Renders the calm monochromatic BrandSplash while resolving session or redirecting.
 */
export function PartnerAuthGuard({
  children,
  requireOnboardingComplete = true,
}: PartnerAuthGuardProps) {
  const router = useRouter();
  const { user, partner, loading } = useAuth();

  const needsOnboarding =
    requireOnboardingComplete && (!partner || !partner.onboardingCompleted);

  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user) {
      router.replace("/login");
      return;
    }
    if (needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [loading, user, needsOnboarding, router]);

  if (loading || !user || needsOnboarding) {
    return <BrandSplash />;
  }

  return <>{children}</>;
}
