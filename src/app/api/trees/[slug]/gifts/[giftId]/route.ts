import { NextResponse } from "next/server";
import { NO_STORE_HEADERS } from "@/lib/security";
import { getSingleGiftForTree } from "@/lib/store";
import { StoreNotConfiguredError } from "@/lib/supabase/config";
import { slugSchema, uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string; giftId: string }> },
) {
  try {
    const { slug: rawSlug, giftId: rawGiftId } = await context.params;
    const parsedSlug = slugSchema.safeParse(rawSlug);
    const parsedGiftId = uuidSchema.safeParse(rawGiftId);

    if (!parsedSlug.success || !parsedGiftId.success) {
      return NextResponse.json(
        { error: "Invalid tree or gift identifier." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const outcome = await getSingleGiftForTree(
      parsedSlug.data,
      parsedGiftId.data,
    );

    if (outcome.status === "not_found") {
      return NextResponse.json(
        { error: "Gift not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    if (outcome.status === "locked") {
      return NextResponse.json(
        {
          error: "This gift is still sealed until its unlock date.",
          unlockAt: outcome.unlockAt,
          serverNow: outcome.serverNow,
        },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { gift: outcome.gift },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    console.error("[GET /api/trees/[slug]/gifts/[giftId]]", error);
    return NextResponse.json(
      { error: "Failed to load this gift." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
