"use client";

import { useEffect, useRef } from "react";
import {
  clamp,
  NAV_HEIGHT,
  smootherstep,
  span,
  stepCascadeDamper,
} from "./heroShowcaseTimeline";
import { subscribeLenisScroll } from "./SmoothScroll";

type TierKey = "desktop" | "tablet" | "mobile";

interface TimelinePhase {
  number: string;
  title: string;
  description: string;
  align: "left" | "right";
  topPercent: string;
  xPercent: string;
  yPercent: string;
  pathFraction: number;
}

interface PathSample {
  x: number;
  y: number;
  monoY: number;
  len: number;
}

interface RouteGeometry {
  samples: PathSample[];
  totalLength: number;
}

interface StrokeSpec {
  outerHalo: number;
  midHalo: number;
  understroke: number;
  core: number;
  sparkRadius: number;
  dashWidth: number;
  dashArray: string;
}

interface TierConfig {
  key: TierKey;
  width: number;
  height: number;
  routeStartY: number;
  anchorRatio: number;
  path: string;
  geometry: RouteGeometry;
  stroke: StrokeSpec;
  phases: TimelinePhase[];
}

interface PhaseDomRefs {
  badge: HTMLDivElement | null;
  glow: HTMLSpanElement | null;
  num: HTMLSpanElement | null;
  line: HTMLDivElement | null;
  content: HTMLDivElement | null;
}

interface StageDomRefs {
  sticky: HTMLDivElement | null;
  bgStage: HTMLDivElement | null;
  fgStage: HTMLDivElement | null;
  canvas: HTMLCanvasElement | null;
  counter: HTMLSpanElement | null;
  phases: PhaseDomRefs[];
}

const PHASE_COPY = [
  {
    number: "01",
    title: "Discovery & Strategy",
    description:
      "Define business goals, target audience, and key performance metrics. We audit existing assets, map out the site architecture (sitemap), and lock in the technical stack and project scope.",
    align: "left" as const,
  },
  {
    number: "02",
    title: "Wireframing & UX Architecture",
    description:
      "Create low-fidelity blueprints for core pages to establish user flows, content hierarchy, and conversion paths before visual styling begins. Client approves the structural layout here.",
    align: "right" as const,
  },
  {
    number: "03",
    title: "UI Design & Visual Identity",
    description:
      "Apply brand typography, color systems, and interactive components to the approved wireframes. You receive high-fidelity desktop and mobile mockups for review and sign-off.",
    align: "left" as const,
  },
  {
    number: "04",
    title: "Development & Integration",
    description:
      "Build the responsive frontend, configure the CMS or backend architecture, and connect third-party tools (CRM, analytics, payment gateways). Progress is shared via a private staging link.",
    align: "right" as const,
  },
  {
    number: "05",
    title: "QA Testing & Optimization",
    description:
      "Run cross-browser and mobile device testing, verify forms and integrations, optimize page load speeds, and complete technical SEO checks (metadata, redirects, indexing).",
    align: "left" as const,
  },
  {
    number: "06",
    title: "Launch & Handover",
    description:
      "Deploy the site to the live domain, configure SSL and backups, and conduct a team training session so your staff can manage content confidently. Post-launch monitoring begins immediately.",
    align: "right" as const,
  },
];

// Desktop (1440 x 2585) — kept 100% identical to the approved desktop build
const DESKTOP_ROUTE_PATH =
  "M0 502C132 518 390 504 390 590C390 661 275 650 220 705C181 744 155 775 111 762C65 748 72 684 111 668C149 652 184 677 220 719C286 796 486 778 716 833C887 874 1050 889 1050 960C1050 1033 1210 1021 1210 1111C1210 1200 916 1179 710 1212C510 1244 390 1261 390 1330C390 1400 225 1381 225 1478C225 1559 512 1540 727 1586C924 1629 1050 1629 1050 1700C1050 1755 1142 1754 1192 1800C1232 1837 1266 1878 1311 1864C1356 1850 1357 1788 1315 1769C1271 1749 1232 1774 1196 1818C1130 1897 948 1916 724 1945C517 1972 390 2003 390 2070C390 2147 205 2130 205 2223C205 2307 525 2285 729 2332C899 2371 1050 2373 1050 2440C1050 2497 1240 2527 1440 2531";

// Tablet / Medium (900 x 2740) — mirrors desktop S-bends and both teardrop loops
const TABLET_ROUTE_PATH =
  "M0 490C80 502 176 498 176 585C176 664 118 662 96 716C76 764 56 792 34 776C12 760 16 704 42 690C70 675 94 700 120 742C168 818 330 818 468 852C602 885 724 912 724 995C724 1082 838 1086 838 1192C838 1296 632 1262 456 1286C294 1308 176 1326 176 1405C176 1492 62 1498 62 1604C62 1708 268 1672 444 1696C606 1718 724 1736 724 1815C724 1894 782 1892 804 1946C824 1994 844 2022 866 2006C888 1990 884 1934 858 1920C830 1905 806 1930 780 1972C732 2048 570 2048 432 2082C298 2115 176 2142 176 2225C176 2314 60 2318 60 2426C60 2530 272 2492 448 2516C608 2538 724 2556 724 2635C724 2692 812 2716 900 2720";

// Mobile / Small (390 x 2820) — mirrors desktop S-bends and both teardrop loops
const MOBILE_ROUTE_PATH =
  "M0 442C22 450 44 452 44 520C44 590 66 646 54 686C46 712 28 730 14 714C2 700 4 662 22 652C40 642 62 664 78 696C108 756 178 758 242 794C308 831 346 858 346 940C346 1030 374 1068 370 1138C366 1210 278 1196 196 1226C114 1256 44 1280 44 1360C44 1450 16 1488 20 1558C24 1630 112 1616 194 1646C276 1676 346 1700 346 1780C346 1850 324 1906 336 1946C344 1972 362 1990 376 1974C388 1960 386 1922 368 1912C350 1902 328 1924 312 1956C282 2016 212 2018 148 2054C82 2091 44 2118 44 2200C44 2290 16 2328 20 2398C24 2470 112 2456 194 2486C276 2516 346 2540 346 2620C346 2682 368 2704 390 2710";

function buildRouteSamples(pathData: string): RouteGeometry {
  const nums = pathData.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  if (nums.length < 8) return { samples: [], totalLength: 0 };

  let x0 = nums[0];
  let y0 = nums[1];
  let total = 0;
  let maxY = y0;
  const samples: PathSample[] = [{ x: x0, y: y0, monoY: maxY, len: 0 }];
  const stepsPerCurve = 48;

  for (let i = 2; i + 5 < nums.length; i += 6) {
    const cx1 = nums[i];
    const cy1 = nums[i + 1];
    const cx2 = nums[i + 2];
    const cy2 = nums[i + 3];
    const x3 = nums[i + 4];
    const y3 = nums[i + 5];

    let prevX = x0;
    let prevY = y0;

    for (let k = 1; k <= stepsPerCurve; k++) {
      const t = k / stepsPerCurve;
      const u = 1 - t;
      const uu = u * u;
      const tt = t * t;
      const x =
        uu * u * x0 + 3 * uu * t * cx1 + 3 * u * tt * cx2 + tt * t * x3;
      const y =
        uu * u * y0 + 3 * uu * t * cy1 + 3 * u * tt * cy2 + tt * t * y3;
      total += Math.hypot(x - prevX, y - prevY);
      if (y > maxY) maxY = y;
      samples.push({ x, y, monoY: maxY, len: total });
      prevX = x;
      prevY = y;
    }

    x0 = x3;
    y0 = y3;
  }

  return { samples, totalLength: total };
}

function buildPhases(
  topPercents: string[],
  xPercents: string[],
  yPercents: string[],
  pathFractions: number[],
): TimelinePhase[] {
  return PHASE_COPY.map((item, idx) => ({
    ...item,
    topPercent: topPercents[idx],
    xPercent: xPercents[idx],
    yPercent: yPercents[idx],
    pathFraction: pathFractions[idx],
  }));
}

const DESKTOP_CONFIG: TierConfig = {
  key: "desktop",
  width: 1440,
  height: 2585,
  routeStartY: 502,
  anchorRatio: 0.56,
  path: DESKTOP_ROUTE_PATH,
  geometry: buildRouteSamples(DESKTOP_ROUTE_PATH),
  stroke: {
    outerHalo: 36,
    midHalo: 22,
    understroke: 13,
    core: 6,
    sparkRadius: 22,
    dashWidth: 5,
    dashArray: "15 12",
  },
  phases: buildPhases(
    ["21.354%", "35.667%", "49.981%", "64.294%", "78.607%", "92.921%"],
    ["27.083%", "72.917%", "27.083%", "72.917%", "27.083%", "72.917%"],
    ["22.824%", "37.137%", "51.451%", "65.764%", "80.077%", "94.391%"],
    [0.0583, 0.2648, 0.421, 0.5777, 0.7807, 0.9422],
  ),
};

const TABLET_CONFIG: TierConfig = {
  key: "tablet",
  width: 900,
  height: 2740,
  routeStartY: 490,
  anchorRatio: 0.52,
  path: TABLET_ROUTE_PATH,
  geometry: buildRouteSamples(TABLET_ROUTE_PATH),
  stroke: {
    outerHalo: 28,
    midHalo: 17,
    understroke: 10,
    core: 4.6,
    sparkRadius: 17,
    dashWidth: 4,
    dashArray: "12 10",
  },
  phases: buildPhases(
    ["21.350%", "36.314%", "51.277%", "66.241%", "81.204%", "96.168%"],
    ["19.556%", "80.444%", "19.556%", "80.444%", "19.556%", "80.444%"],
    ["21.350%", "36.314%", "51.277%", "66.241%", "81.204%", "96.168%"],
    [0.0393, 0.2407, 0.4138, 0.5871, 0.7885, 0.9626],
  ),
};

const MOBILE_CONFIG: TierConfig = {
  key: "mobile",
  width: 390,
  height: 2820,
  routeStartY: 442,
  anchorRatio: 0.5,
  path: MOBILE_ROUTE_PATH,
  geometry: buildRouteSamples(MOBILE_ROUTE_PATH),
  stroke: {
    outerHalo: 18,
    midHalo: 11,
    understroke: 6.5,
    core: 3,
    sparkRadius: 12,
    dashWidth: 2.5,
    dashArray: "8 7",
  },
  phases: buildPhases(
    ["18.440%", "33.333%", "48.227%", "63.121%", "78.014%", "92.908%"],
    ["11.282%", "88.718%", "11.282%", "88.718%", "11.282%", "88.718%"],
    ["18.440%", "33.333%", "48.227%", "63.121%", "78.014%", "92.908%"],
    [0.0274, 0.238, 0.4119, 0.5857, 0.7963, 0.9702],
  ),
};

const TIER_CONFIGS: Record<TierKey, TierConfig> = {
  desktop: DESKTOP_CONFIG,
  tablet: TABLET_CONFIG,
  mobile: MOBILE_CONFIG,
};

function getActiveTierKey(): TierKey {
  if (typeof window === "undefined") return "desktop";
  if (window.matchMedia("(min-width: 1280px)").matches) return "desktop";
  if (window.matchMedia("(min-width: 640px)").matches) return "tablet";
  return "mobile";
}

function findTipPointAtLength(
  geometry: RouteGeometry,
  startY: number,
  targetLen: number,
): {
  index: number;
  x: number;
  y: number;
  monoY: number;
  t: number;
} {
  const samples = geometry.samples;
  if (samples.length === 0) {
    return { index: 0, x: 0, y: startY, monoY: startY, t: 0 };
  }
  if (targetLen <= 0) {
    const s = samples[0];
    return { index: 0, x: s.x, y: s.y, monoY: s.monoY, t: 0 };
  }

  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].len < targetLen) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  const idx = Math.max(1, lo);
  const prev = samples[idx - 1];
  const curr = samples[idx];
  const segLen = curr.len - prev.len;
  const t = segLen > 0 ? clamp((targetLen - prev.len) / segLen) : 0;

  return {
    index: idx,
    x: prev.x + (curr.x - prev.x) * t,
    y: prev.y + (curr.y - prev.y) * t,
    monoY: prev.monoY + (curr.monoY - prev.monoY) * t,
    t,
  };
}

function applyPhaseActiveState(refs: PhaseDomRefs | undefined, isActive: boolean) {
  if (!refs) return;
  const val = isActive ? "true" : "false";
  if (refs.badge) refs.badge.dataset.active = val;
  if (refs.glow) refs.glow.style.opacity = isActive ? "1" : "0";
  if (refs.num) refs.num.dataset.active = val;
  if (refs.line) refs.line.dataset.active = val;
}

function createEmptyStageRefs(): StageDomRefs {
  return {
    sticky: null,
    bgStage: null,
    fgStage: null,
    canvas: null,
    counter: null,
    phases: [],
  };
}

export default function TimelineSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stagesRef = useRef<Record<TierKey, StageDomRefs>>({
    desktop: createEmptyStageRefs(),
    tablet: createEmptyStageRefs(),
    mobile: createEmptyStageRefs(),
  });

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || typeof window === "undefined") return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const xlQuery = window.matchMedia("(min-width: 1280px)");
    const smQuery = window.matchMedia("(min-width: 640px)");

    let reducedMotion = reducedMotionQuery.matches;
    let activeTier: TierKey = getActiveTierKey();

    // Single 2-stage critically-damped target for the active sticky stage
    let targetP = 0;
    const leadRef = { current: 0 };
    const smoothRef = { current: 0 };
    let lastRenderedP = -1;
    let activeCount = -1;

    // Cached layout metrics (refreshed on mount/resize/tier change, never inside RAF)
    let stickyW = 0;
    let stickyH = 0;
    let stageHeight = 0;
    let cachedCanvasW = 0;
    let cachedCanvasH = 0;
    let cachedDpr = 1;
    let cachedCanvasTier: TierKey | null = null;

    let isIntersecting = true;
    let rafId = 0;
    let lastTime = performance.now();

    const measureMetrics = () => {
      const stage = stagesRef.current[activeTier];
      if (stage.sticky && stage.fgStage) {
        stickyW = stage.sticky.clientWidth;
        stickyH = stage.sticky.clientHeight;
        stageHeight = stage.fgStage.offsetHeight;
      } else {
        stickyW = 0;
        stickyH = 0;
        stageHeight = 0;
      }
    };

    const readScrollTarget = () => {
      const sectionRect = sectionEl.getBoundingClientRect();
      if (stickyH > 0) {
        const scrollTravel = Math.max(1, sectionRect.height - stickyH);
        targetP = clamp((NAV_HEIGHT - sectionRect.top) / scrollTravel);
      }

      if (!isIntersecting || reducedMotion) {
        leadRef.current = targetP;
        smoothRef.current = targetP;
      }
    };

    const drawCanvas = (
      config: TierConfig,
      canvas: HTMLCanvasElement | null,
      traceProgress: number,
      cameraY: number,
    ) => {
      if (!canvas || stickyW <= 0 || stickyH <= 0) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.max(1, Math.round(stickyW * dpr));
      const targetH = Math.max(1, Math.round(stickyH * dpr));

      if (
        cachedCanvasTier !== config.key ||
        cachedCanvasW !== targetW ||
        cachedCanvasH !== targetH ||
        cachedDpr !== dpr
      ) {
        canvas.width = targetW;
        canvas.height = targetH;
        cachedCanvasW = targetW;
        cachedCanvasH = targetH;
        cachedDpr = dpr;
        cachedCanvasTier = config.key;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, stickyW, stickyH);

      const clamped = clamp(traceProgress);
      const samples = config.geometry.samples;
      if (clamped <= 0.0004 || samples.length < 2) return;

      const scale = stickyW / config.width;
      const targetLen = clamped * config.geometry.totalLength;
      const tip = findTipPointAtLength(
        config.geometry,
        config.routeStartY,
        targetLen,
      );

      ctx.save();
      ctx.translate(0, cameraY);
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.moveTo(samples[0].x, samples[0].y);

      for (let i = 1; i < tip.index; i++) {
        ctx.lineTo(samples[i].x, samples[i].y);
      }
      ctx.lineTo(tip.x, tip.y);

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Soft feathered outer halo + understroke + crisp neon core
      ctx.lineWidth = config.stroke.outerHalo;
      ctx.strokeStyle = "rgba(255, 85, 0, 0.06)";
      ctx.stroke();

      ctx.lineWidth = config.stroke.midHalo;
      ctx.strokeStyle = "rgba(255, 85, 0, 0.13)";
      ctx.stroke();

      ctx.lineWidth = config.stroke.understroke;
      ctx.strokeStyle = "rgba(255, 85, 0, 0.30)";
      ctx.stroke();

      ctx.lineWidth = config.stroke.core;
      ctx.strokeStyle = "#FF5500";
      ctx.stroke();

      // Soft leading spark dot so eye tracks the liquid curve smoothly
      if (clamped > 0.002 && clamped < 0.998) {
        const sr = config.stroke.sparkRadius;
        const glowGrad = ctx.createRadialGradient(
          tip.x,
          tip.y,
          Math.max(1, sr * 0.09),
          tip.x,
          tip.y,
          sr,
        );
        glowGrad.addColorStop(0, "rgba(255, 220, 180, 0.95)");
        glowGrad.addColorStop(0.3, "rgba(255, 85, 0, 0.65)");
        glowGrad.addColorStop(1, "rgba(255, 85, 0, 0)");
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const renderActiveStage = (p: number) => {
      const config = TIER_CONFIGS[activeTier];
      const stage = stagesRef.current[activeTier];
      if (!stage.fgStage || !stage.bgStage || stickyW <= 0 || stickyH <= 0) {
        return;
      }

      // Calm breathing hold at end so 06 / 06 rests before Services arrives
      const traceProgress = clamp(p / 0.92);
      const scale = stickyW / config.width;
      const maxCameraY = Math.min(0, -(stageHeight - stickyH));

      const tip = findTipPointAtLength(
        config.geometry,
        config.routeStartY,
        traceProgress * config.geometry.totalLength,
      );
      const anchorScreenY = Math.max(
        stickyH * config.anchorRatio,
        config.routeStartY * scale,
      );
      const rawCameraY = -(tip.monoY * scale - anchorScreenY);
      const cameraY = Math.max(maxCameraY, Math.min(0, rawCameraY));

      const transform = `translate3d(0, ${cameraY.toFixed(2)}px, 0)`;
      stage.bgStage.style.transform = transform;
      stage.fgStage.style.transform = transform;

      drawCanvas(config, stage.canvas, traceProgress, cameraY);

      let count = 0;
      for (let i = 0; i < config.phases.length; i++) {
        const pf = config.phases[i].pathFraction;
        const isActivePhase = traceProgress >= pf - 0.006;
        if (isActivePhase) count = i + 1;

        const refs = stage.phases[i];
        if (refs?.content) {
          const reveal = smootherstep(span(traceProgress, pf - 0.065, pf + 0.01));
          const opacity = 0.22 + 0.78 * reveal;
          const yShift = reducedMotion
            ? 0
            : (1 - reveal) * (activeTier === "mobile" ? 12 : 18);
          refs.content.style.opacity = opacity.toFixed(4);
          refs.content.style.transform = `translate3d(0, ${yShift.toFixed(2)}px, 0)`;
        }
      }

      if (count !== activeCount) {
        activeCount = count;
        for (let i = 0; i < config.phases.length; i++) {
          applyPhaseActiveState(stage.phases[i], i < count);
        }
        if (stage.counter) {
          stage.counter.textContent = `${String(count).padStart(2, "0")} / 06`;
          stage.counter.dataset.active = count > 0 ? "true" : "false";
        }
      }
    };

    const syncAndRender = (snap = false) => {
      const nextTier = getActiveTierKey();
      if (nextTier !== activeTier) {
        activeTier = nextTier;
        activeCount = -1;
        cachedCanvasTier = null;
      }
      measureMetrics();
      readScrollTarget();
      if (snap) {
        leadRef.current = targetP;
        smoothRef.current = targetP;
      }
      lastRenderedP = -1;
      renderActiveStage(smoothRef.current);
    };

    const loop = (now: number) => {
      if (!isIntersecting) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const p = stepCascadeDamper(
        targetP,
        leadRef,
        smoothRef,
        dt,
        reducedMotion,
      );
      if (Math.abs(p - lastRenderedP) > 1e-5) {
        lastRenderedP = p;
        renderActiveStage(p);
      }

      rafId = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!rafId && isIntersecting) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      syncAndRender(true);
    };

    const onBreakpointChange = () => {
      syncAndRender(true);
    };

    const onResize = () => {
      syncAndRender(false);
    };

    syncAndRender(true);

    const resizeObs =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    for (const key of ["desktop", "tablet", "mobile"] as const) {
      const stage = stagesRef.current[key];
      if (stage.sticky) resizeObs?.observe(stage.sticky);
      if (stage.fgStage) resizeObs?.observe(stage.fgStage);
    }

    reducedMotionQuery.addEventListener("change", onReducedMotionChange);
    xlQuery.addEventListener("change", onBreakpointChange);
    smQuery.addEventListener("change", onBreakpointChange);

    const unsubscribeLenis = subscribeLenisScroll(readScrollTarget);
    window.addEventListener("scroll", readScrollTarget, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          isIntersecting = entry.isIntersecting;
          if (isIntersecting) {
            syncAndRender(false);
            startLoop();
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { rootMargin: "350px 0px" },
      );
      observer.observe(sectionEl);
    }

    startLoop();

    return () => {
      reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
      xlQuery.removeEventListener("change", onBreakpointChange);
      smQuery.removeEventListener("change", onBreakpointChange);
      if (rafId) cancelAnimationFrame(rafId);
      unsubscribeLenis();
      observer?.disconnect();
      resizeObs?.disconnect();
      window.removeEventListener("scroll", readScrollTarget);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const setPhaseRef = <K extends keyof PhaseDomRefs>(
    tier: TierKey,
    index: number,
    key: K,
    el: PhaseDomRefs[K],
  ) => {
    const phases = stagesRef.current[tier].phases;
    if (!phases[index]) {
      phases[index] = {
        badge: null,
        glow: null,
        num: null,
        line: null,
        content: null,
      };
    }
    phases[index][key] = el;
  };

  return (
    <section
      id="strategy"
      ref={sectionRef}
      className="relative h-[540dvh] min-h-[3600px] w-full overflow-x-clip bg-[#0b0b0b] sm:h-[580dvh] sm:min-h-[3800px] xl:h-[640dvh] xl:min-h-[4600px]"
    >
      {/* Desktop Sticky Pinned Curved Timeline (≥ 1280px) — unchanged */}
      <div className="relative hidden h-full xl:block">
        <div className="sticky top-[64px] h-[calc(100dvh-64px)] w-full overflow-hidden">
          <div
            ref={(el) => {
              stagesRef.current.desktop.sticky = el;
            }}
            className="relative mx-auto h-full w-full max-w-[1440px]"
          >
            {/* Layer 0: Background Glows + Inactive Dashed Gray Track */}
            <div
              ref={(el) => {
                stagesRef.current.desktop.bgStage = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-0 will-change-transform"
            >
              <div
                className="pointer-events-none absolute left-[20px] top-[534px] h-[728px] w-[728px]"
                style={{
                  background:
                    "radial-gradient(circle, rgba(255,85,0,0.12) 0%, rgba(255,85,0,0) 68%)",
                }}
              />
              <div
                className="pointer-events-none absolute left-[690px] top-[1731px] h-[728px] w-[728px]"
                style={{
                  background:
                    "radial-gradient(circle, rgba(255,85,0,0.12) 0%, rgba(255,85,0,0) 68%)",
                }}
              />
              <div className="relative aspect-[1440/2585] w-full">
                <svg
                  viewBox={`0 0 ${DESKTOP_CONFIG.width} ${DESKTOP_CONFIG.height}`}
                  fill="none"
                  className="block h-full w-full select-none"
                >
                  <path
                    d={DESKTOP_CONFIG.path}
                    stroke="#a1a1aa"
                    strokeOpacity={0.58}
                    strokeWidth={DESKTOP_CONFIG.stroke.dashWidth}
                    strokeDasharray={DESKTOP_CONFIG.stroke.dashArray}
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* Layer 1: Viewport-sized Canvas tracing glowing orange curve */}
            <canvas
              ref={(el) => {
                stagesRef.current.desktop.canvas = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            />

            {/* Layer 2: Header, Milestone Discs & Copy, Footer */}
            <div
              ref={(el) => {
                stagesRef.current.desktop.fgStage = el;
              }}
              className="relative z-20 w-full will-change-transform"
            >
              <div className="relative aspect-[1440/2585] w-full">
                {/* Timeline Introduction */}
                <div className="absolute left-[6.667%] right-[6.667%] top-[68px]">
                  <div className="flex items-center gap-[15px]">
                    <span className="h-[2px] w-6 bg-[#d4ff00]" />
                    <span className="font-mono text-[15px] leading-[20px] tracking-[1.7px] text-[#d4ff00]">
                      WEBSITE PROJECT TIMELINE
                    </span>
                  </div>

                  <div className="mt-[27px] flex items-end justify-between gap-12">
                    <h2 className="font-display text-[112px] leading-[112px] tracking-[-0.01em] uppercase">
                      <span className="block text-white">FROM IDEA</span>
                      <span className="block text-[#d4ff00]">TO LAUNCH.</span>
                    </h2>

                    <div className="w-[372px] shrink-0 pb-[2px]">
                      <p className="font-mono text-[14px] leading-[22px] tracking-[1.25px] text-[#d4ff00]">
                        01—06&nbsp;&nbsp;/&nbsp;&nbsp;PROJECT PHASES
                      </p>
                      <p className="mt-5 max-w-[356px] text-[20px] leading-[31px] text-[#a1a1aa]">
                        Follow the six phases of a website project, from the
                        first strategy session to launch and handover.
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 h-px w-full bg-[#2a2a2e]" />
                  <p className="mt-5 font-mono text-[14px] leading-[20px] tracking-[1.25px] text-[#a1a1aa]">
                    ↓&nbsp;&nbsp;SCROLL TO EXPLORE
                  </p>
                </div>

                {/* 6 Alternating Milestones */}
                {DESKTOP_CONFIG.phases.map((phase, idx) => {
                  const isLeft = phase.align === "left";

                  return (
                    <div
                      key={phase.number}
                      style={{ top: phase.topPercent }}
                      className={
                        isLeft
                          ? "absolute left-[25%] w-[54.167%]"
                          : "absolute left-[21.389%] w-[53.611%]"
                      }
                    >
                      <div
                        className={
                          isLeft
                            ? "relative pl-[124px]"
                            : "relative pr-[124px] text-right"
                        }
                      >
                        <div
                          ref={(el) => setPhaseRef("desktop", idx, "badge", el)}
                          data-active="false"
                          className={`absolute top-[14px] flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-[#a1a1aa] bg-[#161618] transition-colors duration-300 data-[active=true]:border-[#d4ff00] data-[active=true]:bg-[#d4ff00] ${
                            isLeft ? "left-[6px]" : "right-[6px]"
                          }`}
                        >
                          <span
                            ref={(el) =>
                              setPhaseRef("desktop", idx, "glow", el)
                            }
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_17px_16px_rgba(255,107,0,0.45)] transition-opacity duration-300"
                            style={{ opacity: 0 }}
                          />
                          <span
                            ref={(el) => setPhaseRef("desktop", idx, "num", el)}
                            data-active="false"
                            className="relative font-mono text-[16px] leading-6 text-[#a1a1aa] transition-colors duration-300 data-[active=true]:text-[#0b0b0b]"
                          >
                            {phase.number}
                          </span>
                        </div>
                        <div
                          ref={(el) => setPhaseRef("desktop", idx, "line", el)}
                          data-active="false"
                          className={`absolute top-[37px] h-px w-[35px] bg-[#2a2a2e] transition-colors duration-300 data-[active=true]:bg-[#ff5500]/70 ${
                            isLeft ? "left-[68px]" : "right-[68px]"
                          }`}
                        />
                        <div
                          ref={(el) =>
                            setPhaseRef("desktop", idx, "content", el)
                          }
                          style={{ opacity: 0.22 }}
                          className="will-change-[opacity,transform]"
                        >
                          <h3 className="font-display text-[42px] leading-[63px] tracking-[-0.01em] uppercase text-white">
                            {phase.title}
                          </h3>
                          <p
                            className={`mt-[11px] max-w-[572px] text-[20px] leading-[29px] text-[#a1a1aa] ${
                              isLeft ? "" : "ml-auto"
                            }`}
                          >
                            {phase.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Timeline Close Footer */}
              <div className="mx-auto px-[6.667%] pb-12 pt-[45px]">
                <div className="h-px w-full bg-[#2a2a2e]" />
                <div className="mt-[29px] flex items-center justify-end font-mono text-[14px] leading-5 tracking-[1.4px]">
                  <span
                    ref={(el) => {
                      stagesRef.current.desktop.counter = el;
                    }}
                    data-active="false"
                    className="text-[#a1a1aa] transition-colors duration-300 data-[active=true]:text-[#d4ff00]"
                  >
                    00 / 06
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tablet / Medium Sticky Pinned Curved Timeline (640px – 1279px) */}
      <div className="relative hidden h-full sm:block xl:hidden">
        <div className="sticky top-[64px] h-[calc(100dvh-64px)] w-full overflow-hidden">
          <div
            ref={(el) => {
              stagesRef.current.tablet.sticky = el;
            }}
            className="relative mx-auto h-full w-full"
          >
            {/* Layer 0: Background Glows + Inactive Dashed Gray S-Curve */}
            <div
              ref={(el) => {
                stagesRef.current.tablet.bgStage = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-0 will-change-transform"
            >
              <div className="relative aspect-[900/2740] w-full">
                <div
                  className="pointer-events-none absolute left-[-16%] top-[14%] aspect-square w-[56%]"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255,85,0,0.13) 0%, rgba(255,85,0,0) 68%)",
                  }}
                />
                <div
                  className="pointer-events-none absolute right-[-16%] top-[59%] aspect-square w-[56%]"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255,85,0,0.13) 0%, rgba(255,85,0,0) 68%)",
                  }}
                />
                <svg
                  viewBox={`0 0 ${TABLET_CONFIG.width} ${TABLET_CONFIG.height}`}
                  fill="none"
                  className="block h-full w-full select-none"
                >
                  <path
                    d={TABLET_CONFIG.path}
                    stroke="#a1a1aa"
                    strokeOpacity={0.58}
                    strokeWidth={TABLET_CONFIG.stroke.dashWidth}
                    strokeDasharray={TABLET_CONFIG.stroke.dashArray}
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* Layer 1: Viewport-sized Canvas tracing glowing orange curve */}
            <canvas
              ref={(el) => {
                stagesRef.current.tablet.canvas = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            />

            {/* Layer 2: Header, Alternating Milestones & Copy, Footer */}
            <div
              ref={(el) => {
                stagesRef.current.tablet.fgStage = el;
              }}
              className="relative z-20 w-full will-change-transform"
            >
              <div className="relative aspect-[900/2740] w-full">
                {/* Timeline Introduction */}
                <div className="absolute left-[6.5%] right-[6.5%] top-[1.6%]">
                  <div className="flex items-center gap-3">
                    <span className="h-[2px] w-5 bg-[#d4ff00]" />
                    <span className="font-mono text-[12px] leading-[16px] tracking-[1.6px] text-[#d4ff00] lg:text-[14px]">
                      WEBSITE PROJECT TIMELINE
                    </span>
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-6 lg:mt-6 lg:gap-10">
                    <h2 className="font-display text-[56px] leading-[0.96] tracking-[-0.01em] uppercase md:text-[68px] lg:text-[88px]">
                      <span className="block text-white">FROM IDEA</span>
                      <span className="block text-[#d4ff00]">TO LAUNCH.</span>
                    </h2>

                    <div className="w-[230px] shrink-0 pb-[2px] md:w-[270px] lg:w-[340px]">
                      <p className="font-mono text-[11.5px] leading-[18px] tracking-[1.2px] text-[#d4ff00] lg:text-[13px]">
                        01—06&nbsp;&nbsp;/&nbsp;&nbsp;PROJECT PHASES
                      </p>
                      <p className="mt-2.5 text-[14px] leading-[21px] text-[#a1a1aa] md:text-[15.5px] md:leading-[24px] lg:mt-4 lg:text-[18px] lg:leading-[27px]">
                        Follow the six phases of a website project, from the
                        first strategy session to launch and handover.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 h-px w-full bg-[#2a2a2e] lg:mt-7" />
                  <p className="mt-3 font-mono text-[11.5px] leading-[16px] tracking-[1.25px] text-[#a1a1aa] lg:mt-4 lg:text-[13px]">
                    ↓&nbsp;&nbsp;SCROLL TO EXPLORE
                  </p>
                </div>

                {/* 6 Alternating Milestones locked to curve anchors */}
                {TABLET_CONFIG.phases.map((phase, idx) => {
                  const isLeft = phase.align === "left";

                  return (
                    <div
                      key={phase.number}
                      style={{
                        left: phase.xPercent,
                        top: phase.yPercent,
                      }}
                      className="absolute"
                    >
                      {/* Badge locked dead-center on SVG path anchor */}
                      <div
                        ref={(el) => setPhaseRef("tablet", idx, "badge", el)}
                        data-active="false"
                        className="absolute left-0 top-0 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-[#a1a1aa] bg-[#161618] transition-colors duration-300 data-[active=true]:border-[#d4ff00] data-[active=true]:bg-[#d4ff00] lg:h-12 lg:w-12"
                      >
                        <span
                          ref={(el) => setPhaseRef("tablet", idx, "glow", el)}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_16px_11px_rgba(255,107,0,0.45)] transition-opacity duration-300"
                          style={{ opacity: 0 }}
                        />
                        <span
                          ref={(el) => setPhaseRef("tablet", idx, "num", el)}
                          data-active="false"
                          className="relative font-mono text-[13px] leading-5 text-[#a1a1aa] transition-colors duration-300 data-[active=true]:text-[#0b0b0b] lg:text-[15px]"
                        >
                          {phase.number}
                        </span>
                      </div>

                      {/* Horizontal connector line */}
                      <div
                        ref={(el) => setPhaseRef("tablet", idx, "line", el)}
                        data-active="false"
                        className={`absolute top-0 h-px w-[20px] -translate-y-1/2 bg-[#2a2a2e] transition-colors duration-300 data-[active=true]:bg-[#ff5500]/70 lg:w-[28px] ${
                          isLeft
                            ? "left-[28px] lg:left-[32px]"
                            : "right-[28px] lg:right-[32px]"
                        }`}
                      />

                      {/* Milestone copy block */}
                      <div
                        ref={(el) => setPhaseRef("tablet", idx, "content", el)}
                        style={{ opacity: 0.22 }}
                        className={`absolute top-[-22px] w-[58vw] max-w-[490px] will-change-[opacity,transform] lg:top-[-28px] lg:w-[56vw] lg:max-w-[540px] ${
                          isLeft
                            ? "left-[58px] text-left lg:left-[72px]"
                            : "right-[58px] text-right lg:right-[72px]"
                        }`}
                      >
                        <h3 className="font-display text-[28px] leading-[1.15] tracking-[-0.01em] uppercase text-white md:text-[32px] lg:text-[38px] lg:leading-[1.18]">
                          {phase.title}
                        </h3>
                        <p
                          className={`mt-2 max-w-[460px] text-[14.5px] leading-[21px] text-[#a1a1aa] md:text-[15.5px] md:leading-[23px] lg:mt-2.5 lg:max-w-[520px] lg:text-[18px] lg:leading-[27px] ${
                            isLeft ? "" : "ml-auto"
                          }`}
                        >
                          {phase.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Timeline Close Footer */}
              <div className="mx-auto px-[6.5%] pb-12 pt-10">
                <div className="h-px w-full bg-[#2a2a2e]" />
                <div className="mt-6 flex items-center justify-end font-mono text-[13px] leading-5 tracking-[1.4px]">
                  <span
                    ref={(el) => {
                      stagesRef.current.tablet.counter = el;
                    }}
                    data-active="false"
                    className="text-[#a1a1aa] transition-colors duration-300 data-[active=true]:text-[#d4ff00]"
                  >
                    00 / 06
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / Small Sticky Pinned Curved Timeline (< 640px) */}
      <div className="relative h-full sm:hidden">
        <div className="sticky top-[64px] h-[calc(100dvh-64px)] w-full overflow-hidden">
          <div
            ref={(el) => {
              stagesRef.current.mobile.sticky = el;
            }}
            className="relative mx-auto h-full w-full"
          >
            {/* Layer 0: Background Glows + Inactive Dashed Gray S-Curve */}
            <div
              ref={(el) => {
                stagesRef.current.mobile.bgStage = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-0 will-change-transform"
            >
              <div className="relative aspect-[390/2820] w-full">
                <div
                  className="pointer-events-none absolute left-[-24%] top-[13%] aspect-square w-[78%]"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255,85,0,0.14) 0%, rgba(255,85,0,0) 68%)",
                  }}
                />
                <div
                  className="pointer-events-none absolute right-[-24%] top-[58%] aspect-square w-[78%]"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255,85,0,0.14) 0%, rgba(255,85,0,0) 68%)",
                  }}
                />
                <svg
                  viewBox={`0 0 ${MOBILE_CONFIG.width} ${MOBILE_CONFIG.height}`}
                  fill="none"
                  className="block h-full w-full select-none"
                >
                  <path
                    d={MOBILE_CONFIG.path}
                    stroke="#a1a1aa"
                    strokeOpacity={0.58}
                    strokeWidth={MOBILE_CONFIG.stroke.dashWidth}
                    strokeDasharray={MOBILE_CONFIG.stroke.dashArray}
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* Layer 1: Viewport-sized Canvas tracing glowing orange curve */}
            <canvas
              ref={(el) => {
                stagesRef.current.mobile.canvas = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            />

            {/* Layer 2: Header, Alternating Milestones & Copy, Footer */}
            <div
              ref={(el) => {
                stagesRef.current.mobile.fgStage = el;
              }}
              className="relative z-20 w-full will-change-transform"
            >
              <div className="relative aspect-[390/2820] w-full">
                {/* Timeline Introduction */}
                <div className="absolute left-[6%] right-[6%] top-[1.2%]">
                  <div className="flex items-center gap-2.5">
                    <span className="h-[2px] w-5 bg-[#d4ff00]" />
                    <span className="font-mono text-[11px] leading-[15px] tracking-[1.5px] text-[#d4ff00]">
                      WEBSITE PROJECT TIMELINE
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-[48px] leading-[0.94] tracking-[-0.01em] uppercase min-[400px]:text-[54px]">
                    <span className="block text-white">FROM IDEA</span>
                    <span className="block text-[#d4ff00]">TO LAUNCH.</span>
                  </h2>

                  <div className="mt-3.5">
                    <p className="font-mono text-[11px] leading-[16px] tracking-[1.2px] text-[#d4ff00]">
                      01—06&nbsp;&nbsp;/&nbsp;&nbsp;PROJECT PHASES
                    </p>
                    <p className="mt-1.5 max-w-[320px] text-[13.5px] leading-[20px] text-[#a1a1aa]">
                      Follow the six phases of a website project, from the first
                      strategy session to launch and handover.
                    </p>
                  </div>

                  <div className="mt-4 h-px w-full bg-[#2a2a2e]" />
                  <p className="mt-2.5 font-mono text-[11px] leading-[15px] tracking-[1.25px] text-[#a1a1aa]">
                    ↓&nbsp;&nbsp;SCROLL TO EXPLORE
                  </p>
                </div>

                {/* 6 Alternating Milestones locked to curve anchors */}
                {MOBILE_CONFIG.phases.map((phase, idx) => {
                  const isLeft = phase.align === "left";

                  return (
                    <div
                      key={phase.number}
                      style={{
                        left: phase.xPercent,
                        top: phase.yPercent,
                      }}
                      className="absolute"
                    >
                      {/* Badge locked dead-center on SVG path anchor */}
                      <div
                        ref={(el) => setPhaseRef("mobile", idx, "badge", el)}
                        data-active="false"
                        className="absolute left-0 top-0 flex h-[30px] w-[30px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-[#a1a1aa] bg-[#161618] transition-colors duration-300 data-[active=true]:border-[#d4ff00] data-[active=true]:bg-[#d4ff00]"
                      >
                        <span
                          ref={(el) => setPhaseRef("mobile", idx, "glow", el)}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_14px_7px_rgba(255,107,0,0.48)] transition-opacity duration-300"
                          style={{ opacity: 0 }}
                        />
                        <span
                          ref={(el) => setPhaseRef("mobile", idx, "num", el)}
                          data-active="false"
                          className="relative font-mono text-[11px] leading-4 text-[#a1a1aa] transition-colors duration-300 data-[active=true]:text-[#0b0b0b]"
                        >
                          {phase.number}
                        </span>
                      </div>

                      {/* Horizontal connector line */}
                      <div
                        ref={(el) => setPhaseRef("mobile", idx, "line", el)}
                        data-active="false"
                        className={`absolute top-0 h-px w-[12px] -translate-y-1/2 bg-[#2a2a2e] transition-colors duration-300 data-[active=true]:bg-[#ff5500]/70 ${
                          isLeft ? "left-[18px]" : "right-[18px]"
                        }`}
                      />

                      {/* Milestone copy block */}
                      <div
                        ref={(el) => setPhaseRef("mobile", idx, "content", el)}
                        style={{ opacity: 0.22 }}
                        className={`absolute top-[-14px] w-[calc(78vw-36px)] max-w-[330px] will-change-[opacity,transform] ${
                          isLeft
                            ? "left-[36px] text-left"
                            : "right-[36px] text-right"
                        }`}
                      >
                        <h3 className="font-display text-[22px] leading-[1.08] tracking-[-0.01em] uppercase text-white min-[400px]:text-[24px]">
                          {phase.title}
                        </h3>
                        <p
                          className={`mt-1.5 text-[12.5px] leading-[18px] text-[#a1a1aa] min-[400px]:text-[13px] min-[400px]:leading-[19px] ${
                            isLeft ? "" : "ml-auto"
                          }`}
                        >
                          {phase.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Timeline Close Footer */}
              <div className="mx-auto px-[6%] pb-10 pt-8">
                <div className="h-px w-full bg-[#2a2a2e]" />
                <div className="mt-5 flex items-center justify-end font-mono text-[12px] leading-5 tracking-[1.4px]">
                  <span
                    ref={(el) => {
                      stagesRef.current.mobile.counter = el;
                    }}
                    data-active="false"
                    className="text-[#a1a1aa] transition-colors duration-300 data-[active=true]:text-[#d4ff00]"
                  >
                    00 / 06
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
