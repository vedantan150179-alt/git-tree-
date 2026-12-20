"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { SheetContainer } from "./SheetContainer";

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

type Category = "All" | "Gifts" | "Privacy" | "My tree";

const FAQ_ITEMS: {
  id: string;
  category: Exclude<Category, "All">;
  question: string;
  answer: string;
}[] = [
  {
    id: "how-it-works",
    category: "My tree",
    question: "How does Gift Tree work?",
    answer:
      "Create a tree with a title, an unlock date, and your own custom tree color, lighting pattern, starry sky background, and soft woodland base. Share your unique link so friends can wrap a box, pick a sticker, and tuck a note inside.",
  },
  {
    id: "before-unlock",
    category: "Privacy",
    question: "Can anyone peek at messages before the unlock date?",
    answer:
      "No. Gift messages live in a separate Supabase table protected by Row Level Security. Before your unlock timestamp passes on the server clock, Postgres refuses to return any message and our API never sends message text or sender names to the browser.",
  },
  {
    id: "opening-gifts",
    category: "Gifts",
    question: "How do gifts open on the unlock date?",
    answer:
      "When the countdown hits zero, refresh or stay on the page — the tree unlocks automatically, glowing softly around each box. Tap any gift box (or open the full gift list) to pop its lid and read the note inside.",
  },
  {
    id: "leaving-gift",
    category: "Gifts",
    question: "Do friends need an account to leave a gift?",
    answer:
      "Not at all. Anyone with your link can pick a box shape, wrapping paper, tint, and ribbon, add an optional name, and write a message up to 500 characters.",
  },
  {
    id: "spam-protection",
    category: "Privacy",
    question: "How are trees protected from spam?",
    answer:
      "Every submission passes strict server-side validation, a hidden honeypot trap field, and atomic rate limiting per IP address and per tree stored safely as hashed keys.",
  },
  {
    id: "sharing",
    category: "My tree",
    question: "How should I share my link?",
    answer:
      "Tap Share in the top bar to copy your short link or send it directly on WhatsApp, Messages, or Instagram Stories. Shared links even include a rich preview card.",
  },
];

const CATEGORIES: Category[] = ["All", "Gifts", "Privacy", "My tree"];

export function HelpModal({ open, onClose }: HelpModalProps) {
  const [activeCategory, setActiveCategory] = useState<Category>("All");
  const [openId, setOpenId] = useState<string>("before-unlock");

  const filtered =
    activeCategory === "All"
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.category === activeCategory);

  return (
    <SheetContainer
      open={open}
      onClose={onClose}
      variant="modal"
      title="How it works"
      subtitle="A calm, time-locked mailbox dressed as a winter spruce."
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setActiveCategory(category)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
              activeCategory === category
                ? "border-[#dfbe76] bg-[#dfbe76]/16 text-[#f7df9c]"
                : "border-[#faf5ec]/12 bg-[#faf5ec]/5 text-[#b8c4d9] hover:border-[#faf5ec]/28 hover:text-[#faf5ec]",
            )}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="divide-y divide-[#faf5ec]/10 overflow-hidden rounded-2xl border border-[#faf5ec]/12 bg-[#18243e]/75">
        {filtered.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? "" : item.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-medium text-[#faf5ec] transition hover:bg-[#faf5ec]/5"
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-[#dfbe76] transition-transform",
                    isOpen && "rotate-180",
                  )}
                />
              </button>
              {isOpen && (
                <p className="px-4 pb-4 text-[13.5px] leading-relaxed text-[#c3cee2]">
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-center text-[11.5px] font-medium text-[#b8c4d9]/80">
        Built by{" "}
        <span className="font-serif italic text-[#f0dba6]">Velvet_heart</span>{" "}
        <span aria-hidden="true">🌼</span>
      </p>
    </SheetContainer>
  );
}
