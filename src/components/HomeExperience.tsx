"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  DEFAULT_TREE_APPEARANCE,
  getNextNewYearLabel,
  type TreeAppearance,
  type TreeOccasionId,
} from "@/lib/styles";
import type { LockedGiftDTO } from "@/lib/types";
import {
  playToggleChime,
  startAmbientMusic,
  stopAmbientMusic,
} from "@/lib/sound";
import { GiftTreeCanvas } from "./three/GiftTreeCanvas";
import { TopBar } from "./TopBar";
import { CreateTreeSheet } from "./CreateTreeSheet";
import { HelpModal } from "./HelpModal";
import { SkyBackdrop } from "./SkyBackdrop";
import { BuilderBadge } from "./BuilderBadge";
import { OwnerCodeModal } from "./OwnerCodeModal";

// Purely decorative showcase gift boxes on the landing page preview tree.
const SHOWCASE_GIFTS: LockedGiftDTO[] = [
  {
    id: "showcase-1",
    style: "cube-polka-cranberry",
    boxShape: "cube",
    boxPattern: "polka",
    boxColor: "cranberry",
    ribbonColor: "champagne",
    sticker: "star",
    slotIndex: 0,
    createdAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "showcase-2",
    style: "flat-stripes-oat-cream",
    boxShape: "flat",
    boxPattern: "stripes",
    boxColor: "oat-cream",
    ribbonColor: "berry",
    sticker: "for-you",
    slotIndex: 1,
    createdAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "showcase-3",
    style: "heart-glossy-blush",
    boxShape: "heart",
    boxPattern: "glossy",
    boxColor: "blush",
    ribbonColor: "rose-gold",
    sticker: "heart",
    slotIndex: 2,
    createdAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "showcase-4",
    style: "hex-snowflakes-periwinkle",
    boxShape: "hex",
    boxPattern: "snowflakes",
    boxColor: "periwinkle",
    ribbonColor: "pearl",
    sticker: "snowflake",
    slotIndex: 3,
    createdAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "showcase-5",
    style: "pillow-marble-sage-mist",
    boxShape: "pillow",
    boxPattern: "marble",
    boxColor: "sage-mist",
    ribbonColor: "champagne",
    sticker: "sparkle",
    slotIndex: 4,
    createdAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "showcase-6",
    style: "flat-stars-marigold",
    boxShape: "flat",
    boxPattern: "stars",
    boxColor: "marigold",
    ribbonColor: "obsidian",
    sticker: "none",
    slotIndex: 5,
    createdAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "showcase-7",
    style: "cube-holographic-lilac",
    boxShape: "cube",
    boxPattern: "holographic",
    boxColor: "lilac",
    ribbonColor: "pearl",
    sticker: "moon",
    slotIndex: 6,
    createdAt: "2026-12-20T00:00:00.000Z",
  },
];

interface HomeExperienceProps {
  season?: "christmas" | "new-year";
  newYearLabel?: string;
  initialCreateOpen?: boolean;
  initialOccasion?: TreeOccasionId;
}

export function HomeExperience({
  season = "christmas",
  newYearLabel,
  initialCreateOpen = false,
  initialOccasion,
}: HomeExperienceProps) {
  const isNewYearSeason = season === "new-year";
  const resolvedYear = newYearLabel ?? getNextNewYearLabel();
  const defaultOccasion = initialOccasion ?? (isNewYearSeason ? "new-year" : "christmas");

  const [occasion, setOccasion] = useState<TreeOccasionId>(defaultOccasion);
  const [appearance, setAppearance] = useState<TreeAppearance>(() =>
    defaultOccasion === "new-year"
      ? {
          ...DEFAULT_TREE_APPEARANCE,
          glaze: "midnight-ink",
          lights: "cascade",
          topper: "star",
          background: "twilight-stars",
        }
      : DEFAULT_TREE_APPEARANCE,
  );
  const [createOpen, setCreateOpen] = useState(initialCreateOpen);
  const [helpOpen, setHelpOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopAmbientMusic();
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden">
      <SkyBackdrop background={appearance.background} />
      <TopBar
        soundEnabled={soundEnabled}
        onToggleSound={() => {
          const next = !soundEnabled;
          setSoundEnabled(next);
          if (next) {
            startAmbientMusic();
            playToggleChime(true);
          } else {
            stopAmbientMusic();
          }
        }}
        onOpenHelp={() => setHelpOpen(true)}
      />

      {/* Full-bleed interactive 3D tree */}
      <div className="absolute inset-0">
        <GiftTreeCanvas
          appearance={appearance}
          gifts={SHOWCASE_GIFTS}
          isUnlocked={false}
          fireworksEnabled={isNewYearSeason}
          layoutMode={createOpen ? "sheet-open" : "home"}
          onLockedGiftClick={() =>
            showToast("Make your own tree to collect real sealed gifts.")
          }
        />
      </div>

      {/* Subtle landing overlay when creation drawer is closed */}
      {!createOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center bg-gradient-to-t from-[#0c1322]/96 via-[#0c1322]/76 to-transparent px-5 pb-8 pt-20 text-center sm:pb-10">
          <h1 className="max-w-3xl font-serif text-[34px] font-medium leading-[1.08] tracking-[-0.025em] text-[#faf5ec] sm:text-[44px]">
            {isNewYearSeason ? (
              <>
                Ring in {resolvedYear}{" "}
                <span className="italic text-[#f0dba6]">together.</span>
              </>
            ) : (
              <>
                Let your friends{" "}
                <span className="italic text-[#f0dba6]">fill your tree.</span>
              </>
            )}
          </h1>
          <p className="mt-2.5 max-w-md text-[14px] leading-relaxed text-[#c6d1e3] sm:text-[15px]">
            {isNewYearSeason
              ? `Share one link. Friends tuck secret wishes for ${resolvedYear} inside — sealed until midnight on January 1.`
              : "Share one link. They wrap a gift with a message inside — locked tight on the server until Christmas."}
          </p>

          <div className="pointer-events-auto mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setOccasion(isNewYearSeason ? "new-year" : "christmas");
                setCreateOpen(true);
              }}
              className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-7 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(194,65,82,0.38)] transition hover:brightness-110"
            >
              <Sparkles className="h-4 w-4" />
              {isNewYearSeason ? `Make my ${resolvedYear} tree` : "Make my tree"}
            </button>
            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              className="px-2.5 py-2 text-xs font-medium text-[#d5deed] underline decoration-[#d5deed]/35 underline-offset-4 transition hover:text-[#f0dba6]"
            >
              Open with code
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full border border-[#dfbe76]/35 bg-[#121a2d]/92 px-4 py-2 text-xs font-medium text-[#faf5ec] shadow-xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}

      <CreateTreeSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        appearance={appearance}
        onChangeAppearance={setAppearance}
        occasion={occasion}
        onChangeOccasion={setOccasion}
        season={season}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <OwnerCodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
      />

      <BuilderBadge className="fixed bottom-3 left-4 z-20 sm:left-7" />
    </main>
  );
}
