import { HomeValidationView } from "@/components/home/HomeValidationView";
import { getDataMode } from "@/lib/repositories";

export default function HomePage() {
  const dataMode = getDataMode();
  return <HomeValidationView dataMode={dataMode} />;
}
