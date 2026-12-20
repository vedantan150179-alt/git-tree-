import "server-only";
import { buildStyleKey, MAX_GIFTS_PER_TREE } from "../styles";
import {
  generateOwnerAccessCode,
  generateOwnerToken,
  generateTreeSlug,
  hashOwnerToken,
  normalizeAccessCode,
  verifyOwnerToken,
} from "../security";
import type {
  LockedGiftDTO,
  TreeDetailResponse,
  TreePublicDTO,
  UnlockedGiftDTO,
} from "../types";
import type {
  CreateGiftInput,
  CreateTreeInput,
  UpdateTreeInput,
} from "../validation";
import { createAdminSupabaseClient } from "../supabase/admin";
import { createPublicSupabaseClient } from "../supabase/public";
import {
  isLocalDevStoreEnabled,
  isSupabaseConfigured,
  StoreNotConfiguredError,
  TreeFullError,
  TreeNotFoundError,
} from "../supabase/config";
import {
  localCheckRateLimit,
  localCreateGiftForTree,
  localCreateTree,
  localFindTreeByAccessCodeHash,
  localGetSingleGiftForTree,
  localGetTreeDetailBySlug,
  localGetTreeOwnerHash,
  localUnlockTreeNow,
  localUpdateTreeAppearance,
} from "./local-dev-store";

interface TreeRow {
  id: string;
  slug: string;
  title: string;
  unlock_at: string;
  occasion?: string;
  glaze: string;
  topper: string;
  lights: string;
  ornaments: string;
  floor: string;
  background?: string;
  created_at: string;
  is_unlocked?: boolean;
  server_now?: string;
}

interface GiftRow {
  id: string;
  tree_id: string;
  style: string;
  box_shape: string;
  box_pattern: string;
  box_color: string;
  ribbon_color: string;
  sticker?: string;
  slot_index: number;
  created_at: string;
}

interface GiftMessageRow {
  gift_id: string;
  tree_id: string;
  sender_name: string | null;
  message: string;
}

function mapTreeRow(row: TreeRow): TreePublicDTO {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    unlockAt: row.unlock_at,
    createdAt: row.created_at,
    occasion: (row.occasion ?? "christmas") as TreePublicDTO["occasion"],
    glaze: row.glaze as TreePublicDTO["glaze"],
    topper: row.topper as TreePublicDTO["topper"],
    lights: row.lights as TreePublicDTO["lights"],
    ornaments: row.ornaments as TreePublicDTO["ornaments"],
    floor: row.floor as TreePublicDTO["floor"],
    background: (row.background ?? "twilight-stars") as TreePublicDTO["background"],
  };
}

function mapGiftRow(row: GiftRow): LockedGiftDTO {
  return {
    id: row.id,
    style: row.style,
    boxShape: row.box_shape as LockedGiftDTO["boxShape"],
    boxPattern: row.box_pattern as LockedGiftDTO["boxPattern"],
    boxColor: row.box_color as LockedGiftDTO["boxColor"],
    ribbonColor: row.ribbon_color as LockedGiftDTO["ribbonColor"],
    sticker: (row.sticker ?? "none") as LockedGiftDTO["sticker"],
    slotIndex: row.slot_index,
    createdAt: row.created_at,
  };
}

function ensureBackendMode(): "supabase" | "local" {
  if (isSupabaseConfigured()) return "supabase";
  if (isLocalDevStoreEnabled()) return "local";
  throw new StoreNotConfiguredError();
}

export async function createTree(
  input: CreateTreeInput,
): Promise<{ tree: TreePublicDTO; ownerToken: string; accessCode: string }> {
  const mode = ensureBackendMode();
  const ownerToken = generateOwnerToken();
  const ownerTokenHash = hashOwnerToken(ownerToken);
  const accessCode = generateOwnerAccessCode();
  const accessCodeHash = hashOwnerToken(normalizeAccessCode(accessCode));

  if (mode === "local") {
    const slug = generateTreeSlug();
    const tree = localCreateTree(slug, input, ownerTokenHash, accessCodeHash);
    return { tree, ownerToken, accessCode };
  }

  const admin = createAdminSupabaseClient();

  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = generateTreeSlug();
    const { data, error } = await admin
      .from("trees")
      .insert({
        slug,
        title: input.title,
        unlock_at: input.unlockAt,
        occasion: input.occasion,
        glaze: input.glaze,
        topper: input.topper,
        lights: input.lights,
        ornaments: input.ornaments,
        floor: input.floor,
        background: input.background,
      })
      .select(
        "id, slug, title, unlock_at, occasion, glaze, topper, lights, ornaments, floor, background, created_at",
      )
      .single<TreeRow>();

    if (!error && data) {
      await admin.from("tree_owners").insert({
        tree_id: data.id,
        owner_token_hash: ownerTokenHash,
        access_code_hash: accessCodeHash,
      });
      return { tree: mapTreeRow(data), ownerToken, accessCode };
    }

    if (error?.code !== "23505") {
      throw new Error(error?.message || "Failed to create tree.");
    }
  }

  throw new Error("Could not allocate a unique tree link. Please try again.");
}

export async function recoverOwnerByAccessCode(
  rawCode: string,
): Promise<{ slug: string; title: string; ownerToken: string } | null> {
  const mode = ensureBackendMode();
  const codeHash = hashOwnerToken(normalizeAccessCode(rawCode));
  const newOwnerToken = generateOwnerToken();
  const newOwnerTokenHash = hashOwnerToken(newOwnerToken);

  if (mode === "local") {
    const match = localFindTreeByAccessCodeHash(codeHash, newOwnerTokenHash);
    if (!match) return null;
    return { ...match, ownerToken: newOwnerToken };
  }

  const admin = createAdminSupabaseClient();
  const { data: ownerRow, error } = await admin
    .from("tree_owners")
    .select("tree_id")
    .eq("access_code_hash", codeHash)
    .maybeSingle<{ tree_id: string }>();

  if (error || !ownerRow) return null;

  await admin
    .from("tree_owners")
    .update({ owner_token_hash: newOwnerTokenHash })
    .eq("tree_id", ownerRow.tree_id);

  const { data: treeRow } = await admin
    .from("trees")
    .select("slug, title")
    .eq("id", ownerRow.tree_id)
    .single<{ slug: string; title: string }>();

  if (!treeRow) return null;
  return {
    slug: treeRow.slug,
    title: treeRow.title,
    ownerToken: newOwnerToken,
  };
}

export async function verifyTreeOwner(
  slug: string,
  ownerToken: string,
): Promise<{ ok: true; treeId: string } | { ok: false; notFound?: boolean }> {
  const mode = ensureBackendMode();

  if (mode === "local") {
    const owner = localGetTreeOwnerHash(slug);
    if (!owner) {
      const exists = localGetTreeDetailBySlug(slug);
      return exists ? { ok: false } : { ok: false, notFound: true };
    }
    return verifyOwnerToken(ownerToken, owner.ownerTokenHash)
      ? { ok: true, treeId: owner.treeId }
      : { ok: false };
  }

  const publicClient = createPublicSupabaseClient();
  const { data: treeRows } = await publicClient.rpc("get_tree_by_slug", {
    p_slug: slug,
  });
  const treeRow = (treeRows as TreeRow[] | null)?.[0];
  if (!treeRow) return { ok: false, notFound: true };

  const admin = createAdminSupabaseClient();
  const { data: ownerRow } = await admin
    .from("tree_owners")
    .select("owner_token_hash")
    .eq("tree_id", treeRow.id)
    .maybeSingle<{ owner_token_hash: string }>();

  if (!ownerRow) return { ok: false };
  return verifyOwnerToken(ownerToken, ownerRow.owner_token_hash)
    ? { ok: true, treeId: treeRow.id }
    : { ok: false };
}

export async function unlockTreeForOwner(
  treeId: string,
): Promise<TreePublicDTO | null> {
  const mode = ensureBackendMode();
  if (mode === "local") {
    return localUnlockTreeNow(treeId);
  }
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("trees")
    .update({ unlock_at: new Date(Date.now() - 1000).toISOString() })
    .eq("id", treeId)
    .select(
      "id, slug, title, unlock_at, occasion, glaze, topper, lights, ornaments, floor, background, created_at",
    )
    .single<TreeRow>();

  if (error || !data) return null;
  return mapTreeRow(data);
}

export async function updateTreeAppearance(
  slug: string,
  ownerToken: string,
  input: UpdateTreeInput,
): Promise<
  | { status: "not_found" }
  | { status: "forbidden" }
  | { status: "ok"; tree: TreePublicDTO }
> {
  const mode = ensureBackendMode();

  if (mode === "local") {
    const owner = localGetTreeOwnerHash(slug);
    if (!owner) {
      const exists = localGetTreeDetailBySlug(slug);
      return exists ? { status: "forbidden" } : { status: "not_found" };
    }
    if (!verifyOwnerToken(ownerToken, owner.ownerTokenHash)) {
      return { status: "forbidden" };
    }
    const updated = localUpdateTreeAppearance(owner.treeId, input);
    if (!updated) return { status: "not_found" };
    return { status: "ok", tree: updated };
  }

  const publicClient = createPublicSupabaseClient();
  const { data: treeRows, error: treeError } = await publicClient.rpc(
    "get_tree_by_slug",
    { p_slug: slug },
  );
  if (treeError) throw new Error(treeError.message || "Failed to load tree.");
  const treeRow = (treeRows as TreeRow[] | null)?.[0];
  if (!treeRow) return { status: "not_found" };

  const admin = createAdminSupabaseClient();
  const { data: ownerRow, error: ownerError } = await admin
    .from("tree_owners")
    .select("owner_token_hash")
    .eq("tree_id", treeRow.id)
    .maybeSingle<{ owner_token_hash: string }>();

  if (ownerError || !ownerRow) return { status: "forbidden" };
  if (!verifyOwnerToken(ownerToken, ownerRow.owner_token_hash)) {
    return { status: "forbidden" };
  }

  const { data: updated, error: updateError } = await admin
    .from("trees")
    .update({
      ...(input.title ? { title: input.title } : {}),
      ...(input.occasion ? { occasion: input.occasion } : {}),
      glaze: input.glaze,
      topper: input.topper,
      lights: input.lights,
      ornaments: input.ornaments,
      floor: input.floor,
      background: input.background,
    })
    .eq("id", treeRow.id)
    .select(
      "id, slug, title, unlock_at, occasion, glaze, topper, lights, ornaments, floor, background, created_at",
    )
    .single<TreeRow>();

  if (updateError || !updated) {
    throw new Error(updateError?.message || "Failed to update tree.");
  }

  return { status: "ok", tree: mapTreeRow(updated) };
}

export async function getTreeDetailBySlug(
  slug: string,
): Promise<TreeDetailResponse | null> {
  const mode = ensureBackendMode();
  if (mode === "local") {
    return localGetTreeDetailBySlug(slug);
  }

  const publicClient = createPublicSupabaseClient();

  const { data: treeRows, error: treeError } = await publicClient.rpc(
    "get_tree_by_slug",
    { p_slug: slug },
  );
  if (treeError) {
    throw new Error(treeError.message || "Failed to load tree.");
  }

  const treeRow = (treeRows as TreeRow[] | null)?.[0];
  if (!treeRow) return null;

  const { data: giftRows, error: giftError } = await publicClient.rpc(
    "get_tree_gifts",
    { p_slug: slug },
  );
  if (giftError) {
    throw new Error(giftError.message || "Failed to load gifts.");
  }

  const tree = mapTreeRow(treeRow);
  const serverNow = treeRow.server_now ?? new Date().toISOString();
  const lockedGifts = ((giftRows as GiftRow[] | null) ?? []).map(mapGiftRow);
  const isUnlocked =
    Boolean(treeRow.is_unlocked) &&
    new Date(tree.unlockAt).getTime() <= new Date(serverNow).getTime();

  // Defense-in-depth Layer 2: when locked, NEVER query gift_messages at all.
  if (!isUnlocked) {
    return {
      isUnlocked: false,
      serverNow,
      tree,
      giftCount: lockedGifts.length,
      gifts: lockedGifts,
    };
  }

  // Defense-in-depth Layer 1: read gift_messages with the ANON key client so
  // Postgres RLS (public.is_tree_unlocked(tree_id)) independently enforces the lock.
  const { data: messageRows, error: msgError } = await publicClient
    .from("gift_messages")
    .select("gift_id, tree_id, sender_name, message")
    .eq("tree_id", tree.id);

  if (msgError) {
    throw new Error(msgError.message || "Failed to load unlocked messages.");
  }

  const messagesByGiftId = new Map<string, GiftMessageRow>(
    ((messageRows as GiftMessageRow[] | null) ?? []).map((row) => [
      row.gift_id,
      row,
    ]),
  );

  const unlockedGifts: UnlockedGiftDTO[] = lockedGifts
    .map((gift) => {
      const msg = messagesByGiftId.get(gift.id);
      if (!msg) return null;
      return {
        ...gift,
        senderName: msg.sender_name,
        message: msg.message,
      };
    })
    .filter((item): item is UnlockedGiftDTO => item !== null);

  return {
    isUnlocked: true,
    serverNow,
    tree,
    giftCount: unlockedGifts.length,
    gifts: unlockedGifts,
  };
}

export async function createGiftForTree(
  slug: string,
  input: CreateGiftInput,
): Promise<{ gift: LockedGiftDTO; isUnlocked: boolean; unlockAt: string }> {
  const mode = ensureBackendMode();
  if (mode === "local") {
    return localCreateGiftForTree(slug, input);
  }

  const publicClient = createPublicSupabaseClient();
  const { data: treeRows, error: treeError } = await publicClient.rpc(
    "get_tree_by_slug",
    { p_slug: slug },
  );
  if (treeError) {
    throw new Error(treeError.message || "Failed to look up tree.");
  }
  const treeRow = (treeRows as TreeRow[] | null)?.[0];
  if (!treeRow) {
    throw new TreeNotFoundError();
  }

  const styleKey = buildStyleKey({
    boxShape: input.boxShape as LockedGiftDTO["boxShape"],
    boxPattern: input.boxPattern as LockedGiftDTO["boxPattern"],
    boxColor: input.boxColor as LockedGiftDTO["boxColor"],
    ribbonColor: input.ribbonColor as LockedGiftDTO["ribbonColor"],
    sticker: (input.sticker ?? "none") as LockedGiftDTO["sticker"],
  });

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc("create_gift_with_message", {
    p_tree_id: treeRow.id,
    p_style: styleKey,
    p_box_shape: input.boxShape,
    p_box_pattern: input.boxPattern,
    p_box_color: input.boxColor,
    p_ribbon_color: input.ribbonColor,
    p_sticker: input.sticker ?? "none",
    p_sender_name: input.senderName,
    p_message: input.message,
    p_max_gifts: MAX_GIFTS_PER_TREE,
  });

  if (error) {
    if (error.message.includes("TREE_NOT_FOUND")) {
      throw new TreeNotFoundError();
    }
    if (error.message.includes("TREE_FULL")) {
      throw new TreeFullError();
    }
    throw new Error(error.message || "Failed to save gift.");
  }

  const giftRow = (data as GiftRow[] | null)?.[0];
  if (!giftRow) {
    throw new Error("Gift could not be saved.");
  }

  return {
    gift: mapGiftRow(giftRow),
    isUnlocked: Boolean(treeRow.is_unlocked),
    unlockAt: treeRow.unlock_at,
  };
}

export async function getSingleGiftForTree(
  slug: string,
  giftId: string,
): Promise<
  | { status: "not_found" }
  | { status: "locked"; unlockAt: string; serverNow: string }
  | { status: "unlocked"; gift: UnlockedGiftDTO }
> {
  const mode = ensureBackendMode();
  if (mode === "local") {
    return localGetSingleGiftForTree(slug, giftId);
  }

  const publicClient = createPublicSupabaseClient();
  const { data: treeRows, error: treeError } = await publicClient.rpc(
    "get_tree_by_slug",
    { p_slug: slug },
  );
  if (treeError) {
    throw new Error(treeError.message || "Failed to load tree.");
  }
  const treeRow = (treeRows as TreeRow[] | null)?.[0];
  if (!treeRow) return { status: "not_found" };

  const { data: giftRows, error: giftError } = await publicClient.rpc(
    "get_tree_gifts",
    { p_slug: slug },
  );
  if (giftError) {
    throw new Error(giftError.message || "Failed to load gift.");
  }

  const target = ((giftRows as GiftRow[] | null) ?? []).find(
    (item) => item.id === giftId,
  );
  if (!target) return { status: "not_found" };

  const serverNow = treeRow.server_now ?? new Date().toISOString();
  const isUnlocked =
    Boolean(treeRow.is_unlocked) &&
    new Date(treeRow.unlock_at).getTime() <= new Date(serverNow).getTime();

  if (!isUnlocked) {
    return { status: "locked", unlockAt: treeRow.unlock_at, serverNow };
  }

  const { data: msgRow, error: msgError } = await publicClient
    .from("gift_messages")
    .select("gift_id, tree_id, sender_name, message")
    .eq("tree_id", treeRow.id)
    .eq("gift_id", target.id)
    .maybeSingle<GiftMessageRow>();

  if (msgError) {
    throw new Error(msgError.message || "Failed to read gift message.");
  }
  if (!msgRow) return { status: "not_found" };

  return {
    status: "unlocked",
    gift: {
      ...mapGiftRow(target),
      senderName: msgRow.sender_name,
      message: msgRow.message,
    },
  };
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const mode = ensureBackendMode();
  if (mode === "local") {
    return localCheckRateLimit(key, limit, windowSeconds);
  }

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc("check_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    throw new Error(error.message || "Rate limit check failed.");
  }

  const row = (
    data as
      | { allowed: boolean; remaining: number; retry_after_seconds: number }[]
      | null
  )?.[0];

  if (!row) {
    return { allowed: true, remaining: limit, retryAfterSeconds: 1 };
  }

  return {
    allowed: row.allowed,
    remaining: row.remaining,
    retryAfterSeconds: row.retry_after_seconds,
  };
}
