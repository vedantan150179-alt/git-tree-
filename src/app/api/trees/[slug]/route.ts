import { NextResponse } from "next/server";
import {
  getClientIp,
  hashRateLimitKey,
  NO_STORE_HEADERS,
} from "@/lib/security";
import {
  checkRateLimit,
  getTreeDetailBySlug,
  updateTreeAppearance,
} from "@/lib/store";
import { StoreNotConfiguredError } from "@/lib/supabase/config";
import { slugSchema, updateTreeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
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

    const detail = await getTreeDetailBySlug(parsedSlug.data);
    if (!detail) {
      return NextResponse.json(
        { error: "We couldn't find that tree." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(detail, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    console.error("[GET /api/trees/[slug]]", error);
    return NextResponse.json(
      { error: "Failed to load this tree." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function PATCH(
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

    const ownerToken = request.headers.get("x-owner-token")?.trim() ?? "";
    if (ownerToken.length < 16 || ownerToken.length > 128) {
      return NextResponse.json(
        { error: "Only this tree's creator can customize it." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const ip = getClientIp(request);
    const limit = await checkRateLimit(
      hashRateLimitKey("update-tree", ip),
      20,
      900,
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many edits right now. Please wait a moment." },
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

    const parsed = updateTreeSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please check the tree options.",
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const result = await updateTreeAppearance(
      parsedSlug.data,
      ownerToken,
      parsed.data,
    );

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Tree not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }
    if (result.status === "forbidden") {
      return NextResponse.json(
        { error: "Only this tree's creator can customize it." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { ok: true, tree: result.tree },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    console.error("[PATCH /api/trees/[slug]]", error);
    return NextResponse.json(
      { error: "Could not save tree changes." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
