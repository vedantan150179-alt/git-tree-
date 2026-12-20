"use client";

import { Gift, Lock } from "lucide-react";
import { formatDateLong } from "@/lib/format";
import {
  describeGiftStyle,
  findBoxColor,
  findRibbonColor,
} from "@/lib/styles";
import type { LockedGiftDTO, UnlockedGiftDTO } from "@/lib/types";
import { SheetContainer } from "./SheetContainer";

interface AllGiftsSheetProps {
  open: boolean;
  onClose: () => void;
  gifts: (LockedGiftDTO | UnlockedGiftDTO)[];
  isUnlocked: boolean;
  unlockAt: string;
  onSelectGift: (giftId: string) => void;
}

export function AllGiftsSheet({
  open,
  onClose,
  gifts,
  isUnlocked,
  unlockAt,
  onSelectGift,
}: AllGiftsSheetProps) {
  return (
    <SheetContainer
      open={open}
      onClose={onClose}
      title={isUnlocked ? "All unwrapped gifts" : "Wrapped gifts"}
      subtitle={
        isUnlocked
          ? `${gifts.length} ${gifts.length === 1 ? "note" : "notes"} waiting for you.`
          : `Sealed until ${formatDateLong(unlockAt)}.`
      }
    >
      {gifts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#faf5ec]/18 bg-[#faf5ec]/4 py-12 text-center">
          <Gift className="h-7 w-7 text-[#dfbe76]/75" />
          <p className="mt-3 text-sm font-medium text-[#faf5ec]">
            No gifts on this tree yet.
          </p>
          <p className="mt-1 text-xs text-[#9eb0cc]">
            Share the link so friends can leave the first one.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {gifts.map((gift, index) => {
            const boxHex = findBoxColor(gift.boxColor).hex;
            const ribbonHex = findRibbonColor(gift.ribbonColor).hex;
            const unlockedGift = isUnlocked ? (gift as UnlockedGiftDTO) : null;

            return (
              <button
                key={gift.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  if (isUnlocked) {
                    onClose();
                    onSelectGift(gift.id);
                  }
                }}
                className="flex w-full items-center gap-3.5 rounded-2xl border border-[#faf5ec]/12 bg-[#18243e]/80 p-3.5 text-left transition enabled:hover:border-[#dfbe76]/45 enabled:hover:bg-[#1e2d4c] disabled:cursor-default"
              >
                <span
                  className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 shadow-sm"
                  style={{ backgroundColor: boxHex }}
                >
                  <span
                    className="absolute inset-y-0 w-2"
                    style={{ backgroundColor: ribbonHex }}
                  />
                  <span
                    className="absolute inset-x-0 h-2"
                    style={{ backgroundColor: ribbonHex }}
                  />
                </span>

                <div className="min-w-0 flex-1">
                  {unlockedGift ? (
                    <>
                      <p className="truncate text-sm font-semibold text-[#f7df9c]">
                        From {unlockedGift.senderName?.trim() || "Anonymous"}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#c7d2e4]">
                        {unlockedGift.message}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-[#faf5ec]">
                        <Lock className="h-3.5 w-3.5 text-[#dfbe76]" />
                        Wrapped gift #{index + 1}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#a8b6ce]">
                        {describeGiftStyle({
                          boxShape: gift.boxShape,
                          boxPattern: gift.boxPattern,
                          boxColor: gift.boxColor,
                          ribbonColor: gift.ribbonColor,
                          sticker: gift.sticker ?? "none",
                        })}
                      </p>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </SheetContainer>
  );
}
