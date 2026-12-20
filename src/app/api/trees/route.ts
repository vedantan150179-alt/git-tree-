import { NextResponse } from "next/server";
import {
  getCanonicalSiteUrl,
  getClientIp,
  hashRateLimitKey,
  isHoneypotTripped,
  NO_STORE_HEADERS,
} from "@/lib/security";
import { checkRateLimit, createTree } from "@/lib/store";
import { StoreNotConfiguredError } from "@/lib/supabase/config";
import { createTreeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4096;
const CREATE_TREE_LIMIT = 5;
const CREATE_TREE_WINDOW_SECONDS = 3600;

export async function POST(request: Request) {
  try {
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

    // Honeypot check before any write or heavy work.
    if (
      rawBody &&
      typeof rawBody === "object" &&
      "website" in rawBody &&
      isHoneypotTripped((rawBody as { website?: unknown }).website)
    ) {
      return NextResponse.json(
        { ok: true },
        { status: 202, headers: NO_STORE_HEADERS },
      );
    }

    const parsed = createTreeSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message ?? "Please check the form fields.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const ip = getClientIp(request);
    const rateKey = hashRateLimitKey("create-tree", ip);
    const limit = await checkRateLimit(
      rateKey,
      CREATE_TREE_LIMIT,
      CREATE_TREE_WINDOW_SECONDS,
    );

    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "You've created several trees recently. Please wait a bit before making another.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(limit.retryAfterSeconds),
          },
        },
      );
    }

    const { tree, ownerToken, accessCode } = await createTree(parsed.data);
    const baseUrl = getCanonicalSiteUrl(request);
    const path = `/t/${tree.slug}`;

    return NextResponse.json(
      {
        ok: true,
        slug: tree.slug,
        path,
        url: `${baseUrl}${path}`,
        ownerToken,
        accessCode,
        tree,
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    console.error("[POST /api/trees]", error);
    return NextResponse.json(
      { error: "Something went wrong while creating your tree." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
