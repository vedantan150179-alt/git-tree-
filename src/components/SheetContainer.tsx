"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface SheetContainerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Compact centered modal for FAQ / messages vs side/bottom drawer */
  variant?: "drawer" | "modal";
  maxWidthClass?: string;
}

export function SheetContainer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  variant = "drawer",
  maxWidthClass,
}: SheetContainerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  if (variant === "modal") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#060a14]/72 p-4 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={cn(
            "sheet-surface animate-modal-pop flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-[28px] border border-[#dfbe76]/24 bg-[#121b30]/96 text-[#faf5ec] shadow-[0_32px_96px_rgba(3,6,14,0.68),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl",
            maxWidthClass ?? "max-w-[520px]",
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#faf5ec]/10 px-6 pb-4 pt-5">
            <div className="min-w-0">
              <h2 className="font-serif text-[26px] font-medium leading-tight tracking-[-0.02em] text-[#faf5ec]">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1 text-sm text-[#a8b6ce]">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#faf5ec]/12 bg-[#faf5ec]/8 text-[#dce4f2] transition hover:border-[#dfbe76]/40 hover:bg-[#faf5ec]/14 hover:text-[#faf5ec]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="sheet-scroll flex-1 overflow-y-auto px-6 py-5">
            {children}
          </div>

          {footer && (
            <div className="border-t border-[#faf5ec]/10 bg-[#0d1527]/85 px-6 py-4">
              {footer}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-end md:items-end md:justify-stretch md:p-3.5"
      role="dialog"
      aria-modal="false"
      aria-label={title}
    >
      <aside className="sheet-surface animate-sheet-mobile md:animate-sheet-desktop pointer-events-auto flex max-h-[64dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-[#dfbe76]/22 bg-[#121b30]/96 text-[#faf5ec] shadow-[0_28px_88px_rgba(3,6,14,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl md:h-full md:max-h-full md:w-[444px] md:rounded-[28px]">
        {/* Mobile drag affordance bar */}
        <div className="flex justify-center pb-1 pt-2.5 md:hidden">
          <div className="h-1 w-10 rounded-full bg-[#faf5ec]/22" />
        </div>

        <div className="flex items-start justify-between gap-4 border-b border-[#faf5ec]/10 px-5 pb-3.5 pt-2.5 sm:px-6 md:pt-5">
          <div className="min-w-0">
            <h2 className="font-serif text-[25px] font-medium leading-tight tracking-[-0.02em] text-[#faf5ec]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-[13px] text-[#a8b6ce]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#faf5ec]/12 bg-[#faf5ec]/8 text-[#dce4f2] transition hover:border-[#dfbe76]/40 hover:bg-[#faf5ec]/14 hover:text-[#faf5ec]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="sheet-scroll flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {children}
        </div>

        {footer && (
          <div className="border-t border-[#faf5ec]/10 bg-[#0d1527]/85 px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
}
