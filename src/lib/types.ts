import type {
  BoxColorValue,
  BoxPatternId,
  BoxShapeId,
  GiftStickerId,
  RibbonColorValue,
  TreeBackgroundId,
  TreeColorValue,
  TreeFloorId,
  TreeLightsId,
  TreeOccasionId,
  TreeOrnamentsId,
  TreeTopperId,
} from "./styles";

export interface TreePublicDTO {
  id: string;
  slug: string;
  title: string;
  unlockAt: string;
  createdAt: string;
  occasion: TreeOccasionId;
  glaze: TreeColorValue;
  topper: TreeTopperId;
  lights: TreeLightsId;
  ornaments: TreeOrnamentsId;
  floor: TreeFloorId;
  background: TreeBackgroundId;
}

/**
 * Wrapped-gift metadata visible to anyone with the tree's share link.
 * Intentionally omits senderName and message so locked payloads never
 * contain secret fields in memory, JSON, or RSC payloads.
 */
export interface LockedGiftDTO {
  id: string;
  style: string;
  boxShape: BoxShapeId;
  boxPattern: BoxPatternId;
  boxColor: BoxColorValue;
  ribbonColor: RibbonColorValue;
  sticker: GiftStickerId;
  slotIndex: number;
  createdAt: string;
}

export interface UnlockedGiftDTO extends LockedGiftDTO {
  senderName: string | null;
  message: string;
}

export type TreeDetailResponse =
  | {
      isUnlocked: false;
      serverNow: string;
      tree: TreePublicDTO;
      giftCount: number;
      gifts: LockedGiftDTO[];
    }
  | {
      isUnlocked: true;
      serverNow: string;
      tree: TreePublicDTO;
      giftCount: number;
      gifts: UnlockedGiftDTO[];
    };
