import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildStyleKey, MAX_GIFTS_PER_TREE } from "../styles";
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
import { TreeFullError, TreeNotFoundError } from "../supabase/config";

type StoredTree = TreePublicDTO;

interface StoredGift extends LockedGiftDTO {
  treeId: string;
}

interface StoredGiftMessage {
  giftId: string;
  treeId: string;
  senderName: string | null;
  message: string;
  createdAt: string;
}

interface RateBucket {
  count: number;
  windowExpiresAt: number;
}

interface OwnerRecord {
  ownerTokenHash: string;
  accessCodeHash?: string;
}

interface LocalDb {
  trees: StoredTree[];
  gifts: StoredGift[];
  giftMessages: StoredGiftMessage[];
  rateLimits: Record<string, RateBucket>;
  treeOwners: Record<string, OwnerRecord | string>;
}

const STORE_FILE = path.join(process.cwd(), ".local-store.json");

function emptyDb(): LocalDb {
  return {
    trees: [],
    gifts: [],
    giftMessages: [],
    rateLimits: {},
    treeOwners: {},
  };
}

function readDb(): LocalDb {
  try {
    if (!fs.existsSync(STORE_FILE)) return emptyDb();
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return {
      trees: Array.isArray(parsed.trees) ? parsed.trees : [],
      gifts: Array.isArray(parsed.gifts) ? parsed.gifts : [],
      giftMessages: Array.isArray(parsed.giftMessages)
        ? parsed.giftMessages
        : [],
      rateLimits:
        parsed.rateLimits && typeof parsed.rateLimits === "object"
          ? parsed.rateLimits
          : {},
      treeOwners:
        parsed.treeOwners && typeof parsed.treeOwners === "object"
          ? parsed.treeOwners
          : {},
    };
  } catch {
    return emptyDb();
  }
}

function writeDb(db: LocalDb): void {
  const tmp = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, STORE_FILE);
}

export function localCreateTree(
  slug: string,
  input: CreateTreeInput,
  ownerTokenHash: string,
  accessCodeHash: string,
): TreePublicDTO {
  const db = readDb();
  const now = new Date().toISOString();
  const tree: StoredTree = {
    id: crypto.randomUUID(),
    slug,
    title: input.title,
    unlockAt: input.unlockAt,
    createdAt: now,
    occasion: (input.occasion ?? "christmas") as TreePublicDTO["occasion"],
    glaze: input.glaze as TreePublicDTO["glaze"],
    topper: input.topper as TreePublicDTO["topper"],
    lights: input.lights as TreePublicDTO["lights"],
    ornaments: input.ornaments as TreePublicDTO["ornaments"],
    floor: input.floor as TreePublicDTO["floor"],
    background: (input.background ?? "twilight-stars") as TreePublicDTO["background"],
  };
  db.trees.push(tree);
  db.treeOwners[tree.id] = { ownerTokenHash, accessCodeHash };
  writeDb(db);
  return tree;
}

export function localGetTreeOwnerHash(
  slug: string,
): { treeId: string; ownerTokenHash: string } | null {
  const db = readDb();
  const tree = db.trees.find((item) => item.slug === slug);
  if (!tree) return null;
  const record = db.treeOwners[tree.id];
  if (!record) return null;
  const ownerTokenHash =
    typeof record === "string" ? record : record.ownerTokenHash;
  return { treeId: tree.id, ownerTokenHash };
}

export function localFindTreeByAccessCodeHash(
  accessCodeHash: string,
  newOwnerTokenHash: string,
): { slug: string; title: string } | null {
  const db = readDb();
  for (const [treeId, record] of Object.entries(db.treeOwners)) {
    if (typeof record === "string") continue;
    if (record.accessCodeHash === accessCodeHash) {
      const tree = db.trees.find((item) => item.id === treeId);
      if (!tree) return null;
      db.treeOwners[treeId] = {
        ...record,
        ownerTokenHash: newOwnerTokenHash,
      };
      writeDb(db);
      return { slug: tree.slug, title: tree.title };
    }
  }
  return null;
}

export function localUnlockTreeNow(treeId: string): TreePublicDTO | null {
  const db = readDb();
  const idx = db.trees.findIndex((item) => item.id === treeId);
  if (idx < 0) return null;
  const updated: StoredTree = {
    ...db.trees[idx],
    unlockAt: new Date(Date.now() - 1000).toISOString(),
  };
  db.trees[idx] = updated;
  writeDb(db);
  return updated;
}

export function localUpdateTreeAppearance(
  treeId: string,
  input: UpdateTreeInput,
): TreePublicDTO | null {
  const db = readDb();
  const idx = db.trees.findIndex((item) => item.id === treeId);
  if (idx < 0) return null;
  const existing = db.trees[idx];
  const updated: StoredTree = {
    ...existing,
    ...(input.title ? { title: input.title } : {}),
    ...(input.occasion ? { occasion: input.occasion as TreePublicDTO["occasion"] } : {}),
    glaze: input.glaze as TreePublicDTO["glaze"],
    topper: input.topper as TreePublicDTO["topper"],
    lights: input.lights as TreePublicDTO["lights"],
    ornaments: input.ornaments as TreePublicDTO["ornaments"],
    floor: input.floor as TreePublicDTO["floor"],
    background: input.background as TreePublicDTO["background"],
  };
  db.trees[idx] = updated;
  writeDb(db);
  return updated;
}

export function localGetTreeDetailBySlug(
  slug: string,
): TreeDetailResponse | null {
  const db = readDb();
  const tree = db.trees.find((item) => item.slug === slug);
  if (!tree) return null;

  const nowMs = Date.now();
  const serverNow = new Date(nowMs).toISOString();
  const isUnlocked = new Date(tree.unlockAt).getTime() <= nowMs;

  const treeGifts = db.gifts
    .filter((gift) => gift.treeId === tree.id)
    .sort((a, b) => a.slotIndex - b.slotIndex);

  if (!isUnlocked) {
    const lockedGifts: LockedGiftDTO[] = treeGifts.map((gift) => ({
      id: gift.id,
      style: gift.style,
      boxShape: gift.boxShape,
      boxPattern: gift.boxPattern,
      boxColor: gift.boxColor,
      ribbonColor: gift.ribbonColor,
      sticker: gift.sticker ?? "none",
      slotIndex: gift.slotIndex,
      createdAt: gift.createdAt,
    }));
    return {
      isUnlocked: false,
      serverNow,
      tree: {
        ...tree,
        occasion: tree.occasion ?? "christmas",
        background: tree.background ?? "twilight-stars",
      },
      giftCount: lockedGifts.length,
      gifts: lockedGifts,
    };
  }

  const messageMap = new Map(
    db.giftMessages
      .filter((msg) => msg.treeId === tree.id)
      .map((msg) => [msg.giftId, msg]),
  );

  const unlockedGifts: UnlockedGiftDTO[] = treeGifts.map((gift) => {
    const msg = messageMap.get(gift.id);
    return {
      id: gift.id,
      style: gift.style,
      boxShape: gift.boxShape,
      boxPattern: gift.boxPattern,
      boxColor: gift.boxColor,
      ribbonColor: gift.ribbonColor,
      sticker: gift.sticker ?? "none",
      slotIndex: gift.slotIndex,
      createdAt: gift.createdAt,
      senderName: msg?.senderName ?? null,
      message: msg?.message ?? "",
    };
  });

  return {
    isUnlocked: true,
    serverNow,
    tree: {
      ...tree,
      occasion: tree.occasion ?? "christmas",
      background: tree.background ?? "twilight-stars",
    },
    giftCount: unlockedGifts.length,
    gifts: unlockedGifts,
  };
}

export function localCreateGiftForTree(
  slug: string,
  input: CreateGiftInput,
): { gift: LockedGiftDTO; isUnlocked: boolean; unlockAt: string } {
  const db = readDb();
  const tree = db.trees.find((item) => item.slug === slug);
  if (!tree) throw new TreeNotFoundError();

  const existing = db.gifts.filter((item) => item.treeId === tree.id);
  if (existing.length >= MAX_GIFTS_PER_TREE) {
    throw new TreeFullError();
  }

  const nextSlot =
    existing.length > 0
      ? Math.max(...existing.map((item) => item.slotIndex)) + 1
      : 0;

  const giftId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const styleKey = buildStyleKey({
    boxShape: input.boxShape as LockedGiftDTO["boxShape"],
    boxPattern: input.boxPattern as LockedGiftDTO["boxPattern"],
    boxColor: input.boxColor as LockedGiftDTO["boxColor"],
    ribbonColor: input.ribbonColor as LockedGiftDTO["ribbonColor"],
    sticker: (input.sticker ?? "none") as LockedGiftDTO["sticker"],
  });

  const gift: StoredGift = {
    id: giftId,
    treeId: tree.id,
    style: styleKey,
    boxShape: input.boxShape as LockedGiftDTO["boxShape"],
    boxPattern: input.boxPattern as LockedGiftDTO["boxPattern"],
    boxColor: input.boxColor as LockedGiftDTO["boxColor"],
    ribbonColor: input.ribbonColor as LockedGiftDTO["ribbonColor"],
    sticker: (input.sticker ?? "none") as LockedGiftDTO["sticker"],
    slotIndex: nextSlot,
    createdAt,
  };

  db.gifts.push(gift);
  db.giftMessages.push({
    giftId,
    treeId: tree.id,
    senderName: input.senderName ?? null,
    message: input.message,
    createdAt,
  });
  writeDb(db);

  return {
    gift: {
      id: gift.id,
      style: gift.style,
      boxShape: gift.boxShape,
      boxPattern: gift.boxPattern,
      boxColor: gift.boxColor,
      ribbonColor: gift.ribbonColor,
      sticker: gift.sticker,
      slotIndex: gift.slotIndex,
      createdAt: gift.createdAt,
    },
    isUnlocked: new Date(tree.unlockAt).getTime() <= Date.now(),
    unlockAt: tree.unlockAt,
  };
}

export function localGetSingleGiftForTree(
  slug: string,
  giftId: string,
):
  | { status: "not_found" }
  | { status: "locked"; unlockAt: string; serverNow: string }
  | { status: "unlocked"; gift: UnlockedGiftDTO } {
  const db = readDb();
  const tree = db.trees.find((item) => item.slug === slug);
  if (!tree) return { status: "not_found" };

  const gift = db.gifts.find(
    (item) => item.treeId === tree.id && item.id === giftId,
  );
  if (!gift) return { status: "not_found" };

  const nowMs = Date.now();
  const serverNow = new Date(nowMs).toISOString();
  if (new Date(tree.unlockAt).getTime() > nowMs) {
    return { status: "locked", unlockAt: tree.unlockAt, serverNow };
  }

  const msg = db.giftMessages.find(
    (item) => item.treeId === tree.id && item.giftId === gift.id,
  );
  if (!msg) return { status: "not_found" };

  return {
    status: "unlocked",
    gift: {
      id: gift.id,
      style: gift.style,
      boxShape: gift.boxShape,
      boxPattern: gift.boxPattern,
      boxColor: gift.boxColor,
      ribbonColor: gift.ribbonColor,
      sticker: gift.sticker ?? "none",
      slotIndex: gift.slotIndex,
      createdAt: gift.createdAt,
      senderName: msg.senderName,
      message: msg.message,
    },
  };
}

export function localCheckRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const db = readDb();
  const now = Date.now();
  const existing = db.rateLimits[key];

  // Opportunistic cleanup.
  for (const [bucketKey, bucket] of Object.entries(db.rateLimits)) {
    if (bucket.windowExpiresAt < now - 3600_000) {
      delete db.rateLimits[bucketKey];
    }
  }

  let nextBucket: RateBucket;
  if (!existing || existing.windowExpiresAt <= now) {
    nextBucket = { count: 1, windowExpiresAt: now + windowSeconds * 1000 };
  } else {
    nextBucket = {
      count: existing.count + 1,
      windowExpiresAt: existing.windowExpiresAt,
    };
  }
  db.rateLimits[key] = nextBucket;
  writeDb(db);

  return {
    allowed: nextBucket.count <= limit,
    remaining: Math.max(0, limit - nextBucket.count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((nextBucket.windowExpiresAt - now) / 1000),
    ),
  };
}
