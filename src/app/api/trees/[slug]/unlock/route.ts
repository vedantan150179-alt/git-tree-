import { NextResponse } from "next/server";
import {
  getClientIp,
  hashRateLimitKey,
  isFestivalUnlockDay,
  NO_STORE_HEADERS,
  verifyUniversalUnlockCode,
} from "@/lib/security";
import {
  checkRateLimit,
  getTreeDetailBySlug,
  unlockTreeForOwner,
  verifyTreeOwner,
} from "@/lib/store";
import { StoreNotConfiguredError } from "@/lib/supabase/config";
import { accessCodeSchema, slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Allows a verified tree owner to open gifts using the server-configured
 * UNIVERSAL_OWNER_UNLOCK_CODE strictly on December 25 or December 31 (server clock).
 * Refuses with 403 on all other days so messages never leak early.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug: rawSlug } = await context.params;
    const parsedSlug = slugSchema.safeParse(rawSlug);
    if (!parsedSlug.success) {
      return NextResponse.json(
        { error: "Invalid tree link." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    const slug = parsedSlug.data;

    const ip = getClientIp(request);
    const limit = await checkRateLimit(
      hashRateLimitKey("festival-unlock", ip),
      8,
      900,
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many unlock attempts. Please wait a few minutes." },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(limit.retryAfterSeconds),
          },
        },
      );
    }

    // Strict date gate: never unlock early before Dec 25 or Dec 31.
    if (!isFestivalUnlockDay()) {
      return NextResponse.json(
        {
          error:
            "The universal owner unlock code only opens gifts on December 25 and December 31.",
        },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    if (!process.env.UNIVERSAL_OWNER_UNLOCK_CODE?.trim()) {
      return NextResponse.json(
        {
          error:
            "Universal festival unlock code is not configured on this server.",
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const ownerToken = request.headers.get("x-owner-token")?.trim() ?? "";
    if (!ownerToken) {
      return NextResponse.json(
        {
          error:
            "Open this tree with your personal owner code first to confirm ownership.",
        },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const ownership = await verifyTreeOwner(slug, ownerToken);
    if (!ownership.ok) {
      return NextResponse.json(
        { error: ownership.notFound ? "Tree not found." : "Only this tree's owner can use the unlock code." },
        { status: ownership.notFound ? 404 : 403, headers: NO_STORE_HEADERS },
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const parsed = accessCodeSchema.safeParse(rawBody);
    if (!parsed.success || !verifyUniversalUnlockCode(parsed.data.code)) {
      return NextResponse.json(
        { error: "Incorrect unlock code." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    await unlockTreeForOwner(ownership.treeId);
    const unlocked = await getTreeDetailBySlug(slug);

    return NextResponse.json(
      { ok: true, detail: unlocked },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    console.error("[POST /api/trees/[slug]/unlock]", error);
    return NextResponse.json(
      { error: "Could not unlock this tree right now." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
