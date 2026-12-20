import * as THREE from "three";
import type { BoxPatternId, GiftStickerId, TreeFloorId } from "@/lib/styles";

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, radius * 0.11);
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.moveTo(0, -radius * 0.58);
    ctx.lineTo(-radius * 0.28, -radius * 0.8);
    ctx.moveTo(0, -radius * 0.58);
    ctx.lineTo(radius * 0.28, -radius * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTinyStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : outerR * 0.44;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function getBoxPatternTexture(
  pattern: BoxPatternId,
  baseHex: string,
): THREE.CanvasTexture | null {
  if (pattern === "matte" || pattern === "glossy" || pattern === "metallic") {
    return null;
  }

  const key = `box:${pattern}:${baseHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const light = isLightHex(baseHex);
  const accent = light ? "rgba(38, 52, 82, 0.42)" : "rgba(250, 243, 228, 0.8)";
  const accentSoft = light
    ? "rgba(38, 52, 82, 0.14)"
    : "rgba(250, 243, 228, 0.22)";

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (pattern === "holographic") {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#8bc3de");
    grad.addColorStop(0.28, "#bfa8e3");
    grad.addColorStop(0.54, "#ebb1c6");
    grad.addColorStop(0.78, "#f3dba8");
    grad.addColorStop(1, "#8bd1c8");
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const sheen = ctx.createRadialGradient(
      size * 0.3,
      size * 0.3,
      10,
      size * 0.5,
      size * 0.5,
      size * 0.72,
    );
    sheen.addColorStop(0, "rgba(255,255,255,0.44)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 1;
  } else if (pattern === "polka") {
    const step = 64;
    ctx.fillStyle = light ? "rgba(223,190,118,0.88)" : "rgba(244,220,166,0.9)";
    for (let y = 0; y < size + step; y += step) {
      const offsetX = ((y / step) % 2) * (step / 2);
      for (let x = -step; x < size + step; x += step) {
        ctx.beginPath();
        ctx.arc(x + offsetX, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === "stripes") {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = light
      ? "rgba(184, 68, 82, 0.72)"
      : "rgba(248, 243, 234, 0.72)";
    for (let x = -size; x < size; x += 68) {
      ctx.fillRect(x, -size, 22, size * 2);
    }
    ctx.restore();
  } else if (pattern === "tartan") {
    ctx.fillStyle = accentSoft;
    for (let x = 0; x < size; x += 96) {
      ctx.fillRect(x, 0, 32, size);
      ctx.fillRect(0, x, size, 32);
    }
    ctx.fillStyle = light
      ? "rgba(184, 68, 82, 0.45)"
      : "rgba(223, 190, 118, 0.62)";
    for (let x = 48; x < size; x += 96) {
      ctx.fillRect(x, 0, 6, size);
      ctx.fillRect(0, x, size, 6);
    }
  } else if (pattern === "snowflakes") {
    const spots = [
      [76, 84, 28],
      [256, 70, 22],
      [430, 102, 26],
      [158, 210, 32],
      [350, 234, 26],
      [84, 344, 24],
      [264, 372, 34],
      [438, 360, 24],
      [164, 462, 22],
      [360, 468, 20],
    ];
    for (const [x, y, r] of spots) {
      drawSnowflake(ctx, x, y, r, accent);
    }
    ctx.fillStyle = accentSoft;
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc((i * 97 + 41) % size, (i * 151 + 29) % size, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === "chevron") {
    ctx.strokeStyle = light
      ? "rgba(223, 190, 118, 0.78)"
      : "rgba(250, 240, 218, 0.62)";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const rowH = 64;
    const waveW = 64;
    for (let y = -rowH; y < size + rowH; y += rowH) {
      ctx.beginPath();
      for (let x = -waveW; x <= size + waveW; x += waveW) {
        ctx.lineTo(x, y);
        ctx.lineTo(x + waveW / 2, y + 26);
      }
      ctx.stroke();
    }
  } else if (pattern === "stars") {
    const starColor = light ? "rgba(218, 178, 96, 0.92)" : "rgba(248, 226, 168, 0.9)";
    const spots = [
      [70, 74, 22],
      [210, 110, 16],
      [370, 68, 24],
      [460, 180, 14],
      [130, 240, 26],
      [298, 262, 18],
      [420, 320, 22],
      [76, 396, 18],
      [246, 424, 24],
      [388, 456, 16],
    ];
    for (const [x, y, r] of spots) {
      drawTinyStar(ctx, x, y, r, starColor);
    }
    ctx.fillStyle = accentSoft;
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.arc((i * 113 + 17) % size, (i * 179 + 53) % size, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === "gingham") {
    ctx.fillStyle = accentSoft;
    const cell = 64;
    for (let x = 0; x < size; x += cell * 2) {
      ctx.fillRect(x, 0, cell, size);
      ctx.fillRect(0, x, size, cell);
    }
    ctx.fillStyle = accentSoft;
    for (let y = 0; y < size; y += cell * 2) {
      for (let x = 0; x < size; x += cell * 2) {
        ctx.fillRect(x, y, cell, cell);
      }
    }
  } else if (pattern === "marble") {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    // Soft smoky watercolor clouds + delicate gold kintsugi veins
    for (let i = 0; i < 8; i++) {
      const gx = (i * 97 + 60) % size;
      const gy = (i * 141 + 40) % size;
      const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, 170);
      g.addColorStop(0, "rgba(255,255,255,0.16)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    ctx.strokeStyle = light
      ? "rgba(218, 178, 96, 0.72)"
      : "rgba(244, 214, 146, 0.62)";
    ctx.lineWidth = 4;
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      const yStart = v * 110 + 30;
      ctx.moveTo(0, yStart);
      ctx.bezierCurveTo(
        size * 0.25,
        yStart + (v % 2 === 0 ? 55 : -55),
        size * 0.65,
        yStart + (v % 2 === 0 ? -45 : 65),
        size,
        yStart + 18,
      );
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

/**
 * Generates a crisp glossy circular die-cut sticker decal texture to mount
 * on the front of a wrapped 3D gift box.
 */
export function getStickerTexture(
  sticker: GiftStickerId,
): THREE.CanvasTexture | null {
  if (sticker === "none") return null;

  const key = `sticker:${sticker}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft cream die-cut sticker backing circle with subtle gold rim
  ctx.fillStyle = "#faf5ec";
  ctx.beginPath();
  ctx.arc(c, c, 108, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#dfbe76";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(c, c, 94, 0, Math.PI * 2);
  ctx.stroke();

  if (sticker === "for-you") {
    ctx.fillStyle = "#b84452";
    ctx.beginPath();
    ctx.arc(c, c, 86, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff8e8";
    ctx.font = "bold 40px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FOR", c, c - 20);
    ctx.fillText("YOU", c, c + 24);
  } else {
    const emojiMap: Record<Exclude<GiftStickerId, "none" | "for-you">, string> = {
      star: "⭐",
      heart: "❤️",
      snowflake: "❄️",
      tree: "🎄",
      sparkle: "✨",
      moon: "🌙",
      holly: "🌿",
      cookie: "🍪",
      firework: "🎆",
      champagne: "🥂",
    };
    ctx.font =
      "116px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(emojiMap[sticker], c, c + 8);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function getFloorTexture(floor: TreeFloorId): THREE.CanvasTexture {
  const key = `floor:soft:${floor}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [canvas, ctx] = makeCanvas(size);

  if (floor === "snow") {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      20,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, "#f2f6fb");
    grad.addColorStop(0.7, "#e2eaf5");
    grad.addColorStop(1, "#cedbea");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 120; i++) {
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255,255,255,0.6)" : "rgba(182,199,224,0.22)";
      ctx.beginPath();
      ctx.arc((i * 73) % size, (i * 139) % size, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (floor === "skirt") {
    // Soft quilted midnight-indigo blanket with gentle cream-gold stitches
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      18,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, "#2d4066");
    grad.addColorStop(0.75, "#202f4d");
    grad.addColorStop(1, "#18243d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle quilted diamond stitching
    ctx.strokeStyle = "rgba(223, 190, 118, 0.16)";
    ctx.lineWidth = 2;
    const step = 64;
    for (let i = -size; i < size * 2; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, size);
      ctx.lineTo(i + size, 0);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(240, 219, 166, 0.72)";
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (floor === "plaster") {
    ctx.fillStyle = "#ede6da";
    ctx.fillRect(0, 0, size, size);
    const chipColors = ["#c8b99e", "#8f9bb4", "#c26c78", "#dfbe76", "#6c86a3"];
    for (let i = 0; i < 240; i++) {
      ctx.save();
      ctx.translate((i * 127 + 23) % size, (i * 211 + 59) % size);
      ctx.fillStyle = chipColors[i % chipColors.length];
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.arc(0, 0, 4 + (i % 5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      10,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, "#8a664a");
    grad.addColorStop(0.65, "#9c7656");
    grad.addColorStop(0.92, "#7d593f");
    grad.addColorStop(1, "#543825");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let r = 24; r < size * 0.48; r += 20) {
      ctx.strokeStyle =
        r % 40 === 0
          ? "rgba(68, 42, 24, 0.25)"
          : "rgba(232, 198, 162, 0.14)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const wobble = Math.sin(a * 4 + r * 0.06) * 3;
        const px = size / 2 + Math.cos(a) * (r + wobble);
        const py = size / 2 + Math.sin(a) * (r + wobble);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function getSparkleTexture(): THREE.CanvasTexture {
  const key = "fx:sparkle-soft";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 128;
  const [canvas, ctx] = makeCanvas(size);
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 1, half, half, half * 0.88);
  grad.addColorStop(0, "rgba(255, 250, 232, 0.96)");
  grad.addColorStop(0.24, "rgba(244, 218, 152, 0.46)");
  grad.addColorStop(0.55, "rgba(232, 198, 128, 0.14)");
  grad.addColorStop(0.8, "rgba(220, 182, 108, 0.025)");
  grad.addColorStop(1, "rgba(220, 182, 108, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}
