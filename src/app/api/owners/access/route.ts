import { NextResponse } from "next/server";
import {
  getClientIp,
  hashRateLimitKey,
  NO_STORE_HEADERS,
} from "@/lib/security";
import { checkRateLimit, recoverOwnerByAccessCode } from "@/lib/store";
import { StoreNotConfiguredError } from "@/lib/supabase/config";
import { accessCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = await checkRateLimit(
      hashRateLimitKey("owner-access", ip),
      10,
      900,
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many code attempts. Please wait a few minutes." },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(limit.retryAfterSeconds),
          },
        },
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
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Enter your owner code." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const match = await recoverOwnerByAccessCode(parsed.data.code);
    if (!match) {
      return NextResponse.json(
        { error: "We couldn't find a tree matching that owner code." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        slug: match.slug,
        title: match.title,
        ownerToken: match.ownerToken,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    console.error("[POST /api/owners/access]", error);
    return NextResponse.json(
      { error: "Could not verify that code right now." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
