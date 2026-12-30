import { PartnerAuthGuard } from "@/components/auth/PartnerAuthGuard";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export default function OnboardingPage() {
  return (
    <PartnerAuthGuard requireOnboardingComplete={false}>
      <OnboardingWizard />
    </PartnerAuthGuard>
  );
}
