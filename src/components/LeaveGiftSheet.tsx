"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { ArrowRight, Check, Gift, Lock, Shuffle, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDateTimeReadable } from "@/lib/format";
import {
  BOX_COLORS,
  BOX_PATTERNS,
  BOX_SHAPES,
  describeGiftStyle,
  findBoxColor,
  findGiftSticker,
  findRibbonColor,
  GIFT_STICKERS,
  isHexColor,
  MAX_MESSAGE_LENGTH,
  MAX_SENDER_NAME_LENGTH,
  RIBBON_COLORS,
  type BoxPatternId,
  type GiftStyle,
  type TreeOccasionId,
} from "@/lib/styles";
import type { LockedGiftDTO } from "@/lib/types";
import { BoxShapeIcon } from "./ShapeIcons";
import { SheetContainer } from "./SheetContainer";

interface LeaveGiftSheetProps {
  open: boolean;
  onClose: () => void;
  treeSlug: string;
  treeTitle: string;
  occasion?: TreeOccasionId;
  unlockAt: string;
  isUnlocked: boolean;
  giftStyle: GiftStyle;
  onChangeStyle: (next: GiftStyle) => void;
  onGiftAdded: (gift: LockedGiftDTO, isUnlocked: boolean) => void;
}

const NEW_YEAR_PROMPTS = [
  { label: "✨ Wish for you", text: "My wish for you in the new year: " },
  { label: "💛 Best memory", text: "My favorite memory with you this year was " },
  { label: "🥂 Cheers", text: "Here's to a bright new year filled with " },
];

type WrapTab = "shape" | "paper" | "color" | "ribbon" | "sticker";

const WRAP_TABS: { id: WrapTab; label: string }[] = [
  { id: "shape", label: "Shape" },
  { id: "paper", label: "Paper" },
  { id: "color", label: "Color" },
  { id: "ribbon", label: "Ribbon" },
  { id: "sticker", label: "Sticker" },
];

const GIFT_PRESETS: { label: string; style: GiftStyle }[] = [
  {
    label: "Berry Star",
    style: {
      boxShape: "cube",
      boxPattern: "polka",
      boxColor: "cranberry",
      ribbonColor: "champagne",
      sticker: "star",
    },
  },
  {
    label: "Sweet Heart",
    style: {
      boxShape: "heart",
      boxPattern: "glossy",
      boxColor: "blush",
      ribbonColor: "rose-gold",
      sticker: "heart",
    },
  },
  {
    label: "Aurora Hex",
    style: {
      boxShape: "hex",
      boxPattern: "holographic",
      boxColor: "periwinkle",
      ribbonColor: "pearl",
      sticker: "sparkle",
    },
  },
  {
    label: "Cozy Pillow",
    style: {
      boxShape: "pillow",
      boxPattern: "marble",
      boxColor: "sage-mist",
      ribbonColor: "sun-gold",
      sticker: "for-you",
    },
  },
];

function getPatternSwatchStyle(
  pattern: BoxPatternId,
  baseHex: string,
): CSSProperties {
  switch (pattern) {
    case "matte":
      return { background: baseHex };
    case "glossy":
      return {
        background: `linear-gradient(135deg, rgba(255,255,255,0.4) 0%, transparent 48%, rgba(0,0,0,0.2) 100%), ${baseHex}`,
      };
    case "metallic":
      return {
        background: `linear-gradient(110deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.52) 45%, rgba(0,0,0,0.18) 55%, rgba(255,255,255,0.22) 100%), ${baseHex}`,
      };
    case "holographic":
      return {
        background:
          "linear-gradient(135deg, #8bc3de 0%, #bfa8e3 32%, #ebb1c6 62%, #f3dba8 82%, #8bd1c8 100%)",
      };
    case "polka":
      return {
        backgroundColor: baseHex,
        backgroundImage:
          "radial-gradient(rgba(244,220,166,0.92) 2.2px, transparent 2.4px)",
        backgroundSize: "11px 11px",
      };
    case "stripes":
      return {
        backgroundColor: baseHex,
        backgroundImage:
          "repeating-linear-gradient(-45deg, rgba(250,245,236,0.72) 0 4px, transparent 4px 11px)",
      };
    case "tartan":
      return {
        backgroundColor: baseHex,
        backgroundImage:
          "linear-gradient(rgba(223,190,118,0.55) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(223,190,118,0.55) 1.5px, transparent 1.5px), linear-gradient(rgba(255,255,255,0.14) 5px, transparent 5px), linear-gradient(90deg, rgba(255,255,255,0.14) 5px, transparent 5px)",
        backgroundSize: "14px 14px",
      };
    case "snowflakes":
      return {
        backgroundColor: baseHex,
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.88) 1.6px, transparent 2px), radial-gradient(rgba(255,255,255,0.45) 1.1px, transparent 1.6px)",
        backgroundSize: "14px 14px",
        backgroundPosition: "0 0, 7px 7px",
      };
    case "chevron":
      return {
        backgroundColor: baseHex,
        backgroundImage:
          "repeating-linear-gradient(135deg, rgba(248,236,210,0.42) 0 3px, transparent 3px 9px), repeating-linear-gradient(45deg, rgba(248,236,210,0.28) 0 3px, transparent 3px 9px)",
      };
    case "stars":
      return {
        backgroundColor: baseHex,
        backgroundImage:
          "radial-gradient(rgba(248,226,168,0.92) 1.8px, transparent 2.3px), radial-gradient(rgba(255,255,255,0.55) 1.2px, transparent 1.6px)",
        backgroundSize: "16px 16px",
        backgroundPosition: "2px 3px, 10px 10px",
      };
    case "gingham":
      return {
        backgroundColor: baseHex,
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.2) 50%, transparent 50%), linear-gradient(90deg, rgba(255,255,255,0.2) 50%, transparent 50%)",
        backgroundSize: "12px 12px",
      };
    case "marble":
      return {
        background: `linear-gradient(125deg, ${baseHex} 0%, rgba(255,255,255,0.34) 36%, ${baseHex} 52%, rgba(244,214,146,0.52) 60%, ${baseHex} 100%)`,
      };
  }
}

export function LeaveGiftSheet({
  open,
  onClose,
  treeSlug,
  treeTitle,
  occasion = "christmas",
  unlockAt,
  isUnlocked,
  giftStyle,
  onChangeStyle,
  onGiftAdded,
}: LeaveGiftSheetProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [activeTab, setActiveTab] = useState<WrapTab>("shape");
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedBoxColor = findBoxColor(giftStyle.boxColor);
  const selectedRibbon = findRibbonColor(giftStyle.ribbonColor);
  const selectedSticker = findGiftSticker(giftStyle.sticker);
  const messagePct = Math.min(100, (message.length / MAX_MESSAGE_LENGTH) * 100);

  const handleClose = () => {
    setError(null);
    setStep(1);
    onClose();
  };

  const handleRandomize = () => {
    const pick = <T,>(arr: readonly T[]) =>
      arr[Math.floor(Math.random() * arr.length)];
    onChangeStyle({
      boxShape: pick(BOX_SHAPES).id,
      boxPattern: pick(BOX_PATTERNS).id,
      boxColor: pick(BOX_COLORS).id,
      ribbonColor: pick(RIBBON_COLORS).id,
      sticker: pick(GIFT_STICKERS).id,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedMsg = message.trim();
    if (!trimmedMsg) {
      setError("Write a short note to tuck inside this gift.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/trees/${treeSlug}/gifts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: senderName.trim() || undefined,
          message: trimmedMsg,
          boxShape: giftStyle.boxShape,
          boxPattern: giftStyle.boxPattern,
          boxColor: giftStyle.boxColor,
          ribbonColor: giftStyle.ribbonColor,
          sticker: giftStyle.sticker,
          website,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        gift?: LockedGiftDTO;
        isUnlocked?: boolean;
      };

      if (!response.ok) {
        setError(
          payload.error || "Could not place your gift. Please try again.",
        );
        return;
      }

      if (payload.gift) {
        onGiftAdded(payload.gift, Boolean(payload.isUnlocked));
      }

      setSenderName("");
      setMessage("");
      setWebsite("");
      setStep(1);
      onClose();
    } catch {
      setError("Network error while sending your gift. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetContainer
      open={open}
      onClose={handleClose}
      title={step === 1 ? "Wrap your gift" : "Seal your note"}
      subtitle={
        step === 1
          ? `For ${treeTitle}`
          : describeGiftStyle(giftStyle)
      }
      footer={
        step === 1 ? (
          <div key="footer-step-1" className="flex items-center gap-2.5">
            <button
              key="btn-randomize"
              type="button"
              onClick={handleRandomize}
              aria-label="Randomize gift wrap"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#faf5ec]/16 bg-[#faf5ec]/7 px-4 text-xs font-semibold text-[#f0dba6] transition hover:border-[#dfbe76]/55 hover:bg-[#dfbe76]/14"
            >
              <Shuffle className="h-4 w-4" />
              <span className="hidden sm:inline">Surprise</span>
            </button>
            <button
              key="btn-next-note"
              type="button"
              onClick={() => {
                setError(null);
                setStep(2);
              }}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(194,65,82,0.38)] transition hover:brightness-110"
            >
              Write your note
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div key="footer-step-2" className="flex items-center justify-between gap-3">
            <button
              key="btn-edit-box"
              type="button"
              onClick={() => {
                setError(null);
                setStep(1);
              }}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#faf5ec]/16 bg-[#faf5ec]/6 px-4 text-xs font-semibold text-[#dce4f2] transition hover:border-[#dfbe76]/45 hover:text-[#faf5ec]"
            >
              Edit box
            </button>
            <button
              key="btn-submit-gift"
              type="submit"
              form="leave-gift-form"
              disabled={submitting}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(194,65,82,0.38)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65"
            >
              <Gift className="h-4 w-4" />
              {submitting ? "Sealing gift..." : "Place on the tree"}
            </button>
          </div>
        )
      }
    >
      {/* Top 2-stage switch */}
      <div className="mb-3.5 grid grid-cols-2 gap-1.5 rounded-full border border-[#faf5ec]/10 bg-[#0d1527]/70 p-1">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStep(1);
          }}
          className={cn(
            "rounded-full py-1.5 text-[11.5px] font-semibold tracking-wide transition",
            step === 1
              ? "bg-[#dfbe76]/18 text-[#f7df9c]"
              : "text-[#8f9eb8] hover:text-[#dce4f2]",
          )}
        >
          1 · Box &amp; wrap
        </button>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStep(2);
          }}
          className={cn(
            "rounded-full py-1.5 text-[11.5px] font-semibold tracking-wide transition",
            step === 2
              ? "bg-[#dfbe76]/18 text-[#f7df9c]"
              : "text-[#8f9eb8] hover:text-[#dce4f2]",
          )}
        >
          2 · Secret note
        </button>
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          {/* Quick one-tap presets — wraps cleanly on desktop & mobile */}
          <div className="flex flex-wrap gap-1.5">
            {GIFT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChangeStyle(preset.style)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#faf5ec]/12 bg-[#faf5ec]/5 px-2.5 py-1.5 text-[11px] font-medium text-[#e4ecf8] transition hover:border-[#dfbe76]/45 hover:bg-[#dfbe76]/12"
              >
                <span
                  className="h-3 w-3 rounded-full border border-white/25"
                  style={getPatternSwatchStyle(
                    preset.style.boxPattern,
                    findBoxColor(preset.style.boxColor).hex,
                  )}
                />
                {preset.label}
              </button>
            ))}
          </div>

          {/* Mobile-friendly Category Tab Bar */}
          <div
            role="tablist"
            aria-label="Gift customization options"
            className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-[#faf5ec]/10 bg-[#0d1527]/60 p-1"
          >
            {WRAP_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "min-h-[38px] flex-1 whitespace-nowrap rounded-xl px-2.5 text-[11.5px] font-semibold transition",
                    active
                      ? "bg-[#dfbe76]/20 text-[#f7df9c] shadow-sm"
                      : "text-[#9cb0cc] hover:bg-[#faf5ec]/6 hover:text-[#faf5ec]",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel — compact, spacious tap targets on mobile! */}
          {activeTab === "shape" && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-4">
              {BOX_SHAPES.map((shape) => {
                const active = giftStyle.boxShape === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeStyle({ ...giftStyle, boxShape: shape.id })
                    }
                    className={cn(
                      "flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 py-2.5 text-[11px] font-medium transition",
                      active
                        ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                        : "border-[#faf5ec]/10 bg-[#faf5ec]/5 text-[#c7d2e4] hover:border-[#faf5ec]/26",
                    )}
                  >
                    <BoxShapeIcon shape={shape.id} />
                    <span>{shape.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === "paper" && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {BOX_PATTERNS.map((pattern) => {
                const active = giftStyle.boxPattern === pattern.id;
                return (
                  <button
                    key={pattern.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeStyle({ ...giftStyle, boxPattern: pattern.id })
                    }
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-xl border text-center transition",
                      active
                        ? "border-[#dfbe76] bg-[#dfbe76]/16 shadow-[0_0_0_1px_rgba(223,190,118,0.4)]"
                        : "border-[#faf5ec]/12 bg-[#faf5ec]/5 hover:border-[#faf5ec]/28",
                    )}
                  >
                    <div
                      className="h-10 w-full border-b border-white/10 transition group-hover:brightness-110"
                      style={getPatternSwatchStyle(
                        pattern.id,
                        selectedBoxColor.hex,
                      )}
                    />
                    <span
                      className={cn(
                        "truncate px-1 py-1.5 text-[10.5px] font-semibold",
                        active ? "text-[#f7df9c]" : "text-[#d5dfef]",
                      )}
                    >
                      {pattern.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === "color" && (
            <div className="space-y-3">
              <div className="grid grid-cols-6 gap-2">
                {BOX_COLORS.map((color) => {
                  const active = giftStyle.boxColor === color.id;
                  const isPale =
                    color.id === "oat-cream" || color.id === "moon-silver";
                  return (
                    <button
                      key={color.id}
                      type="button"
                      title={color.label}
                      aria-label={`${color.label} box color`}
                      aria-pressed={active}
                      onClick={() =>
                        onChangeStyle({ ...giftStyle, boxColor: color.id })
                      }
                      className={cn(
                        "flex h-10 w-full items-center justify-center rounded-xl border shadow-inner transition",
                        active
                          ? "scale-105 border-[#f7df9c] ring-2 ring-[#dfbe76]/45"
                          : "border-white/15 hover:scale-105",
                      )}
                      style={{
                        background: `linear-gradient(145deg, rgba(255,255,255,0.22) 0%, transparent 55%, rgba(0,0,0,0.22) 100%), ${color.hex}`,
                      }}
                    >
                      {active && (
                        <Check
                          className={cn(
                            "h-4 w-4 drop-shadow",
                            isPale ? "text-[#172033]" : "text-white",
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Custom box hex color picker */}
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#faf5ec]/12 bg-[#faf5ec]/5 px-3.5 py-2.5 text-xs font-medium text-[#e4ecf8] transition hover:border-[#dfbe76]/45">
                <span className="flex items-center gap-2">
                  <span
                    className="h-5 w-5 rounded-md border border-white/25"
                    style={{ backgroundColor: selectedBoxColor.hex }}
                  />
                  Custom box color
                </span>
                <span className="flex items-center gap-2 text-[11px] text-[#f0dba6]">
                  {isHexColor(giftStyle.boxColor)
                    ? giftStyle.boxColor.toUpperCase()
                    : "Pick any"}
                  <input
                    type="color"
                    aria-label="Custom box color"
                    value={selectedBoxColor.hex}
                    onChange={(e) =>
                      onChangeStyle({ ...giftStyle, boxColor: e.target.value })
                    }
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </span>
              </label>
            </div>
          )}

          {activeTab === "ribbon" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {RIBBON_COLORS.map((ribbon) => {
                  const active = giftStyle.ribbonColor === ribbon.id;
                  return (
                    <button
                      key={ribbon.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChangeStyle({ ...giftStyle, ribbonColor: ribbon.id })
                      }
                      className={cn(
                        "inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition",
                        active
                          ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                          : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef] hover:border-[#faf5ec]/30",
                      )}
                    >
                      <span
                        className="h-2.5 w-6 rounded-full border border-white/25 shadow-sm"
                        style={{
                          background: `linear-gradient(90deg, rgba(255,255,255,0.3), transparent 45%, rgba(0,0,0,0.2)), ${ribbon.hex}`,
                        }}
                      />
                      {ribbon.label}
                    </button>
                  );
                })}
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#faf5ec]/12 bg-[#faf5ec]/5 px-3.5 py-2.5 text-xs font-medium text-[#e4ecf8] transition hover:border-[#dfbe76]/45">
                <span className="flex items-center gap-2">
                  <span
                    className="h-3.5 w-7 rounded-full border border-white/25"
                    style={{ backgroundColor: selectedRibbon.hex }}
                  />
                  Custom ribbon color
                </span>
                <input
                  type="color"
                  aria-label="Custom ribbon color"
                  value={selectedRibbon.hex}
                  onChange={(e) =>
                    onChangeStyle({ ...giftStyle, ribbonColor: e.target.value })
                  }
                  className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>
          )}

          {activeTab === "sticker" && (
            <div className="grid grid-cols-5 gap-2">
              {GIFT_STICKERS.map((stk) => {
                const active = giftStyle.sticker === stk.id;
                return (
                  <button
                    key={stk.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeStyle({ ...giftStyle, sticker: stk.id })
                    }
                    className={cn(
                      "flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-center transition",
                      active
                        ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                        : "border-[#faf5ec]/10 bg-[#faf5ec]/5 text-[#c7d2e4] hover:border-[#faf5ec]/28",
                    )}
                  >
                    <span className="text-xl leading-none" aria-hidden="true">
                      {stk.emoji}
                    </span>
                    <span className="truncate text-[9.5px] font-medium">
                      {stk.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact live selection summary pill */}
          <div className="flex items-center gap-2.5 rounded-xl border border-[#faf5ec]/10 bg-[#0e172a]/55 px-3 py-2 text-[11px] text-[#c7d2e4]">
            <span
              className="h-5 w-5 shrink-0 rounded-md border border-white/20"
              style={getPatternSwatchStyle(
                giftStyle.boxPattern,
                selectedBoxColor.hex,
              )}
            />
            <span className="min-w-0 flex-1 truncate">
              {describeGiftStyle(giftStyle)}
            </span>
            {selectedSticker.id !== "none" && (
              <span className="text-sm" aria-hidden="true">
                {selectedSticker.emoji}
              </span>
            )}
          </div>
        </div>
      ) : (
        <form id="leave-gift-form" onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#e06c7a]/45 bg-[#c24152]/20 px-4 py-3 text-xs font-medium text-[#ffd6dc]"
            >
              {error}
            </div>
          )}

          <div className="honeypot-field" aria-hidden="true">
            <label htmlFor="gift-website">Leave this blank</label>
            <input
              id="gift-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="overflow-hidden rounded-[22px] border border-[#dfbe76]/28 bg-[#18243e] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div
              className="relative flex items-center justify-between px-4 py-2.5"
              style={getPatternSwatchStyle(
                giftStyle.boxPattern,
                selectedBoxColor.hex,
              )}
            >
              <span
                className="pointer-events-none absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 opacity-90"
                style={{ backgroundColor: selectedRibbon.hex }}
              />
              <span className="relative z-10 rounded-full bg-[#0d1527]/78 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#f7df9c] backdrop-blur-sm">
                To: {treeTitle}
              </span>
              <span
                className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/45 bg-[#faf5ec] text-sm shadow-md"
                aria-hidden="true"
              >
                {selectedSticker.id !== "none" ? (
                  selectedSticker.emoji
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[#121a2d]" />
                )}
              </span>
            </div>

            <div className="space-y-4 p-4">
              {occasion === "new-year" && (
                <div className="flex flex-wrap gap-1.5">
                  {NEW_YEAR_PROMPTS.map((prompt) => (
                    <button
                      key={prompt.label}
                      type="button"
                      onClick={() =>
                        setMessage((prev) =>
                          prev.trim().length > 0 ? prev : prompt.text,
                        )
                      }
                      className="rounded-full border border-[#dfbe76]/28 bg-[#dfbe76]/10 px-2.5 py-1 text-[10.5px] font-medium text-[#f7df9c] transition hover:border-[#dfbe76]/60 hover:bg-[#dfbe76]/18"
                    >
                      {prompt.label}
                    </button>
                  ))}
                </div>
              )}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="gift-message"
                    className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#b4c2d9]"
                  >
                    Inside the card
                  </label>
                  <span
                    className={cn(
                      "text-[11px] font-semibold tabular-nums",
                      message.length >= MAX_MESSAGE_LENGTH - 30
                        ? "text-[#f29aa4]"
                        : "text-[#f0dba6]",
                    )}
                  >
                    {message.length}/{MAX_MESSAGE_LENGTH}
                  </span>
                </div>
                <textarea
                  id="gift-message"
                  name="message"
                  required
                  rows={4}
                  maxLength={MAX_MESSAGE_LENGTH}
                  placeholder="Write a wish, an inside joke, or a favorite memory from this year..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[#faf5ec]/12 bg-[#0e172a]/70 p-3.5 font-serif text-[16px] italic leading-relaxed text-[#faf5ec] placeholder:font-sans placeholder:not-italic placeholder:text-[#6f809e] transition focus:border-[#dfbe76]/65 focus:outline-none"
                />
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#faf5ec]/10">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-150",
                      message.length >= MAX_MESSAGE_LENGTH - 30
                        ? "bg-[#e06c7a]"
                        : "bg-gradient-to-r from-[#dfbe76] to-[#e9966e]",
                    )}
                    style={{ width: `${messagePct}%` }}
                  />
                </div>
              </div>

              <div className="border-t border-dashed border-[#faf5ec]/14 pt-3.5">
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="gift-sender"
                    className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#b4c2d9]"
                  >
                    Signed by{" "}
                    <span className="font-normal normal-case tracking-normal text-[#7f8fa8]">
                      (optional)
                    </span>
                  </label>
                  <span className="text-[11px] text-[#7f8fa8]">
                    {senderName.length}/{MAX_SENDER_NAME_LENGTH}
                  </span>
                </div>
                <input
                  id="gift-sender"
                  name="senderName"
                  type="text"
                  maxLength={MAX_SENDER_NAME_LENGTH}
                  autoComplete="given-name"
                  placeholder="Leave blank to keep it a mystery"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#faf5ec]/12 bg-[#0e172a]/70 px-3 text-sm text-[#faf5ec] placeholder:text-[#6f809e] transition focus:border-[#dfbe76]/65 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-[#dfbe76]/18 bg-[#dfbe76]/8 px-3.5 py-3 text-xs leading-relaxed text-[#d7dfed]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#dfbe76]" />
            <span>
              {isUnlocked
                ? "This tree is already open, so your note can be unwrapped right away."
                : `Sealed safely on the server until ${formatDateTimeReadable(unlockAt)}. No browser can read it before then.`}
            </span>
          </div>
        </form>
      )}
    </SheetContainer>
  );
}
