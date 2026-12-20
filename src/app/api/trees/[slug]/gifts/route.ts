import { NextResponse } from "next/server";
import {
  getClientIp,
  hashRateLimitKey,
  isHoneypotTripped,
  NO_STORE_HEADERS,
} from "@/lib/security";
import { checkRateLimit, createGiftForTree } from "@/lib/store";
import {
  StoreNotConfiguredError,
  TreeFullError,
  TreeNotFoundError,
} from "@/lib/supabase/config";
import { createGiftSchema, slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8192;
const GIFT_PER_IP_LIMIT = 10;
const GIFT_PER_IP_WINDOW_SECONDS = 900; // 15 minutes
const GIFT_PER_TREE_LIMIT = 40;
const GIFT_PER_TREE_WINDOW_SECONDS = 3600; // 1 hour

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

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request body is too large." },
        { status: 413, headers: NO_STORE_HEADERS },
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

    // Honeypot trap: silently accept without saving to Supabase.
    if (
      rawBody &&
      typeof rawBody === "object" &&
      "website" in rawBody &&
      isHoneypotTripped((rawBody as { website?: unknown }).website)
    ) {
      return NextResponse.json(
        { ok: true, accepted: true },
        { status: 202, headers: NO_STORE_HEADERS },
      );
    }

    const parsed = createGiftSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message ?? "Please check your gift message.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    // Dual-layer atomic rate limit: per-IP and per-tree.
    const ip = getClientIp(request);
    const ipLimit = await checkRateLimit(
      hashRateLimitKey("gift-ip", ip),
      GIFT_PER_IP_LIMIT,
      GIFT_PER_IP_WINDOW_SECONDS,
    );
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "You're sending gifts a little too fast. Please wait a few minutes and try again.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(ipLimit.retryAfterSeconds),
          },
        },
      );
    }

    const treeLimit = await checkRateLimit(
      hashRateLimitKey("gift-tree", slug),
      GIFT_PER_TREE_LIMIT,
      GIFT_PER_TREE_WINDOW_SECONDS,
    );
    if (!treeLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "This tree is receiving lots of gifts right now. Please try again in a little while.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(treeLimit.retryAfterSeconds),
          },
        },
      );
    }

    const result = await createGiftForTree(slug, parsed.data);

    // Return wrapped box metadata only (never echo locked message payloads).
    return NextResponse.json(
      {
        ok: true,
        gift: result.gift,
        isUnlocked: result.isUnlocked,
        unlockAt: result.unlockAt,
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof TreeNotFoundError) {
      return NextResponse.json(
        { error: "We couldn't find that tree." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }
    if (error instanceof TreeFullError) {
      return NextResponse.json(
        { error: error.message },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    console.error("[POST /api/trees/[slug]/gifts]", error);
    return NextResponse.json(
      { error: "Could not leave your gift. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
