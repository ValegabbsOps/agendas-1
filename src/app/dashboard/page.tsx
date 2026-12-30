import { PartnerAuthGuard } from "@/components/auth/PartnerAuthGuard";
import { DashboardView } from "@/components/dashboard/DashboardView";

export default function DashboardPage() {
  return (
    <PartnerAuthGuard requireOnboardingComplete={true}>
      <DashboardView />
    </PartnerAuthGuard>
  );
}
