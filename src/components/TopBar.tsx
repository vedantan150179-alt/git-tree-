"use client";

import Link from "next/link";
import {
  HelpCircle,
  Music2,
  Palette,
  Share2,
  Sparkles,
  VolumeX,
} from "lucide-react";

interface TopBarProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenHelp: () => void;
  onOpenShare?: () => void;
  onOpenCustomize?: () => void;
  showMakeOwn?: boolean;
}

export function TopBar({
  soundEnabled,
  onToggleSound,
  onOpenHelp,
  onOpenShare,
  onOpenCustomize,
  showMakeOwn = false,
}: TopBarProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between bg-gradient-to-b from-[#0d1424]/70 via-[#0d1424]/25 to-transparent px-4 sm:px-7">
      <Link
        href="/"
        className="pointer-events-auto font-serif text-[22px] font-medium italic tracking-[-0.02em] text-[#faf5ec] transition hover:text-[#f0dba6] sm:text-[23px]"
      >
        Gift Tree
      </Link>

      <nav
        aria-label="Tree controls"
        className="pointer-events-auto flex items-center gap-1.5"
      >
        {onOpenCustomize ? (
          <button
            type="button"
            onClick={onOpenCustomize}
            aria-label="Customize your tree"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#dfbe76]/35 bg-[#121a2d]/65 px-3 text-xs font-medium text-[#f7df9c] backdrop-blur-md transition hover:border-[#dfbe76]/70 hover:bg-[#1a2540]/85"
          >
            <Palette className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Customize</span>
          </button>
        ) : (
          showMakeOwn && (
            <Link
              href="/create"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#dfbe76]/30 bg-[#121a2d]/60 px-3 text-xs font-medium text-[#f7df9c] backdrop-blur-md transition hover:border-[#dfbe76]/65 hover:bg-[#1a2540]/85"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Make yours</span>
            </Link>
          )
        )}

        {onOpenShare && (
          <button
            type="button"
            onClick={onOpenShare}
            aria-label="Share this tree"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#faf5ec]/15 bg-[#121a2d]/55 px-3 text-xs font-medium text-[#faf5ec] backdrop-blur-md transition hover:border-[#dfbe76]/45 hover:bg-[#1a2540]/80"
          >
            <Share2 className="h-3.5 w-3.5 text-[#dfbe76]" />
            <span className="hidden sm:inline">Share</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={
            soundEnabled
              ? "Pause soft acoustic winter music"
              : "Play soft acoustic winter music"
          }
          className={
            soundEnabled
              ? "inline-flex h-10 items-center gap-1.5 rounded-full border border-[#dfbe76]/55 bg-[#dfbe76]/18 px-3 text-xs font-medium text-[#f7df9c] backdrop-blur-md transition hover:bg-[#dfbe76]/26"
              : "inline-flex h-10 items-center gap-1.5 rounded-full border border-[#faf5ec]/15 bg-[#121a2d]/55 px-3 text-xs font-medium text-[#b8c4d9] backdrop-blur-md transition hover:border-[#dfbe76]/45 hover:text-[#faf5ec]"
          }
        >
          {soundEnabled ? (
            <>
              <Music2 className="h-3.5 w-3.5 animate-pulse" />
              <span className="hidden sm:inline">Music on</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Music</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="How Gift Tree works"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#faf5ec]/15 bg-[#121a2d]/55 text-[#faf5ec] backdrop-blur-md transition hover:border-[#dfbe76]/45 hover:bg-[#1a2540]/80"
        >
          <HelpCircle className="h-[18px] w-[18px]" />
        </button>
      </nav>
    </header>
  );
}
