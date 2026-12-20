"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Unlock } from "lucide-react";
import type { TreeDetailResponse } from "@/lib/types";
import { SheetContainer } from "./SheetContainer";

interface OwnerCodeModalProps {
  open: boolean;
  onClose: () => void;
  /** When provided on a locked tree page, enables the Dec 25 / Dec 31 universal unlock tab */
  treeSlug?: string;
  ownerToken?: string | null;
  onUnlocked?: (detail: TreeDetailResponse) => void;
}

export function OwnerCodeModal({
  open,
  onClose,
  treeSlug,
  ownerToken,
  onUnlocked,
}: OwnerCodeModalProps) {
  const router = useRouter();
  const isUnlockMode = Boolean(treeSlug && ownerToken);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setError(null);
    setCode("");
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = code.trim();
    if (!trimmed) {
      setError("Enter a code first.");
      return;
    }

    setSubmitting(true);
    try {
      if (isUnlockMode && treeSlug && ownerToken) {
        const res = await fetch(`/api/trees/${treeSlug}/unlock`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-owner-token": ownerToken,
          },
          body: JSON.stringify({ code: trimmed }),
        });
        const payload = (await res.json()) as {
          error?: string;
          detail?: TreeDetailResponse;
        };
        if (!res.ok || !payload.detail) {
          setError(payload.error || "Could not unlock gifts with that code.");
          return;
        }
        onUnlocked?.(payload.detail);
        handleClose();
      } else {
        const res = await fetch("/api/owners/access", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: trimmed }),
        });
        const payload = (await res.json()) as {
          error?: string;
          slug?: string;
          ownerToken?: string;
        };
        if (!res.ok || !payload.slug || !payload.ownerToken) {
          setError(payload.error || "We couldn't find a tree with that code.");
          return;
        }
        try {
          window.localStorage.setItem(
            `gift-tree:owner:${payload.slug}`,
            payload.ownerToken,
          );
          window.localStorage.setItem(
            `gift-tree:code:${payload.slug}`,
            trimmed.toUpperCase(),
          );
        } catch {
          // ignore storage errors
        }
        handleClose();
        router.push(`/t/${payload.slug}`);
        router.refresh();
      }
    } catch {
      setError("Network error while checking code.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetContainer
      open={open}
      onClose={handleClose}
      variant="modal"
      maxWidthClass="max-w-[440px]"
      title={isUnlockMode ? "Festival unlock code" : "Open with owner code"}
      subtitle={
        isUnlockMode
          ? "Works only on December 25 and December 31 (server clock)."
          : "Enter your private GT-XXXX-XXXX code to manage your tree on this device."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#e06c7a]/45 bg-[#c24152]/20 px-4 py-3 text-xs font-medium text-[#ffd6dc]"
          >
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="owner-code-input"
            className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#a8b6ce]"
          >
            {isUnlockMode ? "Universal Dec 25 / Dec 31 code" : "Owner code"}
          </label>
          <input
            id="owner-code-input"
            type="text"
            required
            autoComplete="off"
            spellCheck={false}
            placeholder={isUnlockMode ? "Enter festival unlock code" : "GT-XXXX-XXXX"}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="h-12 w-full rounded-xl border border-[#faf5ec]/16 bg-[#0e172a]/80 px-4 text-center font-mono text-base tracking-[0.12em] text-[#f7df9c] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-[#6f809e] focus:border-[#dfbe76]/70 focus:outline-none"
          />
        </div>

        <p className="rounded-xl border border-[#dfbe76]/16 bg-[#dfbe76]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#d7dfed]">
          {isUnlockMode
            ? "To keep every gift private until the holidays, this code strictly unlocks only on December 25 and December 31."
            : "This restores your owner Customize & unlock access on this browser without affecting anyone's gifts."}
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c24152] to-[#d6574c] px-6 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(194,65,82,0.38)] transition hover:brightness-110 disabled:opacity-65"
        >
          {isUnlockMode ? (
            <Unlock className="h-4 w-4" />
          ) : (
            <KeyRound className="h-4 w-4" />
          )}
          {submitting
            ? "Checking..."
            : isUnlockMode
              ? "Unlock gifts"
              : "Open my tree"}
        </button>
      </form>
    </SheetContainer>
  );
}
