import "server-only";

export type ActiveSeason = "christmas" | "new-year";

/**
 * Automatically switches the hosted website from Christmas mode to New Year
 * mode on December 26 at 00:00 in UNLOCK_TIMEZONE (default: Asia/Kolkata) —
 * zero redeploy required.
 *
 * Set SEASON_OVERRIDE=christmas or SEASON_OVERRIDE=new-year only for local testing.
 */
export function getActiveSeason(now = new Date()): ActiveSeason {
  const override = process.env.SEASON_OVERRIDE?.trim().toLowerCase();
  if (override === "new-year") return "new-year";
  if (override === "christmas") return "christmas";

  const tz = process.env.UNLOCK_TIMEZONE?.trim() || "Asia/Kolkata";
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      month: "numeric",
      day: "numeric",
    }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      month: "numeric",
      day: "numeric",
    }).formatToParts(now);
  }

  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  // Dec 26–31 and Jan 1–7 automatically display New Year mode.
  if ((month === 12 && day >= 26) || (month === 1 && day <= 7)) {
    return "new-year";
  }
  return "christmas";
}

export function getNewYearDisplayYear(now = new Date()): string {
  const tz = process.env.UNLOCK_TIMEZONE?.trim() || "Asia/Kolkata";
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
    }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      year: "numeric",
      month: "numeric",
    }).formatToParts(now);
  }
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  return String(month === 1 ? year : year + 1);
}
