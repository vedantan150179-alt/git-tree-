"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { formatDateTimeReadable } from "@/lib/format";
import type { TreeOccasionId } from "@/lib/styles";
import { SheetContainer } from "./SheetContainer";

interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  occasion?: TreeOccasionId;
  unlockAt: string;
  shareUrl: string;
  isWelcome?: boolean;
  ownerAccessCode?: string | null;
}

export function ShareSheet({
  open,
  onClose,
  title,
  occasion = "christmas",
  unlockAt,
  shareUrl,
  isWelcome = false,
  ownerAccessCode = null,
}: ShareSheetProps) {
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const shareText =
    occasion === "new-year"
      ? `Leave a secret New Year wish under "${title}"! 🎆 Opens ${formatDateTimeReadable(unlockAt)}. Built by Velvet_heart 🌼`
      : `Leave a secret gift under "${title}"! It stays sealed until ${formatDateTimeReadable(unlockAt)}. ✨ Built by Velvet_heart 🌼`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: shareUrl,
        });
      } catch {
        // user cancelled share sheet
      }
    } else {
      await handleCopy();
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;

  return (
    <SheetContainer
      open={open}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-[460px]"
      title={isWelcome ? "Your tree is ready" : "Share this tree"}
      subtitle={
        isWelcome
          ? "Send this link to friends so they can start wrapping gifts."
          : "Anyone with this link can leave a gift on the tree."
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#faf5ec]/12 bg-[#0e172a]/75 p-3.5">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
            Share link
          </p>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-xl border border-[#faf5ec]/10 bg-[#18243e] px-3 py-2.5 text-sm font-medium text-[#f0dba6] outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#dfbe76]/45 bg-[#dfbe76]/16 px-4 text-xs font-semibold text-[#f7df9c] transition hover:bg-[#dfbe76]/24"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#f7df9c]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(194,65,82,0.35)] transition hover:brightness-110"
          >
            <Share2 className="h-4 w-4" />
            Share link
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#faf5ec]/16 bg-[#faf5ec]/6 px-5 text-sm font-semibold text-[#faf5ec] transition hover:border-[#dfbe76]/45 hover:bg-[#faf5ec]/10"
          >
            WhatsApp
            <ExternalLink className="h-3.5 w-3.5 text-[#dfbe76]" />
          </a>
        </div>

        <p className="rounded-xl border border-[#dfbe76]/16 bg-[#dfbe76]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#d7dfed]">
          Gifts stay sealed until{" "}
          <strong className="font-semibold text-[#f7df9c]">
            {formatDateTimeReadable(unlockAt)}
          </strong>
          . Save this link somewhere handy — there&apos;s no account needed.
        </p>

        {isWelcome && ownerAccessCode && (
          <div className="rounded-2xl border border-[#dfbe76]/32 bg-[#1a2642]/80 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#f0dba6]">
                Your private owner code
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(ownerAccessCode);
                    setCodeCopied(true);
                    window.setTimeout(() => setCodeCopied(false), 2000);
                  } catch {
                    // ignore clipboard fallback
                  }
                }}
                className="text-[11px] font-semibold text-[#f7df9c] underline underline-offset-2"
              >
                {codeCopied ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="mt-1.5 font-mono text-base font-semibold tracking-[0.14em] text-[#faf5ec]">
              {ownerAccessCode}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#b8c4d9]">
              Keep this private (don&apos;t send it to guests). Use it to reopen
              &amp; customize your tree on any device or unlock on Dec 25 / Dec 31.
            </p>
          </div>
        )}

        <p className="text-center text-[11px] font-medium text-[#b8c4d9]/75">
          Built by{" "}
          <span className="font-serif italic text-[#f0dba6]">Velvet_heart</span>{" "}
          <span aria-hidden="true">🌼</span>
        </p>
      </div>
    </SheetContainer>
  );
}
