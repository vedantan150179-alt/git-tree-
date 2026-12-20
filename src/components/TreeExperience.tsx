"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Gift, Lock, PackageOpen, Share2 } from "lucide-react";
import {
  formatDateLong,
  formatDateTimeReadable,
  formatGiftCount,
  formatUnlockHeadline,
} from "@/lib/format";
import {
  playGiftDroppedChime,
  playLockedTap,
  playToggleChime,
  playUnwrapChord,
  startAmbientMusic,
  stopAmbientMusic,
} from "@/lib/sound";
import {
  DEFAULT_GIFT_STYLE,
  findTreeOccasion,
  getNextNewYearLabel,
  type GiftStyle,
  type TreeAppearance,
} from "@/lib/styles";
import type {
  LockedGiftDTO,
  TreeDetailResponse,
  TreePublicDTO,
  UnlockedGiftDTO,
} from "@/lib/types";
import { GiftTreeCanvas } from "./three/GiftTreeCanvas";
import { TopBar } from "./TopBar";
import { LeaveGiftSheet } from "./LeaveGiftSheet";
import { ShareSheet } from "./ShareSheet";
import { HelpModal } from "./HelpModal";
import { GiftMessageModal } from "./GiftMessageModal";
import { AllGiftsSheet } from "./AllGiftsSheet";
import { SkyBackdrop } from "./SkyBackdrop";
import { BuilderBadge } from "./BuilderBadge";
import { CustomizeTreeSheet } from "./CustomizeTreeSheet";
import { OwnerCodeModal } from "./OwnerCodeModal";

interface TreeExperienceProps {
  initialData: TreeDetailResponse;
  showWelcomeShare?: boolean;
}

export function TreeExperience({
  initialData,
  showWelcomeShare = false,
}: TreeExperienceProps) {
  const [data, setData] = useState<TreeDetailResponse>(initialData);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [ownerAccessCode, setOwnerAccessCode] = useState<string | null>(null);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [draftAppearance, setDraftAppearance] = useState<TreeAppearance | null>(
    null,
  );
  const [allGiftsOpen, setAllGiftsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(showWelcomeShare);
  const [helpOpen, setHelpOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [giftStyle, setGiftStyle] = useState<GiftStyle>(DEFAULT_GIFT_STYLE);
  const [openedGiftId, setOpenedGiftId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string>(`/t/${initialData.tree.slug}`);
  const [mounted, setMounted] = useState(false);

  // Align client countdown ticks with the authoritative server clock.
  const serverOffsetRef = useRef<number>(
    Date.parse(initialData.serverNow) - Date.now(),
  );
  const [serverNowMs, setServerNowMs] = useState<number>(() =>
    Date.parse(initialData.serverNow),
  );
  const unlockRetriesRef = useRef(0);
  const fetchingUnlockRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  useEffect(() => {
    setMounted(true);
    setShareUrl(`${window.location.origin}/t/${initialData.tree.slug}`);
    try {
      const savedToken = window.localStorage.getItem(
        `gift-tree:owner:${initialData.tree.slug}`,
      );
      if (savedToken) setOwnerToken(savedToken);
      const savedCode = window.localStorage.getItem(
        `gift-tree:code:${initialData.tree.slug}`,
      );
      if (savedCode) setOwnerAccessCode(savedCode);
    } catch {
      // ignore storage access issues
    }
    return () => {
      stopAmbientMusic();
    };
  }, [initialData.tree.slug]);

  const refreshTreeFromServer = useCallback(async () => {
    if (fetchingUnlockRef.current) return;
    fetchingUnlockRef.current = true;
    try {
      const res = await fetch(`/api/trees/${data.tree.slug}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const fresh = (await res.json()) as TreeDetailResponse;
      serverOffsetRef.current = Date.parse(fresh.serverNow) - Date.now();
      setServerNowMs(Date.parse(fresh.serverNow));
      setData(fresh);
      if (fresh.isUnlocked && !data.isUnlocked) {
        playUnwrapChord(soundEnabled);
        showToast("It's time! Your gifts just unlocked.");
      }
    } catch {
      // silent retry on transient glitch
    } finally {
      fetchingUnlockRef.current = false;
    }
  }, [data.isUnlocked, data.tree.slug, showToast, soundEnabled]);

  // Live countdown ticker + auto-fetch right when unlock moment arrives
  useEffect(() => {
    if (data.isUnlocked) return;
    const interval = window.setInterval(() => {
      const currentServerMs = Date.now() + serverOffsetRef.current;
      setServerNowMs(currentServerMs);

      const targetMs = Date.parse(data.tree.unlockAt);
      if (currentServerMs >= targetMs && unlockRetriesRef.current < 4) {
        unlockRetriesRef.current += 1;
        void refreshTreeFromServer();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [data.isUnlocked, data.tree.unlockAt, refreshTreeFromServer]);

  const savedAppearance: TreeAppearance = useMemo(
    () => ({
      glaze: data.tree.glaze,
      topper: data.tree.topper,
      lights: data.tree.lights,
      ornaments: data.tree.ornaments,
      floor: data.tree.floor,
      background: data.tree.background ?? "twilight-stars",
    }),
    [data.tree],
  );
  const appearance = draftAppearance ?? savedAppearance;

  const handleGiftAdded = useCallback(
    (newGift: LockedGiftDTO, unlockedNow: boolean) => {
      playGiftDroppedChime(soundEnabled);
      if (unlockedNow) {
        showToast("Your gift is on the tree and ready to open!");
        void refreshTreeFromServer();
      } else {
        setData((prev) => {
          if (prev.isUnlocked) return prev;
          return {
            ...prev,
            giftCount: prev.giftCount + 1,
            gifts: [...prev.gifts, newGift],
          };
        });
        showToast(
          `Gift placed! Sealed until ${formatDateLong(data.tree.unlockAt)}.`,
        );
      }
    },
    [data.tree.unlockAt, refreshTreeFromServer, showToast, soundEnabled],
  );

  const handleLockedClick = useCallback(() => {
    playLockedTap(soundEnabled);
    showToast(
      `Still sealed — opens ${formatDateTimeReadable(data.tree.unlockAt)}.`,
    );
  }, [data.tree.unlockAt, showToast, soundEnabled]);

  const handleUnlockedClick = useCallback(
    (gift: UnlockedGiftDTO) => {
      playUnwrapChord(soundEnabled);
      setOpenedGiftId(gift.id);
    },
    [soundEnabled],
  );

  const handleTreeSaved = useCallback(
    (updatedTree: TreePublicDTO) => {
      setData((prev) => ({ ...prev, tree: updatedTree }));
      setDraftAppearance(null);
      showToast("Your tree look has been saved!");
    },
    [showToast],
  );

  const anySheetOpen = leaveOpen || allGiftsOpen || customizeOpen;
  const countdownText = formatUnlockHeadline(
    data.tree.unlockAt,
    serverNowMs,
    mounted ? undefined : "UTC",
  );
  const madeOnText = formatDateLong(
    data.tree.createdAt,
    mounted ? undefined : "UTC",
  );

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
        onOpenShare={() => setShareOpen(true)}
        onOpenCustomize={
          ownerToken
            ? () => {
                setDraftAppearance(savedAppearance);
                setCustomizeOpen(true);
              }
            : undefined
        }
        showMakeOwn={!ownerToken}
      />

      {/* Full-bleed interactive 3D Christmas tree */}
      <div className="absolute inset-0">
        <GiftTreeCanvas
          appearance={appearance}
          gifts={data.gifts}
          isUnlocked={data.isUnlocked}
          openedGiftId={openedGiftId}
          previewGift={leaveOpen ? giftStyle : null}
          fireworksEnabled={data.tree.occasion === "new-year"}
          layoutMode={anySheetOpen ? "sheet-open" : "tree"}
          onLockedGiftClick={handleLockedClick}
          onUnlockedGiftClick={handleUnlockedClick}
        />
      </div>

      {/* Bottom-left editorial panel on desktop / Bottom dock on mobile */}
      {!anySheetOpen && (
        <section
          aria-label="Tree details"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0d1424]/92 via-[#0d1424]/60 to-transparent px-4 pb-3.5 pt-16 sm:px-7 md:inset-x-auto md:bottom-11 md:left-8 md:w-[340px] md:bg-none md:p-0"
        >
          <div className="pointer-events-auto">
            {data.tree.occasion === "new-year" && (
              <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#dfbe76]/40 bg-[#dfbe76]/14 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#f7df9c] backdrop-blur-md">
                <span aria-hidden="true">🎆</span>
                New Year {getNextNewYearLabel()} Wishes
              </span>
            )}
            {data.tree.occasion === "custom" && (
              <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#faf5ec]/20 bg-[#121a2d]/60 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#dce4f2] backdrop-blur-md">
                <span aria-hidden="true">{findTreeOccasion("custom").emoji}</span>
                Special Occasion
              </span>
            )}
            <h1 className="font-serif text-[32px] font-medium italic leading-[1.08] tracking-[-0.02em] text-[#faf5ec] drop-shadow-sm sm:text-[40px] md:text-[44px]">
              {data.tree.title}
            </h1>
            <p className="mt-1.5 text-[13px] text-[#b8c4d9]">
              Made on {madeOnText}
            </p>

            <div className="my-3.5 h-px w-full bg-[#faf5ec]/18" />

            <p className="text-[13.5px] font-semibold text-[#faf5ec]">
              {formatGiftCount(data.giftCount)}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#f0dba6]">
              {data.isUnlocked ? (
                <PackageOpen className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{countdownText}</span>
            </p>

            {/* Primary CTAs */}
            <div className="mt-4 flex flex-col gap-2.5 md:items-start">
              {data.isUnlocked && data.giftCount > 0 ? (
                <div className="flex w-full items-center gap-2.5 md:flex-col md:items-start">
                  <button
                    type="button"
                    onClick={() => setAllGiftsOpen(true)}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#c24152] px-5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(194,65,82,0.36)] transition hover:bg-[#a93243] md:w-[232px] md:flex-none"
                  >
                    <PackageOpen className="h-4 w-4 shrink-0" />
                    Unwrap gifts
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaveOpen(true)}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#faf5ec]/22 bg-[#1a2640]/80 px-5 text-sm font-semibold text-[#faf5ec] backdrop-blur-md transition hover:border-[#dfbe76]/55 md:w-[232px] md:flex-none"
                  >
                    <Gift className="h-4 w-4 shrink-0 text-[#dfbe76]" />
                    Leave a gift
                  </button>
                </div>
              ) : (
                <div className="flex w-full items-center gap-3 md:w-auto">
                  <button
                    type="button"
                    onClick={() => setLeaveOpen(true)}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#c24152] px-6 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(194,65,82,0.36)] transition hover:bg-[#a93243] md:w-[232px] md:flex-none"
                  >
                    <Gift className="h-4 w-4 shrink-0" />
                    Leave a gift
                  </button>
                  <Link
                    href="/create"
                    className="inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap px-3 text-xs font-semibold text-[#e6edf8] underline decoration-[#e6edf8]/40 underline-offset-4 transition hover:text-[#f0dba6] md:hidden"
                  >
                    Make yours
                  </Link>
                </div>
              )}

              <div className="flex items-center gap-4 md:pl-1">
                {data.giftCount > 0 && !data.isUnlocked && (
                  <button
                    type="button"
                    onClick={() => setAllGiftsOpen(true)}
                    className="min-h-[36px] text-xs font-medium text-[#d4ddec] underline decoration-[#d4ddec]/35 underline-offset-4 transition hover:text-[#faf5ec]"
                  >
                    View boxes
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#d4ddec] underline decoration-[#d4ddec]/35 underline-offset-4 transition hover:text-[#faf5ec]"
                >
                  <Share2 className="h-3 w-3" />
                  Share
                </button>
                {!data.isUnlocked && (
                  <button
                    type="button"
                    onClick={() => setCodeModalOpen(true)}
                    className="min-h-[36px] text-xs font-medium text-[#f0dba6]/90 underline decoration-[#f0dba6]/40 underline-offset-4 transition hover:text-[#f7df9c]"
                  >
                    {ownerToken ? "Unlock code" : "Owner code"}
                  </button>
                )}
                <Link
                  href="/create"
                  className={`min-h-[36px] content-center text-xs font-medium text-[#d4ddec] underline decoration-[#d4ddec]/35 underline-offset-4 transition hover:text-[#faf5ec] ${
                    data.isUnlocked && data.giftCount > 0
                      ? ""
                      : "hidden md:inline-block"
                  }`}
                >
                  Make yours
                </Link>
              </div>

              <BuilderBadge className="pt-1 md:hidden" />
            </div>
          </div>
        </section>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-20 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-[#dfbe76]/35 bg-[#121a2d]/94 px-4 py-2 text-center text-xs font-medium text-[#faf5ec] shadow-xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}

      <LeaveGiftSheet
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        treeSlug={data.tree.slug}
        treeTitle={data.tree.title}
        occasion={data.tree.occasion}
        unlockAt={data.tree.unlockAt}
        isUnlocked={data.isUnlocked}
        giftStyle={giftStyle}
        onChangeStyle={setGiftStyle}
        onGiftAdded={handleGiftAdded}
      />

      <AllGiftsSheet
        open={allGiftsOpen}
        onClose={() => setAllGiftsOpen(false)}
        gifts={data.gifts}
        isUnlocked={data.isUnlocked}
        unlockAt={data.tree.unlockAt}
        onSelectGift={(id) => {
          playUnwrapChord(soundEnabled);
          setOpenedGiftId(id);
        }}
      />

      {data.isUnlocked && (
        <GiftMessageModal
          gifts={data.gifts}
          activeGiftId={openedGiftId}
          occasion={data.tree.occasion}
          onSelectGiftId={setOpenedGiftId}
        />
      )}

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={data.tree.title}
        occasion={data.tree.occasion}
        unlockAt={data.tree.unlockAt}
        shareUrl={shareUrl}
        isWelcome={showWelcomeShare}
        ownerAccessCode={ownerAccessCode}
      />

      <OwnerCodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
        treeSlug={ownerToken ? data.tree.slug : undefined}
        ownerToken={ownerToken}
        onUnlocked={(unlockedDetail) => {
          setData(unlockedDetail);
          playUnwrapChord(soundEnabled);
          showToast("Unlocked for the celebration! Tap any box to read it.");
        }}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      {ownerToken && (
        <CustomizeTreeSheet
          open={customizeOpen}
          onClose={() => setCustomizeOpen(false)}
          slug={data.tree.slug}
          ownerToken={ownerToken}
          appearance={appearance}
          onChangeAppearance={setDraftAppearance}
          onSaved={handleTreeSaved}
          onRevert={() => setDraftAppearance(null)}
        />
      )}

      <BuilderBadge className="fixed bottom-3 left-8 z-30 hidden md:block" />
    </main>
  );
}
