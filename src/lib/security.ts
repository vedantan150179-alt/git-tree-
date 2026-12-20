import "server-only";
import crypto from "node:crypto";

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // avoids 0/o/1/l/i confusion
const DEFAULT_SLUG_LENGTH = 9;

export function generateTreeSlug(length = DEFAULT_SLUG_LENGTH): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

export function generateOwnerToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a short human-friendly owner recovery code (e.g. GT-4K9P-7M2X)
 * so tree owners can reopen and customize their tree on any device.
 */
export function generateOwnerAccessCode(): string {
  const bytes = crypto.randomBytes(8);
  let raw = "";
  for (let i = 0; i < 8; i++) {
    raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `GT-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export function normalizeAccessCode(input: string): string {
  return input.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
}

export function hashOwnerToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function verifyOwnerToken(token: string, expectedHash: string): boolean {
  const actualBuf = Buffer.from(hashOwnerToken(token), "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Evaluates strictly against the server clock whether today is December 25 or
 * December 31 in the configured UNLOCK_TIMEZONE (default: Asia/Kolkata).
 */
export function isFestivalUnlockDay(now = new Date()): boolean {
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
  return month === 12 && (day === 25 || day === 31);
}

/**
 * Constant-time check against the optional server-only UNIVERSAL_OWNER_UNLOCK_CODE
 * environment variable (never hardcoded in source or exposed to clients).
 */
export function verifyUniversalUnlockCode(candidate: string): boolean {
  const configured = process.env.UNIVERSAL_OWNER_UNLOCK_CODE?.trim();
  if (!configured || configured.length < 4) return false;
  const a = Buffer.from(hashOwnerToken(candidate.trim().toUpperCase()), "hex");
  const b = Buffer.from(hashOwnerToken(configured.toUpperCase()), "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isHoneypotTripped(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function getClientIp(request: Request): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) return first;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp?.trim()) return realIp.trim();
  return "unknown";
}

export function hashRateLimitKey(scope: string, identifier: string): string {
  const salt =
    process.env.RATE_LIMIT_SALT ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "gift-tree-local-dev-salt";
  const digest = crypto
    .createHmac("sha256", salt)
    .update(`${scope}:${identifier}`)
    .digest("hex")
    .slice(0, 32);
  return `${scope}:${digest}`;
}

export const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

export function getCanonicalSiteUrl(request?: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (request) {
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      (request.url.startsWith("https://") ? "https" : "http");
    const host =
      request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      request.headers.get("host")?.trim();
    if (host) {
      return `${proto}://${host}`;
    }
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}
