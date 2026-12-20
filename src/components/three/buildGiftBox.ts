import * as THREE from "three";
import { findBoxColor, findRibbonColor, type GiftStyle } from "@/lib/styles";
import { getBoxPatternTexture, getStickerTexture } from "./textures";

export interface BuiltGiftBox {
  root: THREE.Group;
  lidGroup: THREE.Group;
  haloMesh: THREE.Mesh;
  height: number;
  lidRestY: number;
  baseScale: number;
}

function createHeartShape(scale = 0.28): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.82 * scale);
  s.bezierCurveTo(1.05 * scale, -0.1 * scale, 1.05 * scale, 0.85 * scale, 0.45 * scale, 0.9 * scale);
  s.bezierCurveTo(0.14 * scale, 0.92 * scale, 0, 0.62 * scale, 0, 0.46 * scale);
  s.bezierCurveTo(0, 0.62 * scale, -0.14 * scale, 0.92 * scale, -0.45 * scale, 0.9 * scale);
  s.bezierCurveTo(-1.05 * scale, 0.85 * scale, -1.05 * scale, -0.1 * scale, 0, -0.82 * scale);
  return s;
}

function getBoxDimensions(shape: GiftStyle["boxShape"]) {
  switch (shape) {
    case "tall":
      return { w: 0.42, d: 0.42, bodyH: 0.56, lidH: 0.13 };
    case "flat":
      return { w: 0.68, d: 0.48, bodyH: 0.24, lidH: 0.09 };
    case "hatbox":
      return { w: 0.52, d: 0.52, bodyH: 0.36, lidH: 0.1 };
    case "heart":
      return { w: 0.56, d: 0.52, bodyH: 0.3, lidH: 0.09 };
    case "pillow":
      return { w: 0.6, d: 0.36, bodyH: 0.32, lidH: 0.08 };
    case "hex":
      return { w: 0.54, d: 0.54, bodyH: 0.36, lidH: 0.1 };
    case "cube":
    default:
      return { w: 0.48, d: 0.48, bodyH: 0.38, lidH: 0.11 };
  }
}

function createBodyMaterial(style: GiftStyle): THREE.MeshPhysicalMaterial {
  const colorHex = findBoxColor(style.boxColor).hex;
  const map = getBoxPatternTexture(style.boxPattern, colorHex);

  if (style.boxPattern === "metallic") {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      metalness: 0.68,
      roughness: 0.28,
      clearcoat: 0.28,
    });
  }
  if (style.boxPattern === "holographic") {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map,
      metalness: 0.38,
      roughness: 0.2,
      iridescence: 0.85,
      iridescenceIOR: 1.35,
      clearcoat: 0.55,
    });
  }
  if (style.boxPattern === "matte") {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      metalness: 0.02,
      roughness: 0.82,
      sheen: 0.35,
      sheenRoughness: 0.72,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: map ? 0xffffff : new THREE.Color(colorHex),
    map,
    metalness: 0.06,
    roughness: 0.34,
    clearcoat: 0.42,
    clearcoatRoughness: 0.26,
  });
}

function createBowGroup(ribbonMat: THREE.Material, scaleFactor: number) {
  const bow = new THREE.Group();

  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.055 * scaleFactor, 16, 12),
    ribbonMat,
  );
  knot.scale.set(1.15, 0.85, 1.0);
  knot.position.y = 0.032 * scaleFactor;
  knot.castShadow = true;
  bow.add(knot);

  const loopConfigs = [
    { angle: 0.25, radius: 0.092, tube: 0.022, tilt: 0.48 },
    { angle: Math.PI + 0.25, radius: 0.092, tube: 0.022, tilt: 0.48 },
    { angle: -0.58, radius: 0.072, tube: 0.018, tilt: 0.56 },
    { angle: Math.PI - 0.58, radius: 0.072, tube: 0.018, tilt: 0.56 },
  ];

  for (const cfg of loopConfigs) {
    const geo = new THREE.TorusGeometry(
      cfg.radius * scaleFactor,
      cfg.tube * scaleFactor,
      12,
      24,
    );
    const loop = new THREE.Mesh(geo, ribbonMat);
    loop.scale.set(1.28, 0.66, 0.92);
    const pivot = new THREE.Group();
    pivot.rotation.y = cfg.angle;
    loop.position.set(0.088 * scaleFactor, 0.055 * scaleFactor, 0);
    loop.rotation.z = cfg.tilt;
    loop.castShadow = true;
    pivot.add(loop);
    bow.add(pivot);
  }

  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(
        0.042 * scaleFactor,
        0.01 * scaleFactor,
        0.135 * scaleFactor,
      ),
      ribbonMat,
    );
    tail.position.set(
      side * 0.048 * scaleFactor,
      0.016 * scaleFactor,
      0.095 * scaleFactor,
    );
    tail.rotation.y = side * 0.42;
    tail.rotation.x = 0.24;
    bow.add(tail);
  }

  const tag = new THREE.Mesh(
    new THREE.BoxGeometry(
      0.095 * scaleFactor,
      0.008 * scaleFactor,
      0.062 * scaleFactor,
    ),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e5, roughness: 0.85 }),
  );
  tag.position.set(0.145 * scaleFactor, 0.014 * scaleFactor, 0.09 * scaleFactor);
  tag.rotation.y = -0.35;
  bow.add(tag);

  return bow;
}

function attachFrontSticker(
  parent: THREE.Group,
  sticker: GiftStyle["sticker"],
  y: number,
  zOffset: number,
  radius = 0.1,
) {
  const tex = getStickerTexture(sticker);
  if (!tex) return;

  const badge = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 32),
    new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.35,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  badge.position.set(0, y, zOffset);
  parent.add(badge);
}

export function createGiftBox(
  style: GiftStyle,
  options?: { giftId?: string; unlocked?: boolean },
): BuiltGiftBox {
  const dims = getBoxDimensions(style.boxShape);
  const bodyMat = createBodyMaterial(style);
  const ribbonHex = findRibbonColor(style.ribbonColor).hex;
  const metallicRibbons = new Set([
    "champagne",
    "sun-gold",
    "rose-gold",
    "frost-silver",
    "copper",
  ]);
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(ribbonHex),
    metalness: metallicRibbons.has(style.ribbonColor) ? 0.62 : 0.14,
    roughness: metallicRibbons.has(style.ribbonColor) ? 0.28 : 0.44,
    clearcoat: 0.25,
  });

  const root = new THREE.Group();
  const lidGroup = new THREE.Group();
  const ribbonThick = 0.064;
  const ribbonExtra = 0.014;

  // Soft golden unlock halo under box
  const haloGeo = new THREE.RingGeometry(
    Math.max(dims.w, dims.d) * 0.46,
    Math.max(dims.w, dims.d) * 0.68,
    36,
  );
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xf1cc78,
    transparent: true,
    opacity: options?.unlocked ? 0.48 : 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.rotation.x = -Math.PI / 2;
  haloMesh.position.y = 0.008;
  root.add(haloMesh);

  let lidRestY = dims.bodyH - dims.lidH * 0.25 + dims.lidH / 2;

  if (style.boxShape === "hatbox" || style.boxShape === "hex") {
    const segs = style.boxShape === "hex" ? 6 : 36;
    const r = dims.w / 2;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, dims.bodyH, segs),
      bodyMat,
    );
    body.position.y = dims.bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const inside = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.02, segs),
      new THREE.MeshStandardMaterial({ color: 0xf6ebd8, roughness: 0.9 }),
    );
    inside.position.y = dims.bodyH - 0.015;
    root.add(inside);

    const bandScale = style.boxShape === "hex" ? 1.82 : 2.0;
    const bandA = new THREE.Mesh(
      new THREE.BoxGeometry(ribbonThick, dims.bodyH + 0.006, r * bandScale + ribbonExtra),
      ribbonMat,
    );
    bandA.position.y = dims.bodyH / 2;
    root.add(bandA);

    const bandB = new THREE.Mesh(
      new THREE.BoxGeometry(r * 2 + ribbonExtra, dims.bodyH + 0.006, ribbonThick),
      ribbonMat,
    );
    bandB.position.y = dims.bodyH / 2;
    root.add(bandB);

    const lidR = r + 0.024;
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(lidR, lidR, dims.lidH, segs),
      bodyMat,
    );
    lid.castShadow = true;
    lid.receiveShadow = true;
    lidGroup.add(lid);

    const lidBandA = new THREE.Mesh(
      new THREE.BoxGeometry(ribbonThick, dims.lidH + ribbonExtra, lidR * bandScale + ribbonExtra),
      ribbonMat,
    );
    lidGroup.add(lidBandA);

    const lidBandB = new THREE.Mesh(
      new THREE.BoxGeometry(lidR * 2 + ribbonExtra, dims.lidH + ribbonExtra, ribbonThick),
      ribbonMat,
    );
    lidGroup.add(lidBandB);

    const bow = createBowGroup(ribbonMat, 1.0);
    bow.position.y = dims.lidH / 2 + 0.004;
    lidGroup.add(bow);

    attachFrontSticker(
      root,
      style.sticker,
      dims.bodyH * 0.48,
      (style.boxShape === "hex" ? r * 0.88 : r) + 0.014,
      0.095,
    );
  } else if (style.boxShape === "heart") {
    const heartShape = createHeartShape(0.32);
    const bodyGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: dims.bodyH,
      curveSegments: 32,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    bodyGeo.rotateX(-Math.PI / 2);
    const pAttr = bodyGeo.getAttribute("position");
    const uvs = new Float32Array(pAttr.count * 2);
    for (let i = 0; i < pAttr.count; i++) {
      uvs[i * 2] = pAttr.getX(i) * 1.4 + 0.5;
      uvs[i * 2 + 1] = pAttr.getY(i) * 1.8 + pAttr.getZ(i) * 0.9;
    }
    bodyGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const lidShape = createHeartShape(0.345);
    const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
      depth: dims.lidH,
      curveSegments: 32,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.015,
      bevelSegments: 4,
    });
    lidGeo.rotateX(-Math.PI / 2);
    const lPos = lidGeo.getAttribute("position");
    const lUvs = new Float32Array(lPos.count * 2);
    for (let i = 0; i < lPos.count; i++) {
      lUvs[i * 2] = lPos.getX(i) * 1.4 + 0.5;
      lUvs[i * 2 + 1] = lPos.getZ(i) * 1.4 + 0.5;
    }
    lidGeo.setAttribute("uv", new THREE.BufferAttribute(lUvs, 2));
    const lid = new THREE.Mesh(lidGeo, bodyMat);
    lid.position.y = -dims.lidH / 2;
    lid.castShadow = true;
    lidGroup.add(lid);

    // Compact ribbon sash sized cleanly inside the heart lid contour
    const ribbonRing = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, dims.lidH + 0.036, 0.44),
      ribbonMat,
    );
    ribbonRing.position.set(0, 0.002, 0.01);
    lidGroup.add(ribbonRing);

    const bow = createBowGroup(ribbonMat, 0.92);
    bow.position.set(0, dims.lidH / 2 + 0.018, 0.02);
    lidGroup.add(bow);

    // Place the die-cut sticker gracefully on the front lobe of the heart lid
    // so it stays clearly readable from preview & tabletop angles.
    const tex = getStickerTexture(style.sticker);
    if (tex) {
      const topBadge = new THREE.Mesh(
        new THREE.CircleGeometry(0.095, 32),
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          roughness: 0.35,
          metalness: 0.06,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      );
      topBadge.rotation.x = -Math.PI / 2;
      topBadge.position.set(0.14, dims.lidH / 2 + 0.022, -0.05);
      lidGroup.add(topBadge);
    }
    lidRestY = dims.bodyH + 0.032;
  } else if (style.boxShape === "pillow") {
    // Soft rounded pillow-cushion favor box
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 32, 22),
      bodyMat,
    );
    body.scale.set(1.04, 0.52, 0.72);
    body.position.y = 0.165;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const wrapBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.245, 0.032, 10, 32),
      ribbonMat,
    );
    wrapBand.scale.set(0.95, 0.7, 1.0);
    wrapBand.rotation.y = Math.PI / 2;
    wrapBand.position.y = 0.165;
    root.add(wrapBand);

    const bow = createBowGroup(ribbonMat, 0.92);
    bow.position.y = 0.01;
    lidGroup.add(bow);

    attachFrontSticker(root, style.sticker, 0.165, 0.236, 0.085);
    lidRestY = 0.335;
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(dims.w, dims.bodyH, dims.d),
      bodyMat,
    );
    body.position.y = dims.bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const inside = new THREE.Mesh(
      new THREE.BoxGeometry(dims.w * 0.86, 0.02, dims.d * 0.86),
      new THREE.MeshStandardMaterial({ color: 0xf6ebd8, roughness: 0.9 }),
    );
    inside.position.y = dims.bodyH - 0.012;
    root.add(inside);

    const bandZ = new THREE.Mesh(
      new THREE.BoxGeometry(ribbonThick, dims.bodyH + 0.004, dims.d + ribbonExtra),
      ribbonMat,
    );
    bandZ.position.y = dims.bodyH / 2;
    root.add(bandZ);

    const bandX = new THREE.Mesh(
      new THREE.BoxGeometry(dims.w + ribbonExtra, dims.bodyH + 0.004, ribbonThick),
      ribbonMat,
    );
    bandX.position.y = dims.bodyH / 2;
    root.add(bandX);

    const lidW = dims.w + 0.044;
    const lidD = dims.d + 0.044;
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(lidW, dims.lidH, lidD),
      bodyMat,
    );
    lid.castShadow = true;
    lid.receiveShadow = true;
    lidGroup.add(lid);

    const lidBandZ = new THREE.Mesh(
      new THREE.BoxGeometry(ribbonThick, dims.lidH + ribbonExtra, lidD + ribbonExtra),
      ribbonMat,
    );
    lidGroup.add(lidBandZ);

    const lidBandX = new THREE.Mesh(
      new THREE.BoxGeometry(lidW + ribbonExtra, dims.lidH + ribbonExtra, ribbonThick),
      ribbonMat,
    );
    lidGroup.add(lidBandX);

    const bowScale = style.boxShape === "flat" ? 1.12 : 1.0;
    const bow = createBowGroup(ribbonMat, bowScale);
    bow.position.y = dims.lidH / 2 + 0.004;
    lidGroup.add(bow);

    attachFrontSticker(
      root,
      style.sticker,
      dims.bodyH * (style.boxShape === "flat" ? 0.5 : 0.48),
      dims.d / 2 + 0.013,
      style.boxShape === "flat" ? 0.072 : 0.098,
    );
  }

  lidGroup.position.y = lidRestY;
  root.add(lidGroup);

  if (options?.giftId) {
    root.traverse((obj) => {
      obj.userData.giftId = options.giftId;
    });
  }

  return {
    root,
    lidGroup,
    haloMesh,
    height: dims.bodyH + dims.lidH * 0.75,
    lidRestY,
    baseScale: 1,
  };
}

export function disposeObjectTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (
      child instanceof THREE.Mesh ||
      child instanceof THREE.Line ||
      child instanceof THREE.Points
    ) {
      child.geometry.dispose();
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      for (const mat of materials) {
        if (!mat) continue;
        mat.dispose();
      }
    }
  });
}
