"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  findTreeGlaze,
  getNextNewYearLabel,
  getSuggestedUnlockDateISO,
  isHexColor,
  MAX_TREE_TITLE_LENGTH,
  TREE_BACKGROUNDS,
  TREE_FLOORS,
  TREE_GLAZES,
  TREE_LIGHTS,
  TREE_OCCASIONS,
  TREE_ORNAMENTS,
  TREE_TOPPERS,
  type TreeAppearance,
  type TreeOccasionId,
} from "@/lib/styles";
import { SheetContainer } from "./SheetContainer";

interface CreateTreeSheetProps {
  open: boolean;
  onClose: () => void;
  appearance: TreeAppearance;
  onChangeAppearance: (next: TreeAppearance) => void;
  occasion: TreeOccasionId;
  onChangeOccasion: (next: TreeOccasionId) => void;
  season?: "christmas" | "new-year";
}

export function CreateTreeSheet({
  open,
  onClose,
  appearance,
  onChangeAppearance,
  occasion,
  onChangeOccasion,
  season = "christmas",
}: CreateTreeSheetProps) {
  const isNewYearSeason = season === "new-year";
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [unlockDate, setUnlockDate] = useState(() =>
    getSuggestedUnlockDateISO(occasion),
  );
  const [unlockTime, setUnlockTime] = useState("00:00");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedGlaze = findTreeGlaze(appearance.glaze);
  const nextYear = getNextNewYearLabel();

  const handleSelectOccasion = (next: TreeOccasionId) => {
    onChangeOccasion(next);
    if (next === "new-year") {
      setUnlockDate(getSuggestedUnlockDateISO("new-year"));
      setUnlockTime("00:00");
      onChangeAppearance({
        ...appearance,
        glaze: "midnight-ink",
        lights: "cascade",
        topper: "star",
        background: "twilight-stars",
      });
    } else if (next === "christmas") {
      setUnlockDate(getSuggestedUnlockDateISO("christmas"));
      setUnlockTime("00:00");
      onChangeAppearance({
        ...appearance,
        glaze: "sage-pine",
        lights: "twinkle",
        topper: "star",
        background: "twilight-stars",
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Give your tree a title so friends know who it's for.");
      return;
    }

    const localDateTime = new Date(`${unlockDate}T${unlockTime || "00:00"}:00`);
    if (Number.isNaN(localDateTime.getTime())) {
      setError("Choose a valid unlock date and time.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/trees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          unlockAt: localDateTime.toISOString(),
          occasion,
          glaze: appearance.glaze,
          topper: appearance.topper,
          lights: appearance.lights,
          ornaments: appearance.ornaments,
          floor: appearance.floor,
          background: appearance.background,
          website,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        slug?: string;
        ownerToken?: string;
        accessCode?: string;
      };

      if (!response.ok || !payload.slug) {
        setError(
          payload.error || "Could not create your tree. Please try again.",
        );
        return;
      }

      if (typeof window !== "undefined") {
        try {
          if (payload.ownerToken) {
            window.localStorage.setItem(
              `gift-tree:owner:${payload.slug}`,
              payload.ownerToken,
            );
          }
          if (payload.accessCode) {
            window.localStorage.setItem(
              `gift-tree:code:${payload.slug}`,
              payload.accessCode,
            );
          }
        } catch {
          // ignore storage quota errors
        }
      }

      router.push(`/t/${payload.slug}?welcome=1`);
    } catch {
      setError("Network error while creating your tree. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetContainer
      open={open}
      onClose={onClose}
      title="Make your tree"
      subtitle="Pick a title, unlock date, tree color, lights, and starry sky."
      footer={
        <div className="space-y-2.5">
          <button
            type="submit"
            form="create-tree-form"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-6 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(194,65,82,0.38)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? "Crafting your tree..." : "Create my tree"}
          </button>
          <p className="text-center text-xs text-[#9eb0cc]">
            Free, no account needed. Messages stay sealed on the server.
          </p>
        </div>
      }
    >
      <form id="create-tree-form" onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#e06c7a]/45 bg-[#c24152]/20 px-4 py-3 text-xs font-medium text-[#ffd6dc]"
          >
            {error}
          </div>
        )}

        <div className="honeypot-field" aria-hidden="true">
          <label htmlFor="tree-website">Website</label>
          <input
            id="tree-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        {/* Occasion switcher: Christmas focused now; New Year activates automatically Dec 26 */}
        {isNewYearSeason ? (
          <div>
            <span className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
              Occasion
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#faf5ec]/10 bg-[#0d1527]/65 p-1">
              {TREE_OCCASIONS.map((item) => {
                const active = occasion === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectOccasion(item.id)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11.5px] font-semibold transition",
                      active
                        ? "bg-[#dfbe76]/20 text-[#f7df9c] shadow-sm"
                        : "text-[#9cb0cc] hover:bg-[#faf5ec]/6 hover:text-[#faf5ec]",
                    )}
                  >
                    <span aria-hidden="true">{item.emoji}</span>
                    <span>
                      {item.id === "new-year" ? "New Year" : item.label}
                    </span>
                  </button>
                );
              })}
            </div>
            {occasion === "new-year" && (
              <p className="mt-1.5 text-[11.5px] text-[#f0dba6]/90">
                Unlocks at midnight on Jan 1, {nextYear} with gentle sky fireworks.
              </p>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-[#dfbe76]/20 bg-[#dfbe76]/8 px-3.5 py-2.5 text-xs text-[#f0dba6]">
            <span aria-hidden="true">🎄</span>
            <span>
              Christmas edition — switches automatically to New Year {nextYear} on Dec 26.
            </span>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="tree-title"
              className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]"
            >
              Tree title
            </label>
            <span className="text-[11px] text-[#8f9eb8]">
              {title.length}/{MAX_TREE_TITLE_LENGTH}
            </span>
          </div>
          <input
            id="tree-title"
            name="title"
            type="text"
            required
            maxLength={MAX_TREE_TITLE_LENGTH}
            placeholder={
              occasion === "new-year"
                ? `Cheers to ${nextYear} with Maya`
                : "Maya's winter tree"
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#faf5ec]/15 bg-[#0e172a]/75 px-3.5 text-sm text-[#faf5ec] placeholder:text-[#6f809e] transition focus:border-[#dfbe76]/65 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.35fr_1fr]">
            <div>
              <label
                htmlFor="unlock-date"
                className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]"
              >
                Unlock date
              </label>
              <input
                id="unlock-date"
                name="unlockDate"
                type="date"
                required
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#faf5ec]/15 bg-[#0e172a]/75 px-3 text-sm text-[#faf5ec] [color-scheme:dark] transition focus:border-[#dfbe76]/65 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="unlock-time"
                className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]"
              >
                Unlock time
              </label>
              <input
                id="unlock-time"
                name="unlockTime"
                type="time"
                required
                value={unlockTime}
                onChange={(e) => setUnlockTime(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#faf5ec]/15 bg-[#0e172a]/75 px-3 text-sm text-[#faf5ec] [color-scheme:dark] transition focus:border-[#dfbe76]/65 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(isNewYearSeason
              ? [
                  { label: "Dec 31", value: `${new Date().getFullYear()}-12-31` },
                  { label: `Jan 1, ${nextYear}`, value: `${nextYear}-01-01` },
                ]
              : [
                  { label: "Dec 25", value: `${new Date().getFullYear()}-12-25` },
                  { label: "Dec 31", value: `${new Date().getFullYear()}-12-31` },
                ]
            ).map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setUnlockDate(chip.value);
                  setUnlockTime("00:00");
                }}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                  unlockDate === chip.value
                    ? "border-[#dfbe76]/70 bg-[#dfbe76]/16 text-[#f7df9c]"
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#b8c4d9] hover:border-[#faf5ec]/28",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sky & Stars Background Selector */}
        <div className="border-t border-[#faf5ec]/10 pt-4">
          <span className="mb-2 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
            Sky &amp; stars background
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TREE_BACKGROUNDS.map((bg) => {
              const active = appearance.background === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChangeAppearance({ ...appearance, background: bg.id })
                  }
                  className={cn(
                    "group flex flex-col overflow-hidden rounded-xl border text-center transition",
                    active
                      ? "border-[#dfbe76] bg-[#dfbe76]/16"
                      : "border-[#faf5ec]/12 bg-[#faf5ec]/5 hover:border-[#faf5ec]/28",
                  )}
                >
                  <div
                    className="relative h-9 w-full border-b border-white/10"
                    style={{ background: bg.swatch }}
                  >
                    <span className="absolute left-2 top-1.5 h-1 w-1 rounded-full bg-white/85" />
                    <span className="absolute right-3 top-2.5 h-1 w-1 rounded-full bg-[#ffeab8]" />
                    <span className="absolute left-1/2 top-4 h-0.5 w-0.5 rounded-full bg-white/75" />
                  </div>
                  <span
                    className={cn(
                      "truncate px-1 py-1.5 text-[10.5px] font-semibold",
                      active ? "text-[#f7df9c]" : "text-[#d5dfef]",
                    )}
                  >
                    {bg.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tree Color + Custom Hex Picker */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
              Tree color
            </span>
            <span className="text-xs font-medium text-[#f0dba6]">
              {selectedGlaze.label}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {TREE_GLAZES.map((glaze) => {
              const active = appearance.glaze === glaze.id;
              const isPale =
                glaze.id === "pearl-cream" || glaze.id === "glacier-ice";
              return (
                <button
                  key={glaze.id}
                  type="button"
                  title={glaze.label}
                  aria-label={`${glaze.label} tree color`}
                  aria-pressed={active}
                  onClick={() =>
                    onChangeAppearance({ ...appearance, glaze: glaze.id })
                  }
                  className={cn(
                    "flex h-9 w-full items-center justify-center rounded-[11px] border shadow-inner transition",
                    active
                      ? "scale-105 border-[#f7df9c] ring-2 ring-[#dfbe76]/45"
                      : "border-white/15 hover:scale-105",
                  )}
                  style={{
                    background: `linear-gradient(145deg, rgba(255,255,255,0.2) 0%, transparent 55%, rgba(0,0,0,0.2) 100%), ${glaze.hex}`,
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

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#faf5ec]/12 bg-[#faf5ec]/5 px-3.5 py-2 text-xs font-medium text-[#e4ecf8] transition hover:border-[#dfbe76]/45">
            <span className="flex items-center gap-2">
              <span
                className="h-5 w-5 rounded-md border border-white/25"
                style={{ backgroundColor: selectedGlaze.hex }}
              />
              Build your own tree color
            </span>
            <span className="flex items-center gap-2 text-[11px] text-[#f0dba6]">
              {isHexColor(appearance.glaze)
                ? appearance.glaze.toUpperCase()
                : "Custom"}
              <input
                type="color"
                aria-label="Custom tree color"
                value={selectedGlaze.hex}
                onChange={(e) =>
                  onChangeAppearance({ ...appearance, glaze: e.target.value })
                }
                className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </span>
          </label>
        </div>

        {/* Lighting Patterns (6 modes!) */}
        <div>
          <span className="mb-2 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
            Lighting pattern
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {TREE_LIGHTS.map((light) => (
              <button
                key={light.id}
                type="button"
                aria-pressed={appearance.lights === light.id}
                onClick={() =>
                  onChangeAppearance({ ...appearance, lights: light.id })
                }
                className={cn(
                  "rounded-xl border px-2 py-2 text-xs font-medium transition",
                  appearance.lights === light.id
                    ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef] hover:border-[#faf5ec]/28",
                )}
              >
                {light.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
            Topper
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TREE_TOPPERS.map((topper) => (
              <button
                key={topper.id}
                type="button"
                aria-pressed={appearance.topper === topper.id}
                onClick={() =>
                  onChangeAppearance({ ...appearance, topper: topper.id })
                }
                className={cn(
                  "rounded-full border px-3.5 py-2 text-xs font-medium transition",
                  appearance.topper === topper.id
                    ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef] hover:border-[#faf5ec]/28",
                )}
              >
                {topper.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
            Ornaments
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TREE_ORNAMENTS.map((orn) => (
              <button
                key={orn.id}
                type="button"
                aria-pressed={appearance.ornaments === orn.id}
                onClick={() =>
                  onChangeAppearance({ ...appearance, ornaments: orn.id })
                }
                className={cn(
                  "rounded-full border px-3.5 py-2 text-xs font-medium transition",
                  appearance.ornaments === orn.id
                    ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef] hover:border-[#faf5ec]/28",
                )}
              >
                {orn.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]">
            Soft tree base
          </span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {TREE_FLOORS.map((floor) => (
              <button
                key={floor.id}
                type="button"
                aria-pressed={appearance.floor === floor.id}
                onClick={() =>
                  onChangeAppearance({ ...appearance, floor: floor.id })
                }
                className={cn(
                  "rounded-xl border px-2 py-2 text-xs font-medium transition",
                  appearance.floor === floor.id
                    ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef] hover:border-[#faf5ec]/28",
                )}
              >
                {floor.label}
              </button>
            ))}
          </div>
        </div>
      </form>
    </SheetContainer>
  );
}
