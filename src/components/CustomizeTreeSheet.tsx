"use client";

import { useState, type FormEvent } from "react";
import { Check, Palette } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  findTreeGlaze,
  isHexColor,
  TREE_BACKGROUNDS,
  TREE_FLOORS,
  TREE_GLAZES,
  TREE_LIGHTS,
  TREE_ORNAMENTS,
  TREE_TOPPERS,
  type TreeAppearance,
} from "@/lib/styles";
import type { TreePublicDTO } from "@/lib/types";
import { SheetContainer } from "./SheetContainer";

interface CustomizeTreeSheetProps {
  open: boolean;
  onClose: () => void;
  slug: string;
  ownerToken: string;
  appearance: TreeAppearance;
  onChangeAppearance: (next: TreeAppearance) => void;
  onSaved: (tree: TreePublicDTO) => void;
  onRevert: () => void;
}

export function CustomizeTreeSheet({
  open,
  onClose,
  slug,
  ownerToken,
  appearance,
  onChangeAppearance,
  onSaved,
  onRevert,
}: CustomizeTreeSheetProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedGlaze = findTreeGlaze(appearance.glaze);

  const handleClose = () => {
    setError(null);
    onRevert();
    onClose();
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/trees/${slug}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-owner-token": ownerToken,
        },
        body: JSON.stringify(appearance),
      });
      const payload = (await res.json()) as {
        error?: string;
        tree?: TreePublicDTO;
      };
      if (!res.ok || !payload.tree) {
        setError(payload.error || "Could not save changes.");
        return;
      }
      onSaved(payload.tree);
      onClose();
    } catch {
      setError("Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SheetContainer
      open={open}
      onClose={handleClose}
      title="Customize your tree"
      subtitle="Only you can edit this tree — changes preview live."
      footer={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#faf5ec]/16 bg-[#faf5ec]/6 px-4 text-xs font-semibold text-[#dce4f2] transition hover:border-[#dfbe76]/45"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="customize-tree-form"
            disabled={saving}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(194,65,82,0.38)] transition hover:brightness-110 disabled:opacity-65"
          >
            <Palette className="h-4 w-4" />
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      }
    >
      <form
        id="customize-tree-form"
        onSubmit={handleSave}
        className="space-y-4"
      >
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#e06c7a]/45 bg-[#c24152]/20 px-4 py-3 text-xs font-medium text-[#ffd6dc]"
          >
            {error}
          </div>
        )}

        <div>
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
                    "flex flex-col overflow-hidden rounded-xl border text-center transition",
                    active
                      ? "border-[#dfbe76] bg-[#dfbe76]/16"
                      : "border-[#faf5ec]/12 bg-[#faf5ec]/5 hover:border-[#faf5ec]/28",
                  )}
                >
                  <div
                    className="relative h-8 w-full border-b border-white/10"
                    style={{ background: bg.swatch }}
                  >
                    <span className="absolute left-2 top-1.5 h-1 w-1 rounded-full bg-white/85" />
                    <span className="absolute right-3 top-2.5 h-1 w-1 rounded-full bg-[#ffeab8]" />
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
              Custom tree color
            </span>
            <span className="flex items-center gap-2 text-[11px] text-[#f0dba6]">
              {isHexColor(appearance.glaze)
                ? appearance.glaze.toUpperCase()
                : "Pick any"}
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
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef]",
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
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                  appearance.topper === topper.id
                    ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef]",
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
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                  appearance.ornaments === orn.id
                    ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef]",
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
                    : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#d5dfef]",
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
