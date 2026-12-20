import { cn } from "@/lib/cn";

export function BuilderBadge({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "pointer-events-none select-none text-[11px] font-medium tracking-[0.02em] text-[#d5deed]/70",
        className,
      )}
    >
      Built by{" "}
      <span className="font-serif italic text-[#f0dba6]/90">Velvet_heart</span>{" "}
      <span aria-hidden="true">🌼</span>
    </p>
  );
}
