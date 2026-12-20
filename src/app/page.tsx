import { HomeExperience } from "@/components/HomeExperience";
import { getActiveSeason, getNewYearDisplayYear } from "@/lib/season";

// Dynamic so Vercel switches automatically from Christmas -> New Year on Dec 26
// without requiring a redeploy.
export const dynamic = "force-dynamic";

export default function HomePage() {
  const season = getActiveSeason();
  const newYearLabel = getNewYearDisplayYear();

  return (
    <HomeExperience
      season={season}
      newYearLabel={newYearLabel}
      initialOccasion={season}
    />
  );
}
