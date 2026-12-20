import * as THREE from "three";
import { findTreeGlaze, type TreeAppearance } from "@/lib/styles";
import { getFloorTexture } from "./textures";

export interface BuiltTree {
  root: THREE.Group;
  lightMaterials: THREE.MeshStandardMaterial[];
  lanternMaterials: THREE.MeshStandardMaterial[];
  topperGroup: THREE.Group;
  pedestalTopY: number;
}

/**
 * Generates a soft, plush, cloud-scalloped evergreen bough tier — smooth
 * rounded sine-wave lobes instead of sharp spiky triangles or smooth glossy
 * ceramic cones. Gentle and cozy on the eyes!
 */
function createPlushCanopyTier(
  outerRadius: number,
  innerRadius: number,
  height: number,
  lobes: number,
  twistOffset: number,
): THREE.BufferGeometry {
  const radialSegs = 60;
  const heightSegs = 8;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = bottom rim, 1 = rounded top cap
    // Gentle pillow dome profile tapering softly upward
    const profileTaper = Math.cos(v * Math.PI * 0.49);
    const bulge = Math.sin(v * Math.PI) * 0.065;
    const yBase = v * height;

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const angle = u * Math.PI * 2 + twistOffset;
      // Smooth rounded scalloped cloud lobes (no sharp corners!)
      const wave = (Math.sin(angle * lobes) + 1) * 0.5;
      const softWave = wave * wave * (3 - 2 * wave); // smoothstep rounding
      const edgeAmp = Math.pow(1 - v, 0.72);
      const rWave = THREE.MathUtils.lerp(innerRadius, outerRadius, softWave);
      const r =
        iy === heightSegs
          ? 0.004
          : rWave * profileTaper + bulge * outerRadius;
      const droopY = (1 - v) * -softWave * 0.11 * edgeAmp;
      positions.push(
        Math.cos(angle) * r,
        yBase + droopY,
        Math.sin(angle) * r,
      );
    }
  }

  // Underside center closing vertex
  const bottomCenterIdx = positions.length / 3;
  positions.push(0, height * 0.08, 0);

  const rowStride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = (iy + 1) * rowStride + ix;
      const d = c + 1;
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  // Cap bottom rim softly
  for (let ix = 0; ix < radialSegs; ix++) {
    indices.push(bottomCenterIdx, ix, ix + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a soft rounded scalloped quilt base shape (no pointed star tips!).
 */
function createRoundedScallopShape(
  baseRadius: number,
  amp: number,
  petals: number,
): THREE.Shape {
  const shape = new THREE.Shape();
  const steps = 128;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = baseRadius + Math.sin(a * petals) * amp;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Soft rounded 3D toppers — gentle silhouettes with warm golden glow.
 */
function createTopperMesh(
  topper: TreeAppearance["topper"],
  goldMat: THREE.MeshPhysicalMaterial,
  glowMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();

  const mount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.068, 0.16, 20),
    goldMat,
  );
  mount.position.y = 0.08;
  group.add(mount);

  const topperLight = new THREE.PointLight(0xffe4b0, 0.85, 4.0, 2);
  topperLight.position.set(0, 0.36, 0.18);
  group.add(topperLight);

  if (topper === "diamond") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.022, 16, 40),
      goldMat,
    );
    ring.position.y = 0.38;
    group.add(ring);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 24, 20),
      glowMat,
    );
    orb.scale.set(0.84, 1.18, 0.84);
    orb.position.y = 0.38;
    group.add(orb);
  } else if (topper === "heart") {
    const s = new THREE.Shape();
    s.moveTo(0, -0.17);
    s.bezierCurveTo(0.25, -0.02, 0.27, 0.2, 0.11, 0.22);
    s.bezierCurveTo(0.035, 0.23, 0, 0.15, 0, 0.11);
    s.bezierCurveTo(0, 0.15, -0.035, 0.23, -0.11, 0.22);
    s.bezierCurveTo(-0.27, 0.2, -0.25, -0.02, 0, -0.17);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.028,
      bevelSegments: 5,
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, goldMat);
    mesh.position.y = 0.36;
    group.add(mesh);
  } else if (topper === "moon") {
    const outer = new THREE.Shape();
    outer.absarc(0, 0, 0.23, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0.085, 0.045, 0.17, 0, Math.PI * 2, true);
    outer.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.022,
      bevelThickness: 0.022,
      bevelSegments: 4,
    });
    geo.center();
    const moon = new THREE.Mesh(geo, goldMat);
    moon.position.y = 0.38;
    group.add(moon);

    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 18, 14),
      glowMat,
    );
    pearl.position.set(0.065, 0.4, 0.02);
    group.add(pearl);
  } else if (topper === "flower") {
    // Soft rounded 6-petal blossom topper
    const hub = new THREE.Group();
    hub.position.y = 0.38;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 18, 14),
        goldMat,
      );
      petal.scale.set(0.95, 1.38, 0.55);
      petal.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0);
      petal.rotation.z = a - Math.PI / 2;
      hub.add(petal);
    }
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 20, 16),
      glowMat,
    );
    hub.add(core);
    group.add(hub);
  } else {
    // Plush rounded 5-petal star
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.27 : 0.13;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, -Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, -Math.sin(a) * r);
    }
    starShape.closePath();
    const geo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.028,
      bevelSegments: 5,
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, glowMat);
    mesh.position.y = 0.38;
    mesh.castShadow = true;
    group.add(mesh);
  }

  return group;
}

/**
 * Cozy rounded glowing garden lantern tucked alongside the soft snow mound.
 */
function createRoundedLantern(
  metalMat: THREE.Material,
  glassMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.125, 0.05, 24),
    metalMat,
  );
  base.position.y = 0.025;
  base.castShadow = true;
  g.add(base);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.08, 0.17, 24),
    glassMat,
  );
  glass.position.y = 0.135;
  g.add(glass);

  // Soft domed lantern cap
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    metalMat,
  );
  dome.position.y = 0.215;
  g.add(dome);

  const loop = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.01, 10, 20),
    metalMat,
  );
  loop.position.y = 0.335;
  g.add(loop);

  return g;
}

/**
 * Soft rounded mini plush snow-tuft pine flanking the base.
 */
function createSoftMiniPine(
  colorHex: string,
  snowMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).offsetHSL(0, -0.05, -0.04),
    roughness: 0.84,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.042, 0.2, 16),
    new THREE.MeshStandardMaterial({ color: 0x614434, roughness: 0.88 }),
  );
  trunk.position.y = 0.1;
  g.add(trunk);

  const puffs = [
    { y: 0.24, r: 0.19, sY: 0.72 },
    { y: 0.4, r: 0.145, sY: 0.74 },
    { y: 0.53, r: 0.095, sY: 0.86 },
  ];
  for (const p of puffs) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(p.r, 18, 14), mat);
    b.scale.set(1, p.sY, 1);
    b.position.y = p.y;
    b.castShadow = true;
    g.add(b);
  }
  const snowCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 14, 10),
    snowMat,
  );
  snowCap.scale.set(1.1, 0.65, 1.1);
  snowCap.position.y = 0.58;
  g.add(snowCap);
  return g;
}

/**
 * Deterministic, balanced gift placements seated flush onto our soft cushion
 * base and resting gently among the plush rounded spruce tiers.
 */
export function computeGiftPlacement(slotIndex: number): {
  position: THREE.Vector3;
  rotationY: number;
  scale: number;
  onTree: boolean;
} {
  const boughSpots: { y: number; r: number; angle: number }[] = [
    { y: 1.0, r: 1.44, angle: 0.58 },
    { y: 1.0, r: 1.44, angle: 2.68 },
    { y: 1.0, r: 1.44, angle: 4.78 },
    { y: 1.6, r: 1.16, angle: 1.56 },
    { y: 1.6, r: 1.16, angle: 3.74 },
    { y: 1.6, r: 1.16, angle: 5.76 },
    { y: 2.16, r: 0.88, angle: 0.88 },
    { y: 2.16, r: 0.88, angle: 3.25 },
  ];

  if (slotIndex < 8) {
    const angle = (slotIndex / 8) * Math.PI * 2 + 0.42;
    const radius = slotIndex % 2 === 0 ? 1.46 : 1.72;
    return {
      position: new THREE.Vector3(
        Math.cos(angle) * radius,
        0.025,
        Math.sin(angle) * radius,
      ),
      rotationY: -angle + Math.PI / 2 + ((slotIndex % 3) - 1) * 0.28,
      scale: slotIndex % 2 === 0 ? 0.9 : 0.84,
      onTree: false,
    };
  }

  if (slotIndex < 16) {
    const spot = boughSpots[slotIndex - 8];
    return {
      position: new THREE.Vector3(
        Math.cos(spot.angle) * spot.r,
        spot.y,
        Math.sin(spot.angle) * spot.r,
      ),
      rotationY: -spot.angle + Math.PI / 2,
      scale: 0.54,
      onTree: true,
    };
  }

  const ringIdx = slotIndex - 16;
  const ringNumber = Math.floor(ringIdx / 12);
  const posInRing = ringIdx % 12;
  const radius = Math.min(2.38, 2.06 + ringNumber * 0.14);
  const angle = (posInRing / 12) * Math.PI * 2 + ringNumber * 0.29;
  return {
    position: new THREE.Vector3(
      Math.cos(angle) * radius,
      0.025 + ringNumber * 0.015,
      Math.sin(angle) * radius,
    ),
    rotationY: -angle + Math.PI / 2,
    scale: Math.max(0.5, 0.7 - ringNumber * 0.05),
    onTree: false,
  };
}

/**
 * Builds the soft, eye-pleasing, plush cloud-scalloped Nordic Tree & rounded
 * woodland cushion base. Supports custom hex colors & 6 lighting patterns.
 */
export function createGiftTreeModel(appearance: TreeAppearance): BuiltTree {
  const root = new THREE.Group();
  const glaze = findTreeGlaze(appearance.glaze);
  const lightMaterials: THREE.MeshStandardMaterial[] = [];
  const lanternMaterials: THREE.MeshStandardMaterial[] = [];

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5fa,
    roughness: 0.9,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3bf74,
    metalness: 0.72,
    roughness: 0.3,
    clearcoat: 0.25,
  });

  // ---------------------------------------------------------------------------
  // 1. Soft Rounded Woodland Cushion Base (zero sharp corners or spikes!)
  // ---------------------------------------------------------------------------
  const floorTex = getFloorTexture(appearance.floor);

  if (appearance.floor === "skirt") {
    // Rounded pillow base + soft scalloped petal-edge quilted blanket
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.42, 2.18, 0.28, 48),
      new THREE.MeshStandardMaterial({ color: 0x263452, roughness: 0.9 }),
    );
    base.position.y = -0.18;
    base.receiveShadow = true;
    root.add(base);

    const quiltShape = createRoundedScallopShape(2.46, 0.14, 12);
    const quiltGeo = new THREE.ExtrudeGeometry(quiltShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    quiltGeo.rotateX(-Math.PI / 2);
    const pAttr = quiltGeo.getAttribute("position");
    const uvs = new Float32Array(pAttr.count * 2);
    for (let i = 0; i < pAttr.count; i++) {
      uvs[i * 2] = pAttr.getX(i) / 5.2 + 0.5;
      uvs[i * 2 + 1] = pAttr.getZ(i) / 5.2 + 0.5;
    }
    quiltGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    const blanket = new THREE.Mesh(
      quiltGeo,
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.92 }),
    );
    blanket.position.y = -0.075;
    blanket.receiveShadow = true;
    root.add(blanket);
  } else if (appearance.floor === "plaster") {
    // Two soft pillow-beveled rounded pebble-terrazzo cushions
    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(2.62, 2.52, 0.22, 48),
      new THREE.MeshStandardMaterial({ color: 0x455370, roughness: 0.86 }),
    );
    lower.position.y = -0.19;
    lower.receiveShadow = true;
    root.add(lower);

    const upperShape = createRoundedScallopShape(2.42, 0.05, 8);
    const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 5,
    });
    upperGeo.rotateX(-Math.PI / 2);
    const pAttr = upperGeo.getAttribute("position");
    const uvs = new Float32Array(pAttr.count * 2);
    for (let i = 0; i < pAttr.count; i++) {
      uvs[i * 2] = pAttr.getX(i) / 5.0 + 0.5;
      uvs[i * 2 + 1] = pAttr.getZ(i) / 5.0 + 0.5;
    }
    upperGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    const upper = new THREE.Mesh(
      upperGeo,
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88 }),
    );
    upper.position.y = -0.12;
    upper.receiveShadow = true;
    root.add(upper);
  } else if (appearance.floor === "wood") {
    // Smooth rounded birch log slice with soft pillow moss/snow puffs
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x563928,
      roughness: 0.92,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
    });
    const slice = new THREE.Mesh(
      new THREE.CylinderGeometry(2.54, 2.58, 0.24, 48),
      [barkMat, topMat, barkMat],
    );
    slice.position.y = -0.1;
    slice.receiveShadow = true;
    slice.castShadow = true;
    root.add(slice);

    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(2.51, 0.045, 14, 56),
      barkMat,
    );
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.0;
    root.add(lip);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 12),
        snowMat,
      );
      puff.scale.set(1.45, 0.42, 0.95);
      puff.position.set(Math.cos(a) * 2.15, 0.02, Math.sin(a) * 2.15);
      root.add(puff);
    }
  } else {
    // Default "snow": Smooth plush floating cloud-snow cushion (zero sharp facets!)
    const cushionBottom = new THREE.Mesh(
      new THREE.SphereGeometry(2.48, 48, 22, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x3b4d70, roughness: 0.92 }),
    );
    cushionBottom.scale.set(1, 0.24, 1);
    cushionBottom.position.y = -0.08;
    cushionBottom.receiveShadow = true;
    root.add(cushionBottom);

    const snowShape = createRoundedScallopShape(2.52, 0.08, 10);
    const snowGeo = new THREE.ExtrudeGeometry(snowShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.07,
      bevelSegments: 6,
    });
    snowGeo.rotateX(-Math.PI / 2);
    const pAttr = snowGeo.getAttribute("position");
    const uvs = new Float32Array(pAttr.count * 2);
    for (let i = 0; i < pAttr.count; i++) {
      uvs[i * 2] = pAttr.getX(i) / 5.4 + 0.5;
      uvs[i * 2 + 1] = pAttr.getZ(i) / 5.4 + 0.5;
    }
    snowGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    const snowTop = new THREE.Mesh(
      snowGeo,
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    snowTop.position.y = -0.15;
    snowTop.receiveShadow = true;
    snowTop.castShadow = true;
    root.add(snowTop);
  }

  // Twin soft glowing lanterns & plush mini pines
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe8ba,
    emissive: new THREE.Color(0xffc970),
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  lanternMaterials.push(lanternGlassMat);

  for (const lp of [
    { x: -2.14, z: 1.12, s: 1.0 },
    { x: 2.04, z: -1.28, s: 0.9 },
  ]) {
    const lantern = createRoundedLantern(brassMat, lanternGlassMat);
    lantern.position.set(lp.x, 0.02, lp.z);
    lantern.scale.setScalar(lp.s);
    root.add(lantern);

    const glow = new THREE.PointLight(0xffcb80, 0.52, 2.5, 2);
    glow.position.set(lp.x, 0.24, lp.z);
    root.add(glow);
  }

  for (const mp of [
    { x: -2.02, z: -1.04, s: 0.94 },
    { x: 2.08, z: 0.9, s: 0.72 },
  ]) {
    const pine = createSoftMiniPine(glaze.hex, snowMat);
    pine.position.set(mp.x, 0.02, mp.z);
    pine.scale.setScalar(mp.s);
    root.add(pine);
  }

  // ---------------------------------------------------------------------------
  // 2. Smooth Rounded Wooden Collar Stand + Warm Bark Trunk
  // ---------------------------------------------------------------------------
  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.48, 0.24, 32),
    new THREE.MeshStandardMaterial({ color: 0x452f22, roughness: 0.86 }),
  );
  stand.position.y = 0.12;
  stand.castShadow = true;
  root.add(stand);

  const brassRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.415, 0.024, 12, 40),
    brassMat,
  );
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = 0.22;
  root.add(brassRim);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.72, 24),
    new THREE.MeshStandardMaterial({ color: 0x624432, roughness: 0.88 }),
  );
  trunk.position.y = 0.46;
  trunk.castShadow = true;
  root.add(trunk);

  // ---------------------------------------------------------------------------
  // 3. Soft Cloud-Scalloped Plush Evergreen Tiers (gentle felt/velvet finish!)
  // ---------------------------------------------------------------------------
  const foliageMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(glaze.hex),
    roughness: glaze.roughness,
    metalness: appearance.glaze === "champagne-gold" ? 0.32 : 0.04,
  });

  const foliageAltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(glaze.hex).offsetHSL(0, -0.02, -0.045),
    roughness: Math.min(0.9, glaze.roughness + 0.05),
    metalness: appearance.glaze === "champagne-gold" ? 0.28 : 0.03,
  });

  const tiers = [
    { y: 0.62, outer: 1.56, inner: 1.24, h: 0.78, lobes: 9 },
    { y: 1.06, outer: 1.36, inner: 1.08, h: 0.74, lobes: 9 },
    { y: 1.48, outer: 1.16, inner: 0.92, h: 0.68, lobes: 8 },
    { y: 1.86, outer: 0.96, inner: 0.76, h: 0.62, lobes: 8 },
    { y: 2.22, outer: 0.77, inner: 0.6, h: 0.56, lobes: 7 },
    { y: 2.54, outer: 0.58, inner: 0.45, h: 0.5, lobes: 6 },
    { y: 2.84, outer: 0.41, inner: 0.31, h: 0.44, lobes: 5 },
  ];

  const isLightGlaze =
    appearance.glaze === "pearl-cream" ||
    appearance.glaze === "glacier-ice" ||
    glaze.hex.toLowerCase() === "#ffffff";

  tiers.forEach((tier, idx) => {
    const geo = createPlushCanopyTier(
      tier.outer,
      tier.inner,
      tier.h,
      tier.lobes,
      idx * 0.38,
    );
    const mesh = new THREE.Mesh(
      geo,
      idx % 2 === 0 ? foliageMat : foliageAltMat,
    );
    mesh.position.y = tier.y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    // Soft pillow-like snow puffs resting quietly on alternate bough ledges
    if (!isLightGlaze && idx % 2 === 0 && idx < 6) {
      const puffCount = Math.max(4, tier.lobes - 2);
      for (let p = 0; p < puffCount; p++) {
        const a = (p / puffCount) * Math.PI * 2 + idx * 0.35;
        const r = tier.outer * 0.72;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.145 - idx * 0.015, 16, 12),
          snowMat,
        );
        puff.scale.set(1.42, 0.38, 1.0);
        puff.position.set(
          Math.cos(a) * r,
          tier.y + tier.h * 0.34,
          Math.sin(a) * r,
        );
        puff.rotation.y = -a;
        root.add(puff);
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 4. 6 Soft Customizable Lighting Patterns (Draped Pearls & Flowing Glow)
  // ---------------------------------------------------------------------------
  if (appearance.lights !== "none") {
    const swagRings = [
      { y: 0.92, r: 1.44, loops: 6, sag: 0.19 },
      { y: 1.62, r: 1.1, loops: 5, sag: 0.16 },
      { y: 2.26, r: 0.76, loops: 5, sag: 0.13 },
    ];

    const warmColors = [0xffe7b8, 0xffd082, 0xfff5dc];
    const auroraColors = [0xffd896, 0xff9fb2, 0x8de6eb, 0xcbb2ff, 0xa8f2cc];
    const frostColors = [0xe8f4ff, 0xbde0ff, 0xf6f8ff, 0xc4d4ff];
    const bulbGeo = new THREE.SphereGeometry(0.052, 16, 12);

    const cordMat = new THREE.MeshStandardMaterial({
      color: appearance.lights === "frost" ? 0xc6d6eb : 0xdcb973,
      metalness: 0.56,
      roughness: 0.38,
    });

    let bulbIdx = 0;
    for (let rIdx = 0; rIdx < swagRings.length; rIdx++) {
      const ring = swagRings[rIdx];
      for (let l = 0; l < ring.loops; l++) {
        const a0 = (l / ring.loops) * Math.PI * 2 + 0.15;
        const a1 = ((l + 1) / ring.loops) * Math.PI * 2 + 0.15;
        const midA = (a0 + a1) / 2;
        const p0 = new THREE.Vector3(
          Math.cos(a0) * ring.r,
          ring.y,
          Math.sin(a0) * ring.r,
        );
        const pm = new THREE.Vector3(
          Math.cos(midA) * (ring.r + 0.08),
          ring.y - ring.sag,
          Math.sin(midA) * (ring.r + 0.08),
        );
        const p1 = new THREE.Vector3(
          Math.cos(a1) * ring.r,
          ring.y,
          Math.sin(a1) * ring.r,
        );

        const curve = new THREE.QuadraticBezierCurve3(p0, pm, p1);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 18, 0.011, 8, false),
          cordMat,
        );
        root.add(tube);

        const bulbsInLoop = 3;
        for (let b = 0; b < bulbsInLoop; b++) {
          const t = (b + 0.5) / bulbsInLoop;
          const pos = curve.getPointAt(t);
          const palette =
            appearance.lights === "colorful"
              ? auroraColors
              : appearance.lights === "frost"
                ? frostColors
                : warmColors;
          const colorHex = palette[bulbIdx % palette.length];

          const bulbMat = new THREE.MeshStandardMaterial({
            color: colorHex,
            emissive: new THREE.Color(colorHex),
            emissiveIntensity: 1.45,
            roughness: 0.18,
          });
          bulbMat.userData.baseIntensity = 1.45;
          bulbMat.userData.phase = bulbIdx * 0.65;
          bulbMat.userData.lightMode = appearance.lights;
          bulbMat.userData.heightT = 1 - rIdx / (swagRings.length - 1);
          lightMaterials.push(bulbMat);

          const bulb = new THREE.Mesh(bulbGeo, bulbMat);
          bulb.position.copy(pos).add(new THREE.Vector3(0, -0.02, 0));
          root.add(bulb);
          bulbIdx++;
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Soft Rounded Ornaments
  // ---------------------------------------------------------------------------
  if (appearance.ornaments !== "none") {
    const palettes: Record<
      Exclude<TreeAppearance["ornaments"], "none">,
      number[]
    > = {
      vintage: [0xe3bf74, 0xf4ede2, 0xc96976, 0x9ab3d4],
      glass: [0xb8e0f2, 0xf7f4ef, 0xa8b8e6, 0xdccae8],
      ceramic: [0xe6c880, 0x456b9c, 0xf4ecdf, 0xd68c6e],
      candy: [0xc45160, 0xf7f2eb, 0xdfbe76, 0xe38a96],
    };
    const colors = palettes[appearance.ornaments];
    const ballGeo = new THREE.SphereGeometry(0.088, 22, 16);

    const ringSpecs = [
      { y: 0.86, r: 1.42, count: 7, off: 0.25 },
      { y: 1.44, r: 1.15, count: 6, off: 0.6 },
      { y: 2.0, r: 0.86, count: 5, off: 0.14 },
      { y: 2.52, r: 0.58, count: 4, off: 0.55 },
    ];

    let idx = 0;
    for (const ring of ringSpecs) {
      for (let j = 0; j < ring.count; j++) {
        const angle = (j / ring.count) * Math.PI * 2 + ring.off;
        const c = colors[idx % colors.length];
        idx++;

        const mat = new THREE.MeshPhysicalMaterial({
          color: c,
          metalness: appearance.ornaments === "vintage" ? 0.45 : 0.18,
          roughness: appearance.ornaments === "glass" ? 0.1 : 0.34,
          clearcoat: 0.65,
        });

        const orb = new THREE.Mesh(ballGeo, mat);
        if (appearance.ornaments === "candy") {
          orb.scale.set(1.02, 0.72, 1.02);
        }
        orb.castShadow = true;
        orb.position.set(
          Math.cos(angle) * ring.r,
          ring.y + Math.sin(idx * 1.4) * 0.04,
          Math.sin(angle) * ring.r,
        );
        root.add(orb);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Soft Rounded Golden Topper
  // ---------------------------------------------------------------------------
  const topperGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xf7cc78),
    emissiveIntensity: 1.25,
    roughness: 0.18,
    metalness: 0.18,
  });
  const topperGroup = createTopperMesh(
    appearance.topper,
    brassMat,
    topperGlowMat,
  );
  topperGroup.position.y = 3.2;
  root.add(topperGroup);

  return {
    root,
    lightMaterials,
    lanternMaterials,
    topperGroup,
    pedestalTopY: 0,
  };
}
