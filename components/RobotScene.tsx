"use client";

import { Environment, Lightformer, Preload, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  getShowcaseStageProgress,
  HANDOFF_END,
  isDesktopStage,
  smootherstep,
  span,
  stepCascadeDamper,
} from "./heroShowcaseTimeline";

const MODEL_PATH = "/models/model1.glb";
const DRACO_PATH = "/draco/";
const SCREEN_TEXTURES: Record<number, { path: string; aspect: number }> = {
  0: { path: "/images/showcase/hacknect.jpg", aspect: 1917 / 916 },
  1: { path: "/images/showcase/webcook.jpg", aspect: 1917 / 915 },
};
const MONITOR_HALF_W = 0.38;
const MONITOR_HALF_H = 0.2;
const MONITOR_CENTER_Y = 0.152;
const MONITOR_SCREEN_ASPECT = MONITOR_HALF_W / MONITOR_HALF_H;

interface ModelBounds {
  size: THREE.Vector3;
}

interface PosePreset {
  rotationY: number;
  rotationX: number;
  fov: number;
  padding: number;
  verticalBias: number;
  horizontalBias: number;
}

const HERO_DESKTOP_POSE: PosePreset = {
  rotationY: -0.46,
  rotationX: -0.02,
  fov: 35,
  padding: 1.06,
  verticalBias: 0.08,
  horizontalBias: -0.1,
};

const HERO_MOBILE_POSE: PosePreset = {
  rotationY: -0.35,
  rotationX: -0.02,
  fov: 35,
  padding: 0.94,
  verticalBias: 0.01,
  horizontalBias: -0.055,
};

const SHOWCASE_POSE: PosePreset = {
  rotationY: 0,
  rotationX: 0.02,
  fov: 52,
  padding: 1.04,
  verticalBias: -0.01,
  horizontalBias: 0,
};

const RING_ANGLES = [0, -Math.PI / 2, -Math.PI, -1.5 * Math.PI];

interface ScreenShaderUniforms {
  uScreenIndex: { value: number };
  uScreenMix: { value: number };
  uTime: { value: number };
  uCenteredMatrix: { value: THREE.Matrix4 };
  uScreenTex: { value: THREE.Texture | null };
  uHasScreenTex: { value: number };
  uTexCover: { value: THREE.Vector2 };
}

function createRobotScreenMaterial(
  baseMaterial: THREE.MeshStandardMaterial,
  screenIndex: number,
  centeredMatrix: THREE.Matrix4,
): { material: THREE.MeshStandardMaterial; uniforms: ScreenShaderUniforms } {
  const material = baseMaterial.clone();
  const screenEntry = SCREEN_TEXTURES[screenIndex];
  const imgAspect = screenEntry?.aspect ?? MONITOR_SCREEN_ASPECT;
  // Pure edge-to-edge cover fit with zero padding bars
  const coverX =
    imgAspect > MONITOR_SCREEN_ASPECT
      ? MONITOR_SCREEN_ASPECT / imgAspect
      : 1;
  const coverY =
    imgAspect < MONITOR_SCREEN_ASPECT
      ? imgAspect / MONITOR_SCREEN_ASPECT
      : 1;
  const uniforms: ScreenShaderUniforms = {
    uScreenIndex: { value: screenIndex },
    uScreenMix: { value: screenIndex === 0 ? 0 : 1 },
    uTime: { value: 0 },
    uCenteredMatrix: { value: centeredMatrix },
    uScreenTex: { value: null },
    uHasScreenTex: { value: 0 },
    uTexCover: { value: new THREE.Vector2(coverX, coverY) },
  };

  material.customProgramCacheKey = () => "webcook-robot-screen-v5";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uScreenIndex = uniforms.uScreenIndex;
    shader.uniforms.uScreenMix = uniforms.uScreenMix;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uCenteredMatrix = uniforms.uCenteredMatrix;
    shader.uniforms.uScreenTex = uniforms.uScreenTex;
    shader.uniforms.uHasScreenTex = uniforms.uHasScreenTex;
    shader.uniforms.uTexCover = uniforms.uTexCover;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform mat4 uCenteredMatrix;
        varying vec3 vCenteredPos;
        varying vec3 vCenteredNorm;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vCenteredPos = (uCenteredMatrix * vec4(position, 1.0)).xyz;
        vCenteredNorm = normalize(mat3(uCenteredMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uScreenIndex;
        uniform float uScreenMix;
        uniform float uTime;
        uniform sampler2D uScreenTex;
        uniform float uHasScreenTex;
        uniform vec2 uTexCover;
        varying vec3 vCenteredPos;
        varying vec3 vCenteredNorm;

        vec3 renderShowcaseScreen(vec2 suv, float idx, float t) {
          vec3 bg = vec3(0.015, 0.016, 0.022);
          vec3 orange = vec3(1.0, 0.33, 0.0);
          vec3 lime = vec3(0.83, 1.0, 0.0);
          vec3 white = vec3(0.95, 0.96, 0.98);

          if (idx < 1.5 && uHasScreenTex > 0.5) {
            // 01 // HACKNECT & 02 // WEBCOOK: Full-bleed edge-to-edge cover mapping (no padding)
            vec2 covUv = clamp((suv - 0.5) * uTexCover + 0.5, 0.0, 1.0);
            vec3 imgCol = texture2D(uScreenTex, covUv).rgb;
            float vig = smoothstep(1.25, 0.35, length((suv - 0.5) * vec2(1.02, 1.1)));
            float sheen = smoothstep(0.18, 0.0, abs(suv.x - fract(t * 0.08) * 1.6 + 0.3)) * 0.03;
            return imgCol * (0.95 + 0.12 * vig) + vec3(sheen);
          }

          // Technical grid spanning entire monitor
          vec2 gridUv = fract(suv * vec2(14.0, 8.0));
          float gridLine = step(0.96, gridUv.x) + step(0.96, gridUv.y);
          vec3 col = bg + vec3(0.032) * clamp(gridLine, 0.0, 1.0);

          if (idx < 0.5) {
            // Fallback before HackNect texture finishes loading
            vec2 c = (suv - vec2(0.5, 0.5)) * vec2(1.75, 1.0);
            float d = length(c);
            float ring1 = smoothstep(0.014, 0.0, abs(d - 0.32));
            col += orange * (ring1 * 0.8 + exp(-d * 4.0) * 0.45);
          } else if (idx < 1.5) {
            // 02 // NEXT.JS ENGINEERING: Lime modular architecture blocks
            float card1 = step(0.08, suv.x) * step(suv.x, 0.46) * step(0.18, suv.y) * step(suv.y, 0.82);
            float card2 = step(0.52, suv.x) * step(suv.x, 0.92) * step(0.52, suv.y) * step(suv.y, 0.82);
            float card3 = step(0.52, suv.x) * step(suv.x, 0.92) * step(0.18, suv.y) * step(suv.y, 0.46);
            float b1 = card1 * (1.0 - step(0.095, suv.x) * step(suv.x, 0.445) * step(0.20, suv.y) * step(suv.y, 0.80));
            float b2 = card2 * (1.0 - step(0.535, suv.x) * step(suv.x, 0.905) * step(0.54, suv.y) * step(suv.y, 0.80));
            float b3 = card3 * (1.0 - step(0.535, suv.x) * step(suv.x, 0.905) * step(0.20, suv.y) * step(suv.y, 0.44));
            float pulse = 0.5 + 0.5 * sin(t * 2.2 + suv.x * 5.0);
            float bar = step(0.13, suv.x) * step(suv.x, 0.39) * step(0.68, suv.y) * step(suv.y, 0.72);
            col += lime * ((b1 + b2 + b3) * 0.95 + bar * 0.9);
            col += lime * (card1 * 0.08 + card2 * 0.12 * pulse + card3 * 0.07);
          } else if (idx < 2.5) {
            // 03 // TECHNICAL SEO & GEO: Upward orange growth curve & telemetry bars
            float curveY = 0.18 + 0.62 * pow(suv.x, 1.35) + 0.035 * sin(suv.x * 11.0 + t * 1.6);
            float curve = smoothstep(0.022, 0.0, abs(suv.y - curveY));
            float areaGlow = smoothstep(curveY + 0.02, curveY - 0.30, suv.y) * step(suv.y, curveY) * 0.42;
            float colMask = step(0.24, fract(suv.x * 11.0)) * step(suv.y, curveY - 0.04) * step(0.12, suv.y);
            col += orange * (curve * 1.25 + areaGlow + colMask * 0.2);
            col += white * smoothstep(0.008, 0.0, abs(suv.y - curveY)) * 0.4;
          } else {
            // 04 // IDEA TO LAUNCH: Dual lime/orange orbital launch trajectory
            vec2 p1 = vec2(0.16, 0.22);
            vec2 p2 = vec2(0.84, 0.78);
            float arcY = mix(p1.y, p2.y, suv.x) + sin(suv.x * 3.14159) * 0.18;
            float arc = smoothstep(0.018, 0.0, abs(suv.y - arcY)) * step(0.14, suv.x) * step(suv.x, 0.86);
            float nodeA = smoothstep(0.045, 0.02, length((suv - p1) * vec2(1.75, 1.0)));
            float nodeB = smoothstep(0.055, 0.02, length((suv - p2) * vec2(1.75, 1.0)));
            float progressBar = step(0.14, suv.x) * step(suv.x, 0.14 + 0.72 * (0.6 + 0.4 * sin(t * 1.4)))
                              * step(0.10, suv.y) * step(suv.y, 0.128);
            col += lime * (arc * 1.05 + nodeB * 1.15);
            col += orange * (nodeA * 1.15 + progressBar * 0.95);
          }

          float vig = smoothstep(1.0, 0.28, length((suv - 0.5) * vec2(1.05, 1.15)));
          return col * (0.68 + 0.32 * vig);
        }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        // Clean fwidth-antialiased rounded-rect SDF matching curved monitor glass
        vec2 scHalf = vec2(${MONITOR_HALF_W.toFixed(4)}, ${MONITOR_HALF_H.toFixed(4)});
        vec2 pRel = vCenteredPos.xy - vec2(0.0, ${MONITOR_CENTER_Y.toFixed(4)});
        float cornerR = 0.010;
        vec2 qSdf = abs(pRel) - scHalf + cornerR;
        float dSdf = length(max(qSdf, 0.0)) + min(max(qSdf.x, qSdf.y), 0.0) - cornerR;
        float aaSdf = max(fwidth(dSdf), 0.0008);
        float rectMask = 1.0 - smoothstep(-aaSdf, aaSdf, dSdf);
        float frontDepthMask = smoothstep(0.14, 0.185, vCenteredPos.z);
        float frontNormalMask = smoothstep(0.55, 0.82, vCenteredNorm.z);
        float screenMask = rectMask * frontDepthMask * frontNormalMask * uScreenMix;
        vec2 screenUv = clamp(pRel / (scHalf * 2.0) + 0.5, 0.0, 1.0);
        vec3 customScreenColor = renderShowcaseScreen(screenUv, uScreenIndex, uTime);
        diffuseColor.rgb = mix(diffuseColor.rgb, customScreenColor * 0.22, screenMask);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += customScreenColor * (screenMask * 1.05);`,
      );
  };

  return { material, uniforms };
}

export interface RobotSceneProps {
  stageRef: React.RefObject<HTMLDivElement | null>;
  heroDesktopAnchorRef: React.RefObject<HTMLDivElement | null>;
  heroMobileAnchorRef: React.RefObject<HTMLDivElement | null>;
  showcaseAnchorRef: React.RefObject<HTMLDivElement | null>;
  targetProgressRef: React.RefObject<number>;
  leadProgressRef: React.RefObject<number>;
  smoothProgressRef: React.RefObject<number>;
  onProgressFrame?: (trackProgress: number, reducedMotion: boolean) => void;
  onReady?: () => void;
  active?: boolean;
  className?: string;
}

interface AnchorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ComputedPoseFraming {
  radius: number;
  camY: number;
}

interface CachedAnchors {
  width: number;
  height: number;
  isDesktop: boolean;
  hero: AnchorRect;
  showcase: AnchorRect;
  heroFraming: ComputedPoseFraming;
  showcaseFraming: ComputedPoseFraming;
}

function computePoseFraming(
  rect: AnchorRect,
  pose: PosePreset,
  boundsSize: THREE.Vector3,
): ComputedPoseFraming {
  const aspect = rect.width / Math.max(1, rect.height);
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(pose.fov / 2));
  const requiredHeight = Math.max(
    boundsSize.y * pose.padding,
    (boundsSize.x / aspect) * Math.max(pose.padding, 1.05),
  );
  const radius = requiredHeight / (2 * tanHalf) + boundsSize.z * 0.3;
  const visibleHeightAtCenter = 2 * radius * tanHalf;
  const baseY = Math.max(0, (visibleHeightAtCenter - boundsSize.y) / 2);
  const camY = baseY + pose.verticalBias * boundsSize.y;
  return { radius, camY };
}

function ScrollRobotRig({
  stageRef,
  heroDesktopAnchorRef,
  heroMobileAnchorRef,
  showcaseAnchorRef,
  targetProgressRef,
  leadProgressRef,
  smoothProgressRef,
  onProgressFrame,
  onReady,
  active = true,
}: RobotSceneProps) {
  const ringCenterRef = useRef<THREE.Group>(null);
  const lightRigRef = useRef<THREE.Group>(null);
  const robotGroupsRef = useRef<(THREE.Group | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const uniformsRef = useRef<ScreenShaderUniforms[]>([]);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const activeRef = useRef(active);
  const lastReportedPRef = useRef<number | null>(null);
  const lastCamStateRef = useRef({
    h: -1,
    ss: -1,
    w: -1,
    hPx: -1,
  });
  const cachedAnchorsRef = useRef<CachedAnchors | null>(null);
  const layoutDirtyRef = useRef(true);
  const reducedMotionRef = useRef(false);
  const timeRef = useRef(0);
  const readyNotifiedRef = useRef(false);
  const { gl } = useThree();
  const { scene } = useGLTF(MODEL_PATH, DRACO_PATH);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const { bounds, meshEntries, robotMaterials, materialUniforms } =
    useMemo(() => {
      const clone = scene.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const center = new THREE.Vector3();
      const boxSize = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(boxSize);

      clone.position.set(-center.x, -center.y, -center.z);
      clone.updateMatrixWorld(true);

      const entries: {
        geometry: THREE.BufferGeometry;
        matrix: THREE.Matrix4;
        baseMaterial: THREE.MeshStandardMaterial;
      }[] = [];

      clone.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry) {
          const mat = Array.isArray(child.material)
            ? child.material[0]
            : child.material;
          if (mat instanceof THREE.MeshStandardMaterial) {
            entries.push({
              geometry: child.geometry,
              matrix: child.matrixWorld.clone(),
              baseMaterial: mat,
            });
          }
        }
      });

      const primaryEntry = entries[0];
      const mats: THREE.MeshStandardMaterial[] = [];
      const unis: ScreenShaderUniforms[] = [];

      for (let i = 0; i < 4; i++) {
        if (primaryEntry) {
          const created = createRobotScreenMaterial(
            primaryEntry.baseMaterial,
            i,
            primaryEntry.matrix,
          );
          mats.push(created.material);
          unis.push(created.uniforms);
        }
      }

      return {
        bounds: { size: boxSize } satisfies ModelBounds,
        meshEntries: entries,
        robotMaterials: mats,
        materialUniforms: unis,
      };
    }, [scene]);

  useEffect(() => {
    uniformsRef.current = materialUniforms;

    let cancelled = false;
    const loadedTextures: THREE.Texture[] = [];
    const loader = new THREE.TextureLoader();
    const maxAnisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());

    Object.entries(SCREEN_TEXTURES).forEach(([idxStr, entry]) => {
      const idx = Number(idxStr);
      loader.load(entry.path, (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = maxAnisotropy;
        tex.needsUpdate = true;
        loadedTextures.push(tex);

        const uni = materialUniforms[idx];
        if (uni) {
          uni.uScreenTex.value = tex;
          uni.uHasScreenTex.value = 1;
        }
      });
    });

    return () => {
      cancelled = true;
      uniformsRef.current = [];
      for (const tex of loadedTextures) {
        tex.dispose();
      }
      for (const mat of robotMaterials) {
        mat.dispose();
      }
    };
  }, [gl, robotMaterials, materialUniforms]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mediaQuery.matches;

    const onMediaChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      if (!activeRef.current || !isDesktopStage()) return;
      const nx = THREE.MathUtils.clamp(
        (clientX / Math.max(1, window.innerWidth)) * 2 - 1,
        -1,
        1,
      );
      const ny = THREE.MathUtils.clamp(
        (clientY / Math.max(1, window.innerHeight)) * 2 - 1,
        -1,
        1,
      );
      pointerTargetRef.current = { x: nx, y: ny };
    };

    const onPointerMove = (e: PointerEvent) => {
      // Ignore pure touch drags on non-hover devices so mobile scrolling isn't tugged
      if (e.pointerType === "touch") return;
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onMouseMove = (e: MouseEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const resetPointer = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
    };

    const markLayoutDirty = () => {
      layoutDirtyRef.current = true;
    };

    mediaQuery.addEventListener("change", onMediaChange);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", resetPointer);
    window.addEventListener("blur", resetPointer);
    window.addEventListener("resize", markLayoutDirty, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && stageRef.current) {
      resizeObserver = new ResizeObserver(markLayoutDirty);
      resizeObserver.observe(stageRef.current);
    }

    return () => {
      mediaQuery.removeEventListener("change", onMediaChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", resetPointer);
      window.removeEventListener("blur", resetPointer);
      window.removeEventListener("resize", markLayoutDirty);
      resizeObserver?.disconnect();
    };
  }, [stageRef]);

  useEffect(() => {
    cachedAnchorsRef.current = null;
    layoutDirtyRef.current = true;
    if (!readyNotifiedRef.current) {
      readyNotifiedRef.current = true;
      onReady?.();
    }
  }, [onReady]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { camera, size } = state;
    if (size.width <= 0 || size.height <= 0) return;

    const prevAnchors = cachedAnchorsRef.current;
    const isDesktop = isDesktopStage();
    let anchorsJustMeasured = false;

    // Measure static layout anchors only on mount / resize / breakpoint flip — zero scroll-time DOM reads
    if (
      layoutDirtyRef.current ||
      !prevAnchors ||
      prevAnchors.isDesktop !== isDesktop ||
      prevAnchors.width !== size.width ||
      prevAnchors.height !== size.height
    ) {
      const stageEl = stageRef.current;
      const showcaseEl = showcaseAnchorRef.current;
      const heroEl = isDesktop
        ? heroDesktopAnchorRef.current
        : heroMobileAnchorRef.current;

      if (!stageEl || !heroEl || !showcaseEl) return;

      const stageRect = stageEl.getBoundingClientRect();
      const heroRect = heroEl.getBoundingClientRect();
      const showcaseRect = showcaseEl.getBoundingClientRect();

      if (
        heroRect.width <= 0 ||
        heroRect.height <= 0 ||
        showcaseRect.width <= 0 ||
        showcaseRect.height <= 0
      ) {
        return;
      }

      const heroRectObj: AnchorRect = {
        left: heroRect.left - stageRect.left,
        top: heroRect.top - stageRect.top,
        width: heroRect.width,
        height: heroRect.height,
      };
      const showcaseRectObj: AnchorRect = {
        left: showcaseRect.left - stageRect.left,
        top: showcaseRect.top - stageRect.top,
        width: showcaseRect.width,
        height: showcaseRect.height,
      };
      const startPose = isDesktop ? HERO_DESKTOP_POSE : HERO_MOBILE_POSE;

      cachedAnchorsRef.current = {
        width: size.width,
        height: size.height,
        isDesktop,
        hero: heroRectObj,
        showcase: showcaseRectObj,
        heroFraming: computePoseFraming(heroRectObj, startPose, bounds.size),
        showcaseFraming: computePoseFraming(
          showcaseRectObj,
          SHOWCASE_POSE,
          bounds.size,
        ),
      };
      layoutDirtyRef.current = false;
      anchorsJustMeasured = true;
    }

    const anchors = cachedAnchorsRef.current;
    if (!anchors) return;

    const sp = stepCascadeDamper(
      targetProgressRef.current,
      leadProgressRef,
      smoothProgressRef,
      dt,
      reducedMotionRef.current,
    );

    // Drive Hero + Section 2 DOM layers in the exact same frame as WebGL
    if (
      onProgressFrame &&
      (lastReportedPRef.current === null ||
        Math.abs(sp - lastReportedPRef.current) > 1e-5 ||
        anchorsJustMeasured)
    ) {
      lastReportedPRef.current = sp;
      onProgressFrame(sp, reducedMotionRef.current);
    }

    const h = smootherstep(span(sp, 0.01, HANDOFF_END));
    const handoffArc = reducedMotionRef.current ? 0 : Math.sin(h * Math.PI);
    const {
      curved: ssCurved,
      phase: ssPhase,
      index: ssIdx,
    } = getShowcaseStageProgress(sp);
    const orbitArc =
      reducedMotionRef.current || ssIdx >= 3 ? 0 : Math.sin(ssPhase * Math.PI);

    // Animate screen shader uniforms across Hero and visible showcase monitors
    if (!reducedMotionRef.current) {
      timeRef.current += dt;
    }
    const unis = uniformsRef.current;
    for (let i = 0; i < unis.length; i++) {
      unis[i].uTime.value = timeRef.current;
      unis[i].uScreenMix.value = 1;
    }

    const startPose = anchors.isDesktop ? HERO_DESKTOP_POSE : HERO_MOBILE_POSE;
    const heroRotY =
      THREE.MathUtils.lerp(startPose.rotationY, SHOWCASE_POSE.rotationY, h) +
      handoffArc * 0.14;
    const poseRotX =
      THREE.MathUtils.lerp(startPose.rotationX, SHOWCASE_POSE.rotationX, h) -
      handoffArc * 0.04;
    const fov = THREE.MathUtils.lerp(startPose.fov, SHOWCASE_POSE.fov, h);
    const horizontalBias = THREE.MathUtils.lerp(
      startPose.horizontalBias,
      SHOWCASE_POSE.horizontalBias,
      h,
    );

    const rectW = THREE.MathUtils.lerp(
      anchors.hero.width,
      anchors.showcase.width,
      h,
    );
    const rectH = THREE.MathUtils.lerp(
      anchors.hero.height,
      anchors.showcase.height,
      h,
    );
    const baseRadius = THREE.MathUtils.lerp(
      anchors.heroFraming.radius,
      anchors.showcaseFraming.radius,
      h,
    );
    const baseCamY = THREE.MathUtils.lerp(
      anchors.heroFraming.camY,
      anchors.showcaseFraming.camY,
      h,
    );
    const radius = baseRadius + handoffArc * 0.45 + orbitArc * 0.3;

    const lastCam = lastCamStateRef.current;
    const cameraChanged =
      anchorsJustMeasured ||
      Math.abs(lastCam.h - h) > 1e-5 ||
      Math.abs(lastCam.ss - ssCurved) > 1e-5 ||
      lastCam.w !== size.width ||
      lastCam.hPx !== size.height;

    if (cameraChanged) {
      lastCam.h = h;
      lastCam.ss = ssCurved;
      lastCam.w = size.width;
      lastCam.hPx = size.height;

      const relLeft = THREE.MathUtils.lerp(
        anchors.hero.left,
        anchors.showcase.left,
        h,
      );
      const relTop = THREE.MathUtils.lerp(
        anchors.hero.top,
        anchors.showcase.top,
        h,
      );

      const camY = baseCamY;
      const camX = horizontalBias * bounds.size.x;

      if (ringCenterRef.current) {
        ringCenterRef.current.position.set(0, 0, radius);
      }

      const yaw = -ssCurved * (Math.PI / 2);
      const lookX = camX + radius * Math.sin(-yaw);
      const lookZ = radius - radius * Math.cos(-yaw);

      if (lightRigRef.current) {
        lightRigRef.current.position.set(0, 0, radius);
        lightRigRef.current.rotation.y = yaw;
      }

      const persp = camera as THREE.PerspectiveCamera;
      persp.fov = fov;
      persp.position.set(camX, camY, radius);
      persp.lookAt(lookX, camY, lookZ);
      if (orbitArc > 0.0001) {
        persp.rotateZ(orbitArc * 0.022);
      }
      persp.setViewOffset(
        rectW,
        rectH,
        -relLeft,
        -relTop,
        size.width,
        size.height,
      );
    }

    // Desktop-only cursor parallax (disabled on mobile & tablet < 1024px)
    if (anchors.isDesktop) {
      const parallaxStep = 1 - Math.pow(1 - 0.12, dt * 60);
      pointerSmoothRef.current.x +=
        (pointerTargetRef.current.x - pointerSmoothRef.current.x) *
        parallaxStep;
      pointerSmoothRef.current.y +=
        (pointerTargetRef.current.y - pointerSmoothRef.current.y) *
        parallaxStep;
    } else {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
      pointerSmoothRef.current.x = 0;
      pointerSmoothRef.current.y = 0;
    }

    const px = pointerSmoothRef.current.x;
    const py = pointerSmoothRef.current.y;
    // Strong interactive response in Section 1, bold yet readable response in Section 2
    const parallaxScale = THREE.MathUtils.lerp(1, 0.78, h);

    for (let i = 0; i < 4; i++) {
      const grp = robotGroupsRef.current[i];
      if (!grp) continue;

      const isVisible = h <= 0.92 ? i === 0 : Math.abs(i - ssCurved) < 0.96;
      grp.visible = isVisible;
      if (!isVisible) continue;

      grp.position.set(
        px * 0.095 * parallaxScale,
        -py * 0.052 * parallaxScale,
        -radius,
      );
      grp.rotation.y =
        (i === 0 ? heroRotY : SHOWCASE_POSE.rotationY) +
        px * 0.36 * parallaxScale;
      grp.rotation.x = poseRotX + py * 0.17 * parallaxScale;
      grp.rotation.z = -px * 0.045 * parallaxScale;
    }
  });

  const primaryEntry = meshEntries[0];
  if (!primaryEntry) return null;

  return (
    <>
      {/* Neutral symmetric & yaw-locked studio lighting */}
      <group ref={lightRigRef}>
        <ambientLight intensity={0.6} color="#ffffff" />
        <pointLight position={[2.2, 2.4, 1.6]} intensity={24} color="#ffffff" />
        <pointLight
          position={[-2.4, 1.6, 1.0]}
          intensity={14}
          color="#f4f4f6"
        />
        <pointLight position={[0, 1.2, -2.2]} intensity={10} color="#ffffff" />
      </group>

      <group ref={ringCenterRef}>
        {RING_ANGLES.map((angle, i) => (
          <group key={i} rotation={[0, angle, 0]}>
            <group
              ref={(el) => {
                robotGroupsRef.current[i] = el;
              }}
              visible={i === 0}
              rotation={[
                i === 0 ? HERO_DESKTOP_POSE.rotationX : SHOWCASE_POSE.rotationX,
                i === 0 ? HERO_DESKTOP_POSE.rotationY : SHOWCASE_POSE.rotationY,
                0,
              ]}
            >
              <mesh
                geometry={primaryEntry.geometry}
                material={robotMaterials[i]}
                matrixAutoUpdate={false}
                matrix={primaryEntry.matrix}
              />
            </group>
          </group>
        ))}
      </group>
    </>
  );
}

useGLTF.preload(MODEL_PATH, DRACO_PATH);

export default function RobotScene(props: RobotSceneProps) {
  const [isDocumentVisible, setIsDocumentVisible] = useState(() =>
    typeof document === "undefined" ? true : !document.hidden,
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibilityChange = () => {
      setIsDocumentVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  const contextLostCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      contextLostCleanupRef.current?.();
      contextLostCleanupRef.current = null;
    };
  }, []);

  const isActive = (props.active ?? true) && isDocumentVisible;

  return (
    <div
      className={`pointer-events-none ${props.className ?? "h-full w-full"}`}
      style={{ visibility: isActive ? "visible" : "hidden" }}
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop={isActive ? "always" : "never"}
        camera={{ position: [0, 0.04, 1.45], fov: 35, near: 0.1, far: 50 }}
        style={{ pointerEvents: "none" }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "default",
          preserveDrawingBuffer: false,
        }}
        onCreated={({ gl }) => {
          const domElement = gl.domElement;
          const onContextLost = (e: Event) => {
            e.preventDefault();
          };
          domElement.addEventListener("webglcontextlost", onContextLost, false);
          contextLostCleanupRef.current?.();
          contextLostCleanupRef.current = () => {
            domElement.removeEventListener(
              "webglcontextlost",
              onContextLost,
              false,
            );
          };
        }}
      >
        {/* Neutral symmetric studio reflections */}
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#ffffff"
            position={[0, 5, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[8, 8, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#f4f4f6"
            position={[4, 1, 0]}
            scale={[5, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#f4f4f6"
            position={[-4, 1, 0]}
            scale={[5, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#f4f4f6"
            position={[0, 1, 4]}
            scale={[5, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#f4f4f6"
            position={[0, 1, -4]}
            scale={[5, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.6}
            color="#e4e4e7"
            position={[0, -4, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[8, 8, 1]}
          />
        </Environment>

        <Suspense fallback={null}>
          <ScrollRobotRig {...props} active={isActive} />
          <Preload all />
        </Suspense>
      </Canvas>
    </div>
  );
}
