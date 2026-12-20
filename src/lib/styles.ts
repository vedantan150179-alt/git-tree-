export const TREE_GLAZES = [
  { id: "blue-spruce", label: "Blue spruce", hex: "#2E6275", roughness: 0.72 },
  { id: "alpine-teal", label: "Alpine teal", hex: "#358080", roughness: 0.72 },
  { id: "sage-pine", label: "Sage pine", hex: "#5C8474", roughness: 0.76 },
  { id: "royal-cobalt", label: "Royal cobalt", hex: "#3A5B96", roughness: 0.7 },
  { id: "winter-berry", label: "Winter berry", hex: "#943E55", roughness: 0.74 },
  { id: "sugar-plum", label: "Sugar plum", hex: "#714A7D", roughness: 0.74 },
  { id: "frosted-mint", label: "Frosted mint", hex: "#8AB8AE", roughness: 0.78 },
  { id: "pearl-cream", label: "Pearl cream", hex: "#ECE5D8", roughness: 0.8 },
  { id: "champagne-gold", label: "Champagne", hex: "#D4B987", roughness: 0.52 },
  { id: "blush-quartz", label: "Blush quartz", hex: "#DBA3B5", roughness: 0.76 },
  { id: "periwinkle", label: "Periwinkle", hex: "#919CD1", roughness: 0.76 },
  { id: "glacier-ice", label: "Glacier ice", hex: "#A4C9E0", roughness: 0.72 },
  { id: "warm-cocoa", label: "Warm cocoa", hex: "#7A5B4C", roughness: 0.78 },
  { id: "midnight-ink", label: "Midnight ink", hex: "#313B57", roughness: 0.74 },
] as const;

export const TREE_TOPPERS = [
  { id: "star", label: "Starburst" },
  { id: "diamond", label: "Crystal" },
  { id: "heart", label: "Heart" },
  { id: "moon", label: "Crescent" },
  { id: "flower", label: "Snowflower" },
] as const;

export const TREE_LIGHTS = [
  { id: "warm", label: "Candlelight" },
  { id: "colorful", label: "Aurora" },
  { id: "twinkle", label: "Soft twinkle" },
  { id: "cascade", label: "Cascade" },
  { id: "frost", label: "Moon frost" },
  { id: "none", label: "No lights" },
] as const;

export const TREE_ORNAMENTS = [
  { id: "vintage", label: "Pearl & gold" },
  { id: "glass", label: "Soft glass" },
  { id: "ceramic", label: "Celestial" },
  { id: "candy", label: "Peppermint" },
  { id: "none", label: "Minimal" },
] as const;

export const TREE_FLOORS = [
  { id: "snow", label: "Snow cushion" },
  { id: "skirt", label: "Quilt blanket" },
  { id: "plaster", label: "Soft stone" },
  { id: "wood", label: "Birch slice" },
] as const;

export const TREE_BACKGROUNDS = [
  {
    id: "twilight-stars",
    label: "Starry night",
    swatch: "linear-gradient(160deg, #0d1426 0%, #1d2d4e 60%, #2a3d63 100%)",
    isLight: false,
  },
  {
    id: "aurora-sky",
    label: "Aurora borealis",
    swatch: "linear-gradient(155deg, #0b1929 0%, #16404d 50%, #2c3563 100%)",
    isLight: false,
  },
  {
    id: "moonlight-blue",
    label: "Moonlit blue",
    swatch: "linear-gradient(165deg, #10203a 0%, #203d63 58%, #34567d 100%)",
    isLight: false,
  },
  {
    id: "rose-dusk",
    label: "Rose dusk",
    swatch: "linear-gradient(165deg, #1f1730 0%, #442947 56%, #754658 100%)",
    isLight: false,
  },
  {
    id: "cozy-hearth",
    label: "Fireside",
    swatch: "linear-gradient(165deg, #1c1216 0%, #3d1f26 58%, #5e312c 100%)",
    isLight: false,
  },
  {
    id: "frost-morning",
    label: "Frost dawn",
    swatch: "linear-gradient(165deg, #3c4d70 0%, #617799 58%, #8ea2bd 100%)",
    isLight: true,
  },
] as const;

export const BOX_SHAPES = [
  { id: "cube", label: "Cube" },
  { id: "tall", label: "Tall" },
  { id: "flat", label: "Flat" },
  { id: "hatbox", label: "Round" },
  { id: "heart", label: "Heart" },
  { id: "pillow", label: "Pillow" },
  { id: "hex", label: "Hex" },
] as const;

export const BOX_PATTERNS = [
  { id: "matte", label: "Velvet", subtitle: "soft matte" },
  { id: "glossy", label: "Satin", subtitle: "gentle sheen" },
  { id: "metallic", label: "Foil", subtitle: "brushed shine" },
  { id: "holographic", label: "Aurora", subtitle: "prism shimmer" },
  { id: "polka", label: "Confetti", subtitle: "gold dots" },
  { id: "stripes", label: "Peppermint", subtitle: "soft stripe" },
  { id: "tartan", label: "Heritage", subtitle: "winter check" },
  { id: "snowflakes", label: "Flurries", subtitle: "frost motif" },
  { id: "chevron", label: "Chevron", subtitle: "cozy wave" },
  { id: "stars", label: "Starry", subtitle: "tiny stars" },
  { id: "gingham", label: "Gingham", subtitle: "cottage check" },
  { id: "marble", label: "Marble", subtitle: "gold swirl" },
] as const;

export const BOX_COLORS = [
  { id: "cranberry", label: "Cranberry", hex: "#B84452" },
  { id: "mulberry", label: "Mulberry", hex: "#7D3754" },
  { id: "rose-gold", label: "Rose gold", hex: "#D89A8E" },
  { id: "clementine", label: "Clementine", hex: "#D47950" },
  { id: "apricot", label: "Apricot", hex: "#E5A67E" },
  { id: "marigold", label: "Marigold", hex: "#DBA248" },
  { id: "blush", label: "Blush", hex: "#DDA6B5" },
  { id: "honey-pear", label: "Honey pear", hex: "#A8BB74" },
  { id: "sage-mist", label: "Sage mist", hex: "#8EB2A2" },
  { id: "blue-spruce", label: "Blue spruce", hex: "#2E6275" },
  { id: "fjord-teal", label: "Fjord teal", hex: "#35808B" },
  { id: "cobalt", label: "Cobalt", hex: "#385E9E" },
  { id: "glacier", label: "Glacier", hex: "#8EC0DA" },
  { id: "periwinkle", label: "Periwinkle", hex: "#8796CC" },
  { id: "lilac", label: "Lilac", hex: "#AD91C8" },
  { id: "moon-silver", label: "Moon silver", hex: "#BFC8D6" },
  { id: "oat-cream", label: "Oat cream", hex: "#F1E9DC" },
  { id: "slate-night", label: "Slate night", hex: "#29334B" },
] as const;

export const RIBBON_COLORS = [
  { id: "champagne", label: "Champagne", hex: "#DFBE76" },
  { id: "sun-gold", label: "Sun gold", hex: "#EFC85A" },
  { id: "rose-gold", label: "Rose gold", hex: "#DBA095" },
  { id: "pearl", label: "Pearl", hex: "#F6F1E8" },
  { id: "copper", label: "Copper", hex: "#C97A57" },
  { id: "frost-silver", label: "Frost", hex: "#C6D1DE" },
  { id: "berry", label: "Berry", hex: "#B84452" },
  { id: "emerald", label: "Emerald", hex: "#338A6E" },
  { id: "cobalt", label: "Cobalt", hex: "#385E9E" },
  { id: "lilac-silk", label: "Lilac", hex: "#B89DD6" },
  { id: "obsidian", label: "Night", hex: "#1F2638" },
] as const;

export const TREE_OCCASIONS = [
  { id: "christmas", label: "Christmas", emoji: "🎄" },
  { id: "new-year", label: "New Year", emoji: "🎆" },
  { id: "custom", label: "Any occasion", emoji: "✨" },
] as const;

export type TreeOccasionId = (typeof TREE_OCCASIONS)[number]["id"];

export const GIFT_STICKERS = [
  { id: "none", label: "None", emoji: "○" },
  { id: "star", label: "Star", emoji: "⭐" },
  { id: "heart", label: "Heart", emoji: "❤️" },
  { id: "snowflake", label: "Snowflake", emoji: "❄️" },
  { id: "tree", label: "Pine", emoji: "🎄" },
  { id: "sparkle", label: "Sparkles", emoji: "✨" },
  { id: "moon", label: "Moon", emoji: "🌙" },
  { id: "holly", label: "Holly", emoji: "🌿" },
  { id: "cookie", label: "Cookie", emoji: "🍪" },
  { id: "firework", label: "Firework", emoji: "🎆" },
  { id: "champagne", label: "Toast", emoji: "🥂" },
  { id: "for-you", label: "For you", emoji: "💌" },
] as const;

export type TreeGlazeId = (typeof TREE_GLAZES)[number]["id"];
/** Accepts either a curated glaze id or a custom #RRGGBB hex color */
export type TreeColorValue = TreeGlazeId | (string & {});

export type TreeTopperId = (typeof TREE_TOPPERS)[number]["id"];
export type TreeLightsId = (typeof TREE_LIGHTS)[number]["id"];
export type TreeOrnamentsId = (typeof TREE_ORNAMENTS)[number]["id"];
export type TreeFloorId = (typeof TREE_FLOORS)[number]["id"];
export type TreeBackgroundId = (typeof TREE_BACKGROUNDS)[number]["id"];

export type BoxShapeId = (typeof BOX_SHAPES)[number]["id"];
export type BoxPatternId = (typeof BOX_PATTERNS)[number]["id"];
export type BoxColorId = (typeof BOX_COLORS)[number]["id"];
export type BoxColorValue = BoxColorId | (string & {});
export type RibbonColorId = (typeof RIBBON_COLORS)[number]["id"];
export type RibbonColorValue = RibbonColorId | (string & {});
export type GiftStickerId = (typeof GIFT_STICKERS)[number]["id"];

export interface TreeAppearance {
  glaze: TreeColorValue;
  topper: TreeTopperId;
  lights: TreeLightsId;
  ornaments: TreeOrnamentsId;
  floor: TreeFloorId;
  background: TreeBackgroundId;
}

export interface GiftStyle {
  boxShape: BoxShapeId;
  boxPattern: BoxPatternId;
  boxColor: BoxColorValue;
  ribbonColor: RibbonColorValue;
  sticker: GiftStickerId;
}

export const DEFAULT_TREE_APPEARANCE: TreeAppearance = {
  glaze: "sage-pine",
  topper: "star",
  lights: "twinkle",
  ornaments: "vintage",
  floor: "snow",
  background: "twilight-stars",
};

export const DEFAULT_GIFT_STYLE: GiftStyle = {
  boxShape: "cube",
  boxPattern: "polka",
  boxColor: "cranberry",
  ribbonColor: "champagne",
  sticker: "star",
};

export const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isHexColor(val: string): boolean {
  return HEX_COLOR_RE.test(val);
}

export function findTreeGlaze(id: string): {
  id: string;
  label: string;
  hex: string;
  roughness: number;
} {
  const preset = TREE_GLAZES.find((item) => item.id === id);
  if (preset) return preset;
  if (isHexColor(id)) {
    return { id, label: id.toUpperCase(), hex: id, roughness: 0.74 };
  }
  return TREE_GLAZES[0];
}

export function findBoxColor(id: string): {
  id: string;
  label: string;
  hex: string;
} {
  const preset = BOX_COLORS.find((item) => item.id === id);
  if (preset) return preset;
  if (isHexColor(id)) {
    return { id, label: id.toUpperCase(), hex: id };
  }
  return BOX_COLORS[0];
}

export function findRibbonColor(id: string): {
  id: string;
  label: string;
  hex: string;
} {
  const preset = RIBBON_COLORS.find((item) => item.id === id);
  if (preset) return preset;
  if (isHexColor(id)) {
    return { id, label: id.toUpperCase(), hex: id };
  }
  return RIBBON_COLORS[0];
}

export function findBoxPattern(id: string) {
  return BOX_PATTERNS.find((item) => item.id === id) ?? BOX_PATTERNS[1];
}

export function findBoxShape(id: string) {
  return BOX_SHAPES.find((item) => item.id === id) ?? BOX_SHAPES[0];
}

export function findGiftSticker(id: string) {
  return GIFT_STICKERS.find((item) => item.id === id) ?? GIFT_STICKERS[0];
}

export function findTreeBackground(id: string) {
  return (
    TREE_BACKGROUNDS.find((item) => item.id === id) ?? TREE_BACKGROUNDS[0]
  );
}

export function buildStyleKey(style: GiftStyle): string {
  const safeColor = style.boxColor.replace(/^#/, "hex-").toLowerCase();
  return `${style.boxShape}-${style.boxPattern}-${safeColor}`.slice(0, 64);
}

export function describeGiftStyle(style: GiftStyle): string {
  const color = findBoxColor(style.boxColor).label;
  const pattern = findBoxPattern(style.boxPattern).label.toLowerCase();
  const shape = findBoxShape(style.boxShape).label.toLowerCase();
  const ribbon = findRibbonColor(style.ribbonColor).label.toLowerCase();
  const sticker = findGiftSticker(style.sticker);
  const base = `${color} ${pattern} ${shape}, ${ribbon} ribbon`;
  return sticker.id !== "none" ? `${base} · ${sticker.label.toLowerCase()} sticker` : base;
}

export function getSuggestedUnlockDateISO(
  occasion: TreeOccasionId = "christmas",
): string {
  const now = new Date();
  if (occasion === "new-year") {
    return `${now.getFullYear() + 1}-01-01`;
  }
  const year =
    now.getMonth() === 11 && now.getDate() >= 25
      ? now.getFullYear() + 1
      : now.getFullYear();
  return `${year}-12-25`;
}

export function getNextNewYearLabel(): string {
  return String(new Date().getFullYear() + 1);
}

export function findTreeOccasion(id?: string) {
  return (
    TREE_OCCASIONS.find((item) => item.id === id) ?? TREE_OCCASIONS[0]
  );
}

export const MAX_MESSAGE_LENGTH = 500;
export const MAX_SENDER_NAME_LENGTH = 60;
export const MAX_TREE_TITLE_LENGTH = 80;
export const MAX_GIFTS_PER_TREE = 120;
