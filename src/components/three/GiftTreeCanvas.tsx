"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { type GiftStyle, type TreeAppearance } from "@/lib/styles";
import type { LockedGiftDTO, UnlockedGiftDTO } from "@/lib/types";
import {
  createGiftBox,
  disposeObjectTree,
  type BuiltGiftBox,
} from "./buildGiftBox";
import { computeGiftPlacement, createGiftTreeModel } from "./buildTree";
import { getSparkleTexture } from "./textures";
import { SvgTreeFallback } from "./SvgTreeFallback";

export interface GiftTreeCanvasProps {
  appearance: TreeAppearance;
  gifts: (LockedGiftDTO | UnlockedGiftDTO)[];
  isUnlocked: boolean;
  openedGiftId?: string | null;
  previewGift?: GiftStyle | null;
  /** Enables gentle pastel blooming sky fireworks (for New Year trees) */
  fireworksEnabled?: boolean;
  /** Shifts camera target cleanly for side sheet or info panel layouts */
  layoutMode: "home" | "tree" | "sheet-open";
  onLockedGiftClick?: (gift: LockedGiftDTO) => void;
  onUnlockedGiftClick?: (gift: UnlockedGiftDTO) => void;
  onFirstInteract?: () => void;
}

interface GiftEntry {
  gift: LockedGiftDTO | UnlockedGiftDTO;
  built: BuiltGiftBox;
  baseY: number;
  baseScale: number;
  baseRotY: number;
  shakeTimer: number;
  lidOpenProgress: number;
  hoverAmount: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export function GiftTreeCanvas({
  appearance,
  gifts,
  isUnlocked,
  openedGiftId = null,
  previewGift = null,
  fireworksEnabled = false,
  layoutMode,
  onLockedGiftClick,
  onUnlockedGiftClick,
  onFirstInteract,
}: GiftTreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<{
    x: number;
    y: number;
    label: string;
  } | null>(null);

  // Refs read inside the single persistent animation loop
  const propsRef = useRef({
    gifts,
    isUnlocked,
    openedGiftId,
    previewGift,
    fireworksEnabled,
    layoutMode,
    onLockedGiftClick,
    onUnlockedGiftClick,
    onFirstInteract,
  });
  propsRef.current = {
    gifts,
    isUnlocked,
    openedGiftId,
    previewGift,
    fireworksEnabled,
    layoutMode,
    onLockedGiftClick,
    onUnlockedGiftClick,
    onFirstInteract,
  };

  const sceneHandlesRef = useRef<{
    scene: THREE.Scene;
    turntable: THREE.Group;
    treeHolder: THREE.Group;
    giftsHolder: THREE.Group;
    previewHolder: THREE.Group;
    fxHolder: THREE.Group;
    giftEntries: Map<string, GiftEntry>;
    lightMaterials: THREE.MeshStandardMaterial[];
    lanternMaterials: THREE.MeshStandardMaterial[];
    topperGroup: THREE.Group | null;
    bursts: BurstParticle[];
    spawnBurst: (worldPos: THREE.Vector3) => void;
  } | null>(null);

  // Mount Three.js renderer once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60,
    );
    camera.position.set(0, 2.75, 9.4);

    // Studio Nordic Twilight Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd6e4ff, 0x2a2334, 1.08);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.0);
    keyLight.position.set(5.5, 8.8, 6.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 22;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    // Cool aurora rim light separates glossy ceramic silhouette from midnight backdrop
    const rimLight = new THREE.DirectionalLight(0x7ab8de, 1.35);
    rimLight.position.set(-5.8, 4.6, -4.8);
    scene.add(rimLight);

    // Warm candlelight fill grazing the front-left of the gift boxes
    const warmFill = new THREE.PointLight(0xffcb80, 1.65, 16, 1.4);
    warmFill.position.set(-3.2, 2.1, 4.8);
    scene.add(warmFill);

    // Soft shadow-catcher disc floating beneath the sculpted island base
    const groundShadowGeo = new THREE.CircleGeometry(4.2, 48);
    const groundShadowMat = new THREE.ShadowMaterial({ opacity: 0.3 });
    const groundShadow = new THREE.Mesh(groundShadowGeo, groundShadowMat);
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.y = -0.54;
    groundShadow.receiveShadow = true;

    // Delicate multi-size twinkling starfield + drifting winter snow
    const snowCount = 135;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 18;
      snowPositions[i * 3 + 1] = Math.random() * 9 - 1.5;
      snowPositions[i * 3 + 2] = -2 - Math.random() * 9;
      snowSpeeds[i] = 0.08 + Math.random() * 0.22;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(snowPositions, 3),
    );
    const snowMat = new THREE.PointsMaterial({
      map: getSparkleTexture(),
      size: 0.17,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

    // Hierarchy groups (groundShadow rides inside turntable so its shadow tracks the tree)
    const turntable = new THREE.Group();
    const treeHolder = new THREE.Group();
    const giftsHolder = new THREE.Group();
    turntable.add(treeHolder);
    turntable.add(giftsHolder);
    turntable.add(groundShadow);
    scene.add(turntable);

    const previewHolder = new THREE.Group();
    scene.add(previewHolder);

    const fxHolder = new THREE.Group();
    scene.add(fxHolder);

    const bursts: BurstParticle[] = [];
    const burstColors = [0xdfbe76, 0xc24152, 0xf6efe2, 0x88c5de, 0xf0a888];
    const burstGeo = new THREE.BoxGeometry(0.06, 0.06, 0.015);

    const fireworkPalettes = [
      0xf7d88b, // warm champagne gold
      0xf0a8b8, // soft rose gold
      0xa2d6f0, // glacier ice
      0xcfb8f0, // lavender mist
    ];
    const fireworkGeo = new THREE.SphereGeometry(0.045, 8, 8);
    let nextFireworkAt = performance.now() + 900;

    const spawnSkyFirework = () => {
      const origin = new THREE.Vector3(
        (Math.random() - 0.5) * 7.8,
        2.6 + Math.random() * 2.2,
        -4.2 - Math.random() * 3.0,
      );
      const color =
        fireworkPalettes[Math.floor(Math.random() * fireworkPalettes.length)];
      const rays = 26;
      for (let i = 0; i < rays; i++) {
        const theta = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const phi = (Math.random() - 0.5) * Math.PI * 0.75;
        const speed = 1.05 + Math.random() * 0.75;
        const mat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(fireworkGeo, mat);
        mesh.position.copy(origin);
        bursts.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(theta) * Math.cos(phi) * speed,
            Math.sin(phi) * speed * 0.9 + 0.35,
            Math.sin(theta) * Math.cos(phi) * speed * 0.5,
          ),
          rotVel: new THREE.Vector3(0, 0, 0),
          life: 0,
          maxLife: 1.45 + Math.random() * 0.55,
        });
        fxHolder.add(mesh);
      }
    };

    const spawnBurst = (worldPos: THREE.Vector3) => {
      for (let i = 0; i < 24; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: burstColors[i % burstColors.length],
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(burstGeo, mat);
        mesh.position.copy(worldPos);
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.8 + Math.random() * 1.45;
        bursts.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(angle) * speed,
            1.8 + Math.random() * 1.9,
            Math.sin(angle) * speed,
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 9,
            (Math.random() - 0.5) * 9,
            (Math.random() - 0.5) * 9,
          ),
          life: 0,
          maxLife: 0.9 + Math.random() * 0.55,
        });
        fxHolder.add(mesh);
      }
    };

    sceneHandlesRef.current = {
      scene,
      turntable,
      treeHolder,
      giftsHolder,
      previewHolder,
      fxHolder,
      giftEntries: new Map(),
      lightMaterials: [],
      lanternMaterials: [],
      topperGroup: null,
      bursts,
      spawnBurst,
    };

    // Orbit / drag state
    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let dragDistance = 0;
    let targetRotY = -0.35;
    let currentRotY = -0.35;
    let targetPitch = 0.16;
    let currentPitch = 0.16;
    let idleResumeAt = 0;
    let hoveredGiftId: string | null = null;
    let interactedOnce = false;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    const updatePointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const pickGiftId = (clientX: number, clientY: number): string | null => {
      const handles = sceneHandlesRef.current;
      if (!handles || propsRef.current.previewGift) return null;
      updatePointerNDC(clientX, clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(
        handles.giftsHolder.children,
        true,
      );
      for (const hit of hits) {
        const id = hit.object.userData?.giftId;
        if (typeof id === "string") return id;
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!interactedOnce) {
        interactedOnce = true;
        propsRef.current.onFirstInteract?.();
      }
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      dragDistance = 0;
      idleResumeAt = performance.now() + 2600;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - pointerDownX;
        const dy = e.clientY - pointerDownY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
        targetRotY += dx * 0.0085;
        targetPitch = Math.max(-0.08, Math.min(0.46, targetPitch + dy * 0.004));
        idleResumeAt = performance.now() + 2600;
        setHoveredInfo(null);
        return;
      }

      const id = pickGiftId(e.clientX, e.clientY);
      hoveredGiftId = id;
      if (id) {
        renderer.domElement.style.cursor = "pointer";
        const entry = sceneHandlesRef.current?.giftEntries.get(id);
        if (entry) {
          const unlocked = propsRef.current.isUnlocked;
          const label = unlocked
            ? `From ${(entry.gift as UnlockedGiftDTO).senderName || "Anonymous"} · Open`
            : "Sealed gift · Tap to peek";
          setHoveredInfo({ x: e.clientX, y: e.clientY, label });
        }
      } else {
        renderer.domElement.style.cursor = "grab";
        setHoveredInfo(null);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if capture already lost
      }

      if (dragDistance < 8) {
        const id = pickGiftId(e.clientX, e.clientY);
        const handles = sceneHandlesRef.current;
        if (id && handles) {
          const entry = handles.giftEntries.get(id);
          if (entry) {
            if (propsRef.current.isUnlocked) {
              const worldPos = new THREE.Vector3();
              entry.built.root.getWorldPosition(worldPos);
              worldPos.y += 0.55;
              handles.spawnBurst(worldPos);
              propsRef.current.onUnlockedGiftClick?.(
                entry.gift as UnlockedGiftDTO,
              );
            } else {
              entry.shakeTimer = 0.52;
              propsRef.current.onLockedGiftClick?.(entry.gift);
            }
          }
        }
      }
    };

    const handlePointerLeave = () => {
      hoveredGiftId = null;
      setHoveredInfo(null);
    };

    const dom = renderer.domElement;
    dom.style.cursor = "grab";
    dom.style.touchAction = "none";
    dom.addEventListener("pointerdown", handlePointerDown);
    dom.addEventListener("pointermove", handlePointerMove);
    dom.addEventListener("pointerup", handlePointerUp);
    dom.addEventListener("pointercancel", handlePointerUp);
    dom.addEventListener("pointerleave", handlePointerLeave);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Allocate a clean reusable Vector3 outside the loop logic
    const targetScaleVec = new THREE.Vector3(1, 1, 1);
    const camPos = new THREE.Vector3(0, 2.75, 9.4);
    const camTarget = new THREE.Vector3(0, 1.4, 0);
    const desiredCamPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let rafId = 0;
    let prevTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const elapsed = now * 0.001;

      const { layoutMode: mode, previewGift: activePreview } = propsRef.current;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      const isMobile = w < 768;
      const vTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      // Guarantee full woodland island (radius ~2.75 with snow points) fits horizontally
      const minZForWidth = 3.25 / (vTan * aspect);

      if (isMobile) {
        if (activePreview) {
          // Bottom sheet covers ~63% of screen height — frame preview in top ~37%
          desiredCamPos.set(0, 1.35, 9.2);
          desiredTarget.set(0, 0.05, 0);
        } else if (mode === "sheet-open") {
          desiredCamPos.set(0, 2.85, Math.max(15.2, minZForWidth * 0.96));
          desiredTarget.set(0, 0.1, 0);
        } else if (mode === "tree") {
          desiredCamPos.set(0, 2.95, Math.max(15.0, minZForWidth * 0.96));
          desiredTarget.set(0, 0.25, 0);
        } else {
          desiredCamPos.set(0, 2.95, Math.max(15.0, minZForWidth * 0.96));
          desiredTarget.set(0, 0.2, 0);
        }
      } else {
        if (mode === "sheet-open") {
          // Right-hand drawer takes ~448px (~31% of 1440px). Shift camera target
          // right so world origin (tree + preview box) centers cleanly in left area.
          const sheetShift = Math.min(2.1, Math.max(1.25, 2.4 / aspect));
          desiredCamPos.set(
            sheetShift,
            2.95,
            Math.max(12.2, minZForWidth * 0.88),
          );
          desiredTarget.set(sheetShift, 1.55, 0);
        } else if (mode === "tree") {
          // Keep tree clearly right of the bottom-left 340px details column.
          const panelShift = -Math.min(1.85, Math.max(1.05, 2.1 / aspect));
          desiredCamPos.set(
            panelShift,
            2.95,
            Math.max(12.0, minZForWidth * 0.84),
          );
          desiredTarget.set(panelShift, 1.52, 0);
        } else {
          // Home page: clear headroom above 3D Moravian starburst AND clean gap above hero headline.
          desiredCamPos.set(0, 3.15, Math.max(13.2, minZForWidth * 0.86));
          desiredTarget.set(0, 0.98, 0);
        }
      }

      const lerpAlpha = 1 - Math.exp(-dt * 4.5);
      camPos.lerp(desiredCamPos, lerpAlpha);
      camTarget.lerp(desiredTarget, lerpAlpha);
      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      // Turntable auto-rotation (smooth & gentle)
      if (!isDragging && !prefersReducedMotion && now > idleResumeAt && !hoveredGiftId) {
        targetRotY += dt * 0.22;
      }
      currentRotY += (targetRotY - currentRotY) * (1 - Math.exp(-dt * 6));
      currentPitch += (targetPitch - currentPitch) * (1 - Math.exp(-dt * 6));
      turntable.rotation.y = currentRotY;
      turntable.rotation.x = currentPitch * 0.28;

      // Subtle floating snow/stardust drift
      const posAttr = snowGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let y = posAttr.getY(i) - (prefersReducedMotion ? 0 : snowSpeeds[i] * dt);
        const x = posAttr.getX(i) + Math.sin(elapsed * 0.3 + i) * 0.002;
        if (y < -2) y = 6.5;
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;

      const handles = sceneHandlesRef.current;
      if (handles) {
        // Animated lighting patterns (Candlelight, Aurora, Twinkle, Cascade, Frost)
        for (const mat of handles.lightMaterials) {
          const base = (mat.userData.baseIntensity as number) ?? 1.45;
          const phase = (mat.userData.phase as number) ?? 0;
          const lightMode = (mat.userData.lightMode as string) ?? "warm";
          const heightT = (mat.userData.heightT as number) ?? 0.5;
          if (prefersReducedMotion) {
            mat.emissiveIntensity = base;
          } else if (lightMode === "twinkle") {
            const sparkle = Math.pow(
              Math.max(0, Math.sin(elapsed * 2.8 + phase * 1.9)),
              2,
            );
            mat.emissiveIntensity = 0.5 + sparkle * 1.95;
          } else if (lightMode === "cascade") {
            const wave = Math.sin(elapsed * 3.2 - heightT * 6.0 + phase * 0.12);
            mat.emissiveIntensity = 0.45 + Math.max(0, wave) * 1.85;
          } else if (lightMode === "frost") {
            mat.emissiveIntensity =
              1.15 + Math.sin(elapsed * 1.5 + phase * 0.8) * 0.48;
          } else {
            mat.emissiveIntensity =
              base + Math.sin(elapsed * 2.1 + phase) * 0.3;
          }
        }

        // Cozy candlelight flicker on miniature ground lanterns
        for (let i = 0; i < handles.lanternMaterials.length; i++) {
          const lm = handles.lanternMaterials[i];
          lm.emissiveIntensity = prefersReducedMotion
            ? 1.9
            : 1.85 + Math.sin(elapsed * 4.3 + i * 2.1) * 0.22;
        }

        // Gentle continuous rotation of the 3D Moravian starburst topper
        if (handles.topperGroup && !prefersReducedMotion) {
          handles.topperGroup.rotation.y += dt * 0.38;
        }

        // Animate gifts (hover lift, locked wiggle, unlocked lid pop + halo pulse)
        const openedId = propsRef.current.openedGiftId;
        handles.giftEntries.forEach((entry, id) => {
          const isHovered = hoveredGiftId === id;
          const isOpen = openedId === id && propsRef.current.isUnlocked;

          entry.hoverAmount +=
            ((isHovered ? 1 : 0) - entry.hoverAmount) *
            (1 - Math.exp(-dt * 10));

          const scaleBoost = 1 + entry.hoverAmount * 0.1;
          entry.built.root.scale.setScalar(entry.baseScale * scaleBoost);
          entry.built.root.position.y = entry.baseY + entry.hoverAmount * 0.09;

          if (entry.shakeTimer > 0) {
            entry.shakeTimer = Math.max(0, entry.shakeTimer - dt);
            const wobble =
              Math.sin(entry.shakeTimer * 44) * entry.shakeTimer * 0.32;
            entry.built.root.rotation.z = wobble;
            entry.built.root.rotation.y = entry.baseRotY + wobble * 0.4;
          } else {
            entry.built.root.rotation.z = 0;
            entry.built.root.rotation.y = entry.baseRotY;
          }

          const targetLid = isOpen ? 1 : 0;
          entry.lidOpenProgress +=
            (targetLid - entry.lidOpenProgress) * (1 - Math.exp(-dt * 7));
          const p = entry.lidOpenProgress;
          entry.built.lidGroup.position.y = entry.built.lidRestY + p * 0.48;
          entry.built.lidGroup.position.x = p * 0.14;
          entry.built.lidGroup.rotation.z = -p * 0.56;
          entry.built.lidGroup.rotation.x = p * 0.18;

          const haloMat = entry.built.haloMesh.material as THREE.MeshBasicMaterial;
          if (propsRef.current.isUnlocked) {
            haloMat.opacity =
              0.36 +
              entry.hoverAmount * 0.28 +
              Math.sin(elapsed * 2.5 + entry.gift.slotIndex) * 0.12;
          } else {
            haloMat.opacity = 0;
          }
        });

        // Floating live gift preview during "Wrap your gift" customization
        if (activePreview && handles.previewHolder.children.length > 0) {
          handles.previewHolder.visible = true;
          handles.turntable.visible = !isMobile;

          // Desktop: showcase preview box cleanly beside the spruce (zero overlap).
          // Mobile: solo spotlight in the open starry window above the bottom sheet.
          handles.turntable.position.x +=
            ((isMobile ? 0 : 1.05) - handles.turntable.position.x) *
            (1 - Math.exp(-dt * 5));
          handles.turntable.position.y +=
            ((isMobile ? -0.35 : -0.18) - handles.turntable.position.y) *
            (1 - Math.exp(-dt * 5));
          handles.turntable.position.z +=
            ((isMobile ? -3.8 : -2.6) - handles.turntable.position.z) *
            (1 - Math.exp(-dt * 5));

          const previewTargetX = isMobile ? 0 : -1.42;
          const previewTargetY = isMobile ? 1.48 : 1.52;
          const previewTargetZ = isMobile ? 0.8 : 2.1;
          handles.previewHolder.position.set(
            previewTargetX,
            previewTargetY + Math.sin(elapsed * 1.9) * 0.04,
            previewTargetZ,
          );
          handles.previewHolder.rotation.y += dt * 0.72;
          handles.previewHolder.rotation.x = 0.24;
          handles.previewHolder.scale.setScalar(isMobile ? 0.92 : 1.92);

          const bgScale = isMobile ? 0.5 : 0.7;
          targetScaleVec.setScalar(bgScale);
          handles.turntable.scale.lerp(
            targetScaleVec,
            1 - Math.exp(-dt * 6),
          );
        } else {
          handles.previewHolder.visible = false;
          handles.turntable.visible = true;
          handles.turntable.position.x +=
            (0 - handles.turntable.position.x) * (1 - Math.exp(-dt * 5));
          handles.turntable.position.y +=
            (0 - handles.turntable.position.y) * (1 - Math.exp(-dt * 5));
          handles.turntable.position.z +=
            (0 - handles.turntable.position.z) * (1 - Math.exp(-dt * 5));
          targetScaleVec.setScalar(1);
          handles.turntable.scale.lerp(
            targetScaleVec,
            1 - Math.exp(-dt * 6),
          );
        }

        // Soft dreamy blooming sky fireworks for New Year trees
        if (
          propsRef.current.fireworksEnabled &&
          !prefersReducedMotion &&
          now >= nextFireworkAt
        ) {
          spawnSkyFirework();
          nextFireworkAt = now + 2200 + Math.random() * 2000;
        }

        // Burst sparkle confetti particles
        for (let i = handles.bursts.length - 1; i >= 0; i--) {
          const b = handles.bursts[i];
          b.life += dt;
          if (b.life >= b.maxLife) {
            handles.fxHolder.remove(b.mesh);
            if (b.mesh.geometry !== burstGeo && b.mesh.geometry !== fireworkGeo) {
              b.mesh.geometry.dispose();
            }
            (b.mesh.material as THREE.Material).dispose();
            handles.bursts.splice(i, 1);
            continue;
          }
          const isFirework = b.mesh.geometry === fireworkGeo;
          b.vel.y -= (isFirework ? 0.65 : 4.2) * dt;
          if (isFirework) {
            b.vel.multiplyScalar(Math.pow(0.45, dt));
          }
          b.mesh.position.addScaledVector(b.vel, dt);
          b.mesh.rotation.x += b.rotVel.x * dt;
          b.mesh.rotation.y += b.rotVel.y * dt;
          b.mesh.rotation.z += b.rotVel.z * dt;
          const mat = b.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = 1 - b.life / b.maxLife;
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      dom.removeEventListener("pointerdown", handlePointerDown);
      dom.removeEventListener("pointermove", handlePointerMove);
      dom.removeEventListener("pointerup", handlePointerUp);
      dom.removeEventListener("pointercancel", handlePointerUp);
      dom.removeEventListener("pointerleave", handlePointerLeave);
      if (sceneHandlesRef.current) {
        disposeObjectTree(sceneHandlesRef.current.turntable);
        disposeObjectTree(sceneHandlesRef.current.previewHolder);
        disposeObjectTree(sceneHandlesRef.current.fxHolder);
        sceneHandlesRef.current = null;
      }
      groundShadowGeo.dispose();
      groundShadowMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      burstGeo.dispose();
      fireworkGeo.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  // Rebuild tree geometry whenever customization appearance changes
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    while (handles.treeHolder.children.length > 0) {
      const child = handles.treeHolder.children[0];
      handles.treeHolder.remove(child);
      disposeObjectTree(child);
    }

    const built = createGiftTreeModel(appearance);
    handles.treeHolder.add(built.root);
    handles.lightMaterials = built.lightMaterials;
    handles.lanternMaterials = built.lanternMaterials;
    handles.topperGroup = built.topperGroup;
  }, [appearance]);

  // Rebuild gifts when the gift list or unlock state updates
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    while (handles.giftsHolder.children.length > 0) {
      const child = handles.giftsHolder.children[0];
      handles.giftsHolder.remove(child);
      disposeObjectTree(child);
    }
    handles.giftEntries.clear();

    gifts.forEach((gift, index) => {
      const slot = typeof gift.slotIndex === "number" ? gift.slotIndex : index;
      const placement = computeGiftPlacement(slot);
      const built = createGiftBox(
        {
          boxShape: gift.boxShape,
          boxPattern: gift.boxPattern,
          boxColor: gift.boxColor,
          ribbonColor: gift.ribbonColor,
          sticker: gift.sticker ?? "none",
        },
        { giftId: gift.id, unlocked: isUnlocked },
      );

      built.root.position.copy(placement.position);
      built.root.rotation.y = placement.rotationY;
      built.root.scale.setScalar(placement.scale);
      handles.giftsHolder.add(built.root);

      handles.giftEntries.set(gift.id, {
        gift,
        built,
        baseY: placement.position.y,
        baseScale: placement.scale,
        baseRotY: placement.rotationY,
        shakeTimer: 0,
        lidOpenProgress: 0,
        hoverAmount: 0,
      });
    });
  }, [gifts, isUnlocked]);

  // Rebuild live floating gift box preview during customization
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    while (handles.previewHolder.children.length > 0) {
      const child = handles.previewHolder.children[0];
      handles.previewHolder.remove(child);
      disposeObjectTree(child);
    }

    if (!previewGift) return;
    const preview = createGiftBox(previewGift, { unlocked: false });
    preview.root.position.y = -preview.height * 0.48;
    handles.previewHolder.add(preview.root);
  }, [
    previewGift?.boxShape,
    previewGift?.boxPattern,
    previewGift?.boxColor,
    previewGift?.ribbonColor,
    previewGift?.sticker,
    previewGift,
  ]);

  if (webglFailed) {
    return (
      <SvgTreeFallback
        appearance={appearance}
        gifts={gifts}
        isUnlocked={isUnlocked}
        previewGift={previewGift}
        onLockedGiftClick={onLockedGiftClick}
        onUnlockedGiftClick={onUnlockedGiftClick}
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive 3D Christmas gift tree. Drag horizontally to rotate."
      />
      {hoveredInfo && (
        <div
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full rounded-full border border-[#faf5ec]/20 bg-[#121a2d]/90 px-3 py-1.5 text-xs font-medium text-[#faf5ec] shadow-lg backdrop-blur-md"
          style={{ left: hoveredInfo.x, top: hoveredInfo.y - 14 }}
        >
          {hoveredInfo.label}
        </div>
      )}
    </div>
  );
}
