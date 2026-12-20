import type { Metadata } from "next";
import { HomeExperience } from "@/components/HomeExperience";
import { getActiveSeason, getNewYearDisplayYear } from "@/lib/season";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Make your tree",
  description:
    "Design your Gift Tree, pick an unlock date, and share one link with friends.",
};

export default function CreateTreePage() {
  const season = getActiveSeason();
  const newYearLabel = getNewYearDisplayYear();

  return (
    <HomeExperience
      season={season}
      newYearLabel={newYearLabel}
      initialCreateOpen
      initialOccasion={season}
    />
  );
}
