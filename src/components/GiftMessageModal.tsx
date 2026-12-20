"use client";

import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { formatDateLong } from "@/lib/format";
import {
  describeGiftStyle,
  findBoxColor,
  findGiftSticker,
  findRibbonColor,
} from "@/lib/styles";
import type { UnlockedGiftDTO } from "@/lib/types";
import type { TreeOccasionId } from "@/lib/styles";
import { SheetContainer } from "./SheetContainer";

interface GiftMessageModalProps {
  gifts: UnlockedGiftDTO[];
  activeGiftId: string | null;
  occasion?: TreeOccasionId;
  onSelectGiftId: (id: string | null) => void;
}

export function GiftMessageModal({
  gifts,
  activeGiftId,
  occasion = "christmas",
  onSelectGiftId,
}: GiftMessageModalProps) {
  const index = activeGiftId
    ? gifts.findIndex((item) => item.id === activeGiftId)
    : -1;
  const gift = index >= 0 ? gifts[index] : null;

  if (!gift) return null;

  const boxHex = findBoxColor(gift.boxColor).hex;
  const ribbonHex = findRibbonColor(gift.ribbonColor).hex;
  const sticker = findGiftSticker(gift.sticker ?? "none");
  const senderDisplay = gift.senderName?.trim() || "Anonymous";
  const hasMultiple = gifts.length > 1;

  const handlePrev = () => {
    const prevIdx = (index - 1 + gifts.length) % gifts.length;
    onSelectGiftId(gifts[prevIdx].id);
  };

  const handleNext = () => {
    const nextIdx = (index + 1) % gifts.length;
    onSelectGiftId(gifts[nextIdx].id);
  };

  return (
    <SheetContainer
      open={Boolean(gift)}
      onClose={() => onSelectGiftId(null)}
      variant="modal"
      maxWidthClass="max-w-[500px]"
      title={occasion === "new-year" ? "New Year wish" : "Unwrapped gift"}
      subtitle={`Gift ${index + 1} of ${gifts.length} · Left on ${formatDateLong(gift.createdAt)}`}
      footer={
        hasMultiple ? (
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex h-10 items-center gap-1 rounded-full border border-[#faf5ec]/15 bg-[#faf5ec]/6 px-4 text-xs font-semibold text-[#dce4f2] transition hover:border-[#dfbe76]/45 hover:text-[#faf5ec]"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-4 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(194,65,82,0.3)] transition hover:brightness-110"
            >
              Next gift
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="overflow-hidden rounded-[22px] border border-[#dfbe76]/28 bg-[#18243e] shadow-[0_18px_40px_rgba(4,8,18,0.42)]">
        <div
          className="relative flex items-center justify-between px-4 py-3"
          style={{ backgroundColor: boxHex }}
        >
          <span
            className="pointer-events-none absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 opacity-90"
            style={{ backgroundColor: ribbonHex }}
          />
          <span className="relative z-10 max-w-[80%] truncate rounded-full bg-[#0d1527]/82 px-3 py-0.5 text-[11px] font-medium text-[#faf5ec] backdrop-blur-sm">
            {describeGiftStyle({
              boxShape: gift.boxShape,
              boxPattern: gift.boxPattern,
              boxColor: gift.boxColor,
              ribbonColor: gift.ribbonColor,
              sticker: gift.sticker ?? "none",
            })}
          </span>
          <span
            className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/45 bg-[#faf5ec] text-sm shadow-md"
            aria-hidden="true"
          >
            {sticker.id !== "none" ? (
              sticker.emoji
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#121a2d]" />
            )}
          </span>
        </div>

        <div className="p-4">
          <div className="relative rounded-2xl border border-[#dfbe76]/22 bg-[#101a2e]/85 px-6 py-7">
            <blockquote className="whitespace-pre-wrap break-words font-serif text-[20px] italic leading-relaxed text-[#faf5ec]">
              “{gift.message}”
            </blockquote>
            <p className="mt-5 text-right font-serif text-[17px] font-medium text-[#f0dba6]">
              — {senderDisplay}
            </p>
          </div>
        </div>
      </div>
    </SheetContainer>
  );
}
