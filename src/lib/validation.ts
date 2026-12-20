import { z } from "zod";
import {
  BOX_COLORS,
  BOX_PATTERNS,
  BOX_SHAPES,
  GIFT_STICKERS,
  HEX_COLOR_RE,
  MAX_MESSAGE_LENGTH,
  MAX_SENDER_NAME_LENGTH,
  MAX_TREE_TITLE_LENGTH,
  RIBBON_COLORS,
  TREE_BACKGROUNDS,
  TREE_FLOORS,
  TREE_GLAZES,
  TREE_LIGHTS,
  TREE_OCCASIONS,
  TREE_ORNAMENTS,
  TREE_TOPPERS,
} from "./styles";

const occasionIds = TREE_OCCASIONS.map((item) => item.id) as [
  string,
  ...string[],
];

const glazeSet = new Set<string>(TREE_GLAZES.map((item) => item.id));
const topperIds = TREE_TOPPERS.map((item) => item.id) as [string, ...string[]];
const lightsIds = TREE_LIGHTS.map((item) => item.id) as [string, ...string[]];
const ornamentIds = TREE_ORNAMENTS.map((item) => item.id) as [
  string,
  ...string[],
];
const floorIds = TREE_FLOORS.map((item) => item.id) as [string, ...string[]];
const backgroundIds = TREE_BACKGROUNDS.map((item) => item.id) as [
  string,
  ...string[],
];

const shapeIds = BOX_SHAPES.map((item) => item.id) as [string, ...string[]];
const patternIds = BOX_PATTERNS.map((item) => item.id) as [string, ...string[]];
const boxColorSet = new Set<string>(BOX_COLORS.map((item) => item.id));
const ribbonColorSet = new Set<string>(RIBBON_COLORS.map((item) => item.id));
const stickerIds = GIFT_STICKERS.map((item) => item.id) as [
  string,
  ...string[],
];

const colorOrHex = (allowed: Set<string>, label: string) =>
  z
    .string()
    .trim()
    .refine(
      (val) => allowed.has(val) || HEX_COLOR_RE.test(val),
      `Invalid ${label} color.`,
    )
    .transform((val) => (val.startsWith("#") ? val.toLowerCase() : val));

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]{6,24}$/, "Invalid tree link code");

export const uuidSchema = z.string().uuid("Invalid gift identifier");

const unlockAtSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please choose a valid unlock date and time.",
  })
  .transform((val) => new Date(val).toISOString())
  .refine(
    (iso) => {
      const year = new Date(iso).getUTCFullYear();
      return year >= 2020 && year <= 2100;
    },
    { message: "Unlock date must be between 2020 and 2100." },
  );

export const createTreeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your tree a title.")
    .max(
      MAX_TREE_TITLE_LENGTH,
      `Title must be ${MAX_TREE_TITLE_LENGTH} characters or fewer.`,
    ),
  unlockAt: unlockAtSchema,
  occasion: z.enum(occasionIds).default("christmas"),
  glaze: colorOrHex(glazeSet, "tree").default("sage-pine"),
  topper: z.enum(topperIds).default("star"),
  lights: z.enum(lightsIds).default("twinkle"),
  ornaments: z.enum(ornamentIds).default("vintage"),
  floor: z.enum(floorIds).default("snow"),
  background: z.enum(backgroundIds).default("twilight-stars"),
  website: z.string().optional(),
});

export const createGiftSchema = z.object({
  senderName: z
    .string()
    .trim()
    .max(
      MAX_SENDER_NAME_LENGTH,
      `Name must be ${MAX_SENDER_NAME_LENGTH} characters or fewer.`,
    )
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  message: z
    .string()
    .trim()
    .min(1, "Write a short message to go inside the box.")
    .max(
      MAX_MESSAGE_LENGTH,
      `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
    ),
  boxShape: z.enum(shapeIds).default("cube"),
  boxPattern: z.enum(patternIds).default("polka"),
  boxColor: colorOrHex(boxColorSet, "box").default("cranberry"),
  ribbonColor: colorOrHex(ribbonColorSet, "ribbon").default("champagne"),
  sticker: z.enum(stickerIds).default("none"),
  // Honeypot field: hidden from humans; bots often populate it.
  website: z.string().optional(),
});

export const updateTreeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your tree a title.")
    .max(
      MAX_TREE_TITLE_LENGTH,
      `Title must be ${MAX_TREE_TITLE_LENGTH} characters or fewer.`,
    )
    .optional(),
  glaze: colorOrHex(glazeSet, "tree"),
  topper: z.enum(topperIds),
  lights: z.enum(lightsIds),
  ornaments: z.enum(ornamentIds),
  floor: z.enum(floorIds),
  background: z.enum(backgroundIds),
  occasion: z.enum(occasionIds).optional(),
});

export const accessCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(4, "Enter your owner code.")
    .max(64, "Code is too long."),
});

export type CreateTreeInput = z.infer<typeof createTreeSchema>;
export type UpdateTreeInput = z.infer<typeof updateTreeSchema>;
export type CreateGiftInput = z.infer<typeof createGiftSchema>;
