import { cn } from "@/lib/cn";
import type { TreeBackgroundId } from "@/lib/styles";

const SKY_CLASS_MAP: Record<TreeBackgroundId, string> = {
  "twilight-stars": "sky-twilight-stars",
  "aurora-sky": "sky-aurora-sky",
  "moonlight-blue": "sky-moonlight-blue",
  "rose-dusk": "sky-rose-dusk",
  "cozy-hearth": "sky-cozy-hearth",
  "frost-morning": "sky-frost-morning",
};

export function SkyBackdrop({
  background = "twilight-stars",
}: {
  background?: TreeBackgroundId;
}) {
  const skyClass = SKY_CLASS_MAP[background] ?? "sky-twilight-stars";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-700",
        skyClass,
      )}
    >
      {/* Distant twinkling starfield (subtle on frost dawn) */}
      <div
        className={cn(
          "starfield-layer absolute inset-0",
          background === "frost-morning" ? "opacity-30" : "opacity-85",
        )}
      />
      <div
        className={cn(
          "starfield-layer-alt absolute inset-0",
          background === "frost-morning" ? "opacity-20" : "opacity-75",
        )}
      />

      {/* Soft waving aurora veil */}
      {background === "aurora-sky" && (
        <div
          className="animate-aurora-veil absolute -inset-x-1/4 top-0 h-[55%] blur-3xl"
          style={{
            background:
              "linear-gradient(115deg, transparent 10%, rgba(62,214,186,0.22) 32%, rgba(124,116,232,0.22) 55%, rgba(68,186,204,0.18) 76%, transparent 92%)",
          }}
        />
      )}

      {/* Luminous crescent/full moon accent */}
      {background === "moonlight-blue" && (
        <div className="absolute right-[10%] top-[10%] h-24 w-24 rounded-full bg-gradient-to-br from-[#f2f7ff] via-[#d7e6f7] to-[#a9c4e3] opacity-75 shadow-[0_0_80px_rgba(210,232,255,0.45)] sm:h-28 sm:w-28" />
      )}

      {/* Cozy fireside warm radial ember glow */}
      {background === "cozy-hearth" && (
        <div
          className="absolute inset-x-0 bottom-[-10%] h-[55%] blur-3xl"
          style={{
            background:
              "radial-gradient(50% 60% at 50% 65%, rgba(235, 134, 72, 0.28), transparent 72%)",
          }}
        />
      )}
    </div>
  );
}
