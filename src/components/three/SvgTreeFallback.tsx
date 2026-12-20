"use client";

import {
  findBoxColor,
  findRibbonColor,
  findTreeGlaze,
  type GiftStyle,
  type TreeAppearance,
} from "@/lib/styles";
import type { LockedGiftDTO, UnlockedGiftDTO } from "@/lib/types";

interface SvgTreeFallbackProps {
  appearance: TreeAppearance;
  gifts: (LockedGiftDTO | UnlockedGiftDTO)[];
  isUnlocked: boolean;
  previewGift?: GiftStyle | null;
  onLockedGiftClick?: (gift: LockedGiftDTO) => void;
  onUnlockedGiftClick?: (gift: UnlockedGiftDTO) => void;
}

const GIFT_SLOTS = [
  { x: 112, y: 292, w: 46, h: 36 },
  { x: 170, y: 300, w: 54, h: 30 },
  { x: 242, y: 296, w: 44, h: 42 },
  { x: 292, y: 288, w: 48, h: 36 },
  { x: 86, y: 274, w: 36, h: 44 },
  { x: 150, y: 226, w: 34, h: 30 },
  { x: 228, y: 214, w: 34, h: 28 },
  { x: 186, y: 176, w: 28, h: 28 },
];

export function SvgTreeFallback({
  appearance,
  gifts,
  isUnlocked,
  previewGift,
  onLockedGiftClick,
  onUnlockedGiftClick,
}: SvgTreeFallbackProps) {
  const glaze = findTreeGlaze(appearance.glaze).hex;

  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <svg
        viewBox="0 0 420 380"
        className="max-h-[70vh] w-full max-w-[480px] drop-shadow-2xl"
        role="img"
        aria-label="Gift Tree illustration"
      >
        <defs>
          <radialGradient id="gt-glow" cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#dfbe76" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#dfbe76" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="210" cy="145" r="145" fill="url(#gt-glow)" />

        {/* Floating Nordic snow island */}
        <polygon
          points="72,312 104,352 316,352 348,312"
          fill="#3b4d6e"
          opacity="0.92"
        />
        <ellipse
          cx="210"
          cy="312"
          rx="144"
          ry="28"
          fill={
            appearance.floor === "skirt"
              ? "#1e2e4f"
              : appearance.floor === "wood"
                ? "#7c573c"
                : "#e4edf8"
          }
          stroke="#dfbe76"
          strokeOpacity="0.55"
          strokeWidth="2"
        />
        {/* Wooden collar stand & bark trunk */}
        <rect x="196" y="266" width="28" height="44" rx="4" fill="#5c3e2b" />
        <polygon points="184,310 236,310 230,294 190,294" fill="#3b281c" />
        {/* Soft plush cloud-scalloped evergreen */}
        <ellipse cx="210" cy="270" rx="116" ry="30" fill={glaze} />
        <ellipse cx="210" cy="222" rx="94" ry="28" fill={glaze} opacity="0.96" />
        <ellipse cx="210" cy="174" rx="72" ry="26" fill={glaze} />
        <ellipse cx="210" cy="128" rx="48" ry="24" fill={glaze} opacity="0.96" />
        <ellipse cx="210" cy="92" rx="28" ry="20" fill={glaze} />
        {/* Draped golden light swag curves */}
        {appearance.lights !== "none" && (
          <path
            d="M150 212 Q210 238 270 212 M168 162 Q210 184 252 162"
            fill="none"
            stroke="#dfbe76"
            strokeWidth="2"
            strokeOpacity="0.72"
          />
        )}
        {/* 3D Moravian starburst topper */}
        <polygon
          points="210,16 216,38 238,44 216,50 210,72 204,50 182,44 204,38"
          fill="#f2cf7e"
        />
        {/* Mini glowing brass lantern */}
        <rect x="86" y="286" width="12" height="16" rx="2" fill="#ffd98a" stroke="#c99f54" strokeWidth="2" />
        <polygon points="82,286 102,286 92,276" fill="#c99f54" />
        {/* Warm lights */}
        {appearance.lights !== "none" &&
          [
            [184, 118],
            [230, 114],
            [160, 168],
            [208, 162],
            [256, 170],
            [138, 224],
            [192, 220],
            [252, 224],
            [126, 268],
            [212, 262],
            [284, 268],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="4.5"
              fill={
                appearance.lights === "colorful"
                  ? ["#ffcf77", "#ff8ea3", "#7be0e8", "#c3a8ff"][idx % 4]
                  : "#ffe09c"
              }
            />
          ))}

        {/* Gift boxes */}
        {gifts.slice(0, GIFT_SLOTS.length).map((gift, idx) => {
          const slot = GIFT_SLOTS[idx];
          const color = findBoxColor(gift.boxColor).hex;
          const ribbon = findRibbonColor(gift.ribbonColor).hex;
          return (
            <g
              key={gift.id}
              className="cursor-pointer"
              onClick={() =>
                isUnlocked
                  ? onUnlockedGiftClick?.(gift as UnlockedGiftDTO)
                  : onLockedGiftClick?.(gift)
              }
            >
              <rect
                x={slot.x}
                y={slot.y}
                width={slot.w}
                height={slot.h}
                rx="4"
                fill={color}
                stroke={isUnlocked ? "#f1cc78" : "rgba(255,255,255,0.2)"}
                strokeWidth={isUnlocked ? 2 : 1}
              />
              <rect
                x={slot.x + slot.w / 2 - 4}
                y={slot.y}
                width="8"
                height={slot.h}
                fill={ribbon}
              />
              <rect
                x={slot.x}
                y={slot.y + slot.h / 2 - 3}
                width={slot.w}
                height="6"
                fill={ribbon}
              />
            </g>
          );
        })}

        {/* Preview badge if customizing */}
        {previewGift && (
          <g transform="translate(174, 150)">
            <rect
              x="0"
              y="0"
              width="72"
              height="62"
              rx="8"
              fill={findBoxColor(previewGift.boxColor).hex}
              stroke="#faf5ec"
              strokeWidth="2"
            />
            <rect
              x="31"
              y="0"
              width="10"
              height="62"
              fill={findRibbonColor(previewGift.ribbonColor).hex}
            />
            <rect
              x="0"
              y="26"
              width="72"
              height="10"
              fill={findRibbonColor(previewGift.ribbonColor).hex}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
