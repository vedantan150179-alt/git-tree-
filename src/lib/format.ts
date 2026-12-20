export function formatDateLong(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

export function formatDateTimeReadable(
  iso: string,
  timeZone?: string,
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

export function formatGiftCount(count: number): string {
  if (count === 0) return "No gifts under the tree yet";
  if (count === 1) return "1 gift under the tree";
  return `${count} gifts under the tree`;
}

export interface CountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getCountdownParts(
  unlockAtIso: string,
  nowMs: number,
): CountdownParts {
  const targetMs = new Date(unlockAtIso).getTime();
  const totalMs = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(totalMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { totalMs, days, hours, minutes, seconds };
}

export function formatUnlockHeadline(
  unlockAtIso: string,
  nowMs: number,
  timeZone?: string,
): string {
  const parts = getCountdownParts(unlockAtIso, nowMs);
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(unlockAtIso));

  if (parts.totalMs <= 0) {
    return "They're open! Tap any box to read it.";
  }
  if (parts.days >= 2) {
    return `They open in ${parts.days} days, on ${dateLabel}.`;
  }
  if (parts.days === 1) {
    return `They open tomorrow, on ${dateLabel}.`;
  }
  const hh = String(parts.hours).padStart(2, "0");
  const mm = String(parts.minutes).padStart(2, "0");
  const ss = String(parts.seconds).padStart(2, "0");
  return `They open in ${hh}:${mm}:${ss}.`;
}
