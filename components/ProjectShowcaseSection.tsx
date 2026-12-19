"use client";

import { useCallback, useEffect, useImperativeHandle, useRef } from "react";
import {
  clamp,
  getShowcaseStageProgress,
  HERO_EXIT_END,
  HANDOFF_END,
  smootherstep,
  span,
} from "./heroShowcaseTimeline";

interface ShowcaseScreen {
  id: string;
  code: string;
  tag: string;
  title: string;
  description: string;
  accent: string;
  ctaLabel?: string;
  ctaHref?: string;
}

interface ScreenElementRefs {
  container: HTMLDivElement | null;
  tag: HTMLDivElement | null;
  title: HTMLHeadingElement | null;
  desc: HTMLParagraphElement | null;
  cta: HTMLDivElement | null;
}

const SCREENS: ShowcaseScreen[] = [
  {
    id: "proj-1",
    code: "01",
    tag: "PROJ 01 // AI PLATFORM",
    title: "HACKNECT",
    description:
      "An AI-based hackathon hosting platform to launch events, manage teams, and streamline idea submissions in one unified dashboard.",
    accent: "#ff5500",
    ctaLabel: "VISIT HACKNECT",
    ctaHref: "https://hack-nect-ru3n.vercel.app/",
  },
  {
    id: "proj-2",
    code: "02",
    tag: "PROJ 02 // AGENCY FLAGSHIP",
    title: "WEBCOOK.",
    description:
      "This very studio — engineered with Next.js, custom Three.js WebGL stages, high-damping Lenis scroll choreography, and technical SEO.",
    accent: "#d4ff00",
  },
  {
    id: "proj-3",
    code: "03",
    tag: "PROJ 03 // CONVERSION",
    title: "TECHNICAL SEO & GEO",
    description:
      "Structured metadata, crawlable DOM, and conversion-focused flows engineered to rank and convert.",
    accent: "#ff5500",
  },
  {
    id: "proj-4",
    code: "04",
    tag: "TRANSITION // NEXT",
    title: "IDEA TO LAUNCH",
    description:
      "Six structured phases taking your build from strategy session to live launch and handover.",
    accent: "#d4ff00",
  },
];

export interface ProjectShowcaseHandle {
  updateProgress: (trackProgress: number, reducedMotion: boolean) => void;
}

interface ProjectShowcaseSectionProps {
  robotAnchorRef?: React.RefObject<HTMLDivElement | null>;
  progressHandleRef?: React.RefObject<ProjectShowcaseHandle | null>;
  onSelectScreen?: (index: number) => void;
}

function applyElementFlow(
  el: HTMLElement | null,
  diff: number,
  enter: number,
  baseY: number,
  entryOffsetY: number,
  xDrift: number,
  scaleAmount: number,
  reducedMotion: boolean,
) {
  if (!el) return;
  const dist = Math.abs(diff);
  const fade = smootherstep(1 - clamp(dist / 0.58));
  const opacity = fade * enter;
  if (reducedMotion) {
    el.style.opacity = opacity.toFixed(4);
    el.style.transform = "none";
    return;
  }
  const y = -diff * baseY + entryOffsetY;
  const x = -dist * xDrift;
  const scale = 1 - dist * scaleAmount;
  el.style.opacity = opacity.toFixed(4);
  el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${Math.max(0.88, scale).toFixed(4)})`;
}

export default function ProjectShowcaseSection({
  robotAnchorRef,
  progressHandleRef,
  onSelectScreen,
}: ProjectShowcaseSectionProps) {
  const gridLayerRef = useRef<HTMLDivElement>(null);
  const foregroundLayerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const screenRefs = useRef<ScreenElementRefs[]>([]);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const counterRef = useRef<HTMLSpanElement>(null);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);

  const setScreenRef = <K extends keyof ScreenElementRefs>(
    index: number,
    key: K,
    el: ScreenElementRefs[K],
  ) => {
    if (!screenRefs.current[index]) {
      screenRefs.current[index] = {
        container: null,
        tag: null,
        title: null,
        desc: null,
        cta: null,
      };
    }
    screenRefs.current[index][key] = el;
  };

  const applyProgress = useCallback(
    (trackProgress: number, reducedMotion: boolean) => {
      const enter = smootherstep(
        span(trackProgress, HERO_EXIT_END - 0.01, HANDOFF_END + 0.02),
      );
      const { curved: s } = getShowcaseStageProgress(trackProgress);
      const nearest = Math.round(s);

      if (gridLayerRef.current) {
        gridLayerRef.current.style.opacity = enter.toFixed(4);
        gridLayerRef.current.style.visibility =
          enter <= 0.001 ? "hidden" : "visible";
      }

      if (foregroundLayerRef.current) {
        foregroundLayerRef.current.style.visibility =
          enter <= 0.001 ? "hidden" : "visible";
      }

      if (controlsRef.current) {
        const y = reducedMotion ? 0 : (1 - enter) * 24;
        controlsRef.current.style.opacity = enter.toFixed(4);
        controlsRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        controlsRef.current.style.pointerEvents = enter > 0.5 ? "auto" : "none";
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${(s / (SCREENS.length - 1)).toFixed(4)})`;
      }

      for (let i = 0; i < SCREENS.length; i++) {
        const refs = screenRefs.current[i];
        if (!refs?.container) continue;

        const diff = s - i;
        const absDiff = Math.abs(diff);
        const isVisible = enter > 0.001 && absDiff < 0.72;
        refs.container.style.visibility = isVisible ? "visible" : "hidden";
        refs.container.style.pointerEvents =
          enter > 0.5 && absDiff < 0.35 ? "auto" : "none";

        if (!isVisible) continue;

        const entryY = i === 0 ? (1 - enter) * 34 : 0;

        // Staggered flowing wave across tag -> title -> description -> CTA
        applyElementFlow(
          refs.tag,
          diff + 0.06,
          enter,
          96,
          entryY * 0.7,
          26,
          0.02,
          reducedMotion,
        );
        applyElementFlow(
          refs.title,
          diff + 0.015,
          enter,
          126,
          entryY,
          38,
          0.06,
          reducedMotion,
        );
        applyElementFlow(
          refs.desc,
          diff - 0.035,
          enter,
          104,
          entryY * 1.15,
          22,
          0.03,
          reducedMotion,
        );
        applyElementFlow(
          refs.cta,
          diff - 0.085,
          enter,
          88,
          entryY * 1.3,
          18,
          0.04,
          reducedMotion,
        );
      }

      if (nearest !== activeIndexRef.current) {
        activeIndexRef.current = nearest;

        for (let i = 0; i < SCREENS.length; i++) {
          const pill = pillRefs.current[i];
          if (!pill) continue;
          const isAct = i === nearest;
          pill.dataset.active = isAct ? "true" : "false";
          pill.setAttribute("aria-pressed", isAct ? "true" : "false");
        }

        if (counterRef.current) {
          counterRef.current.textContent = `SCROLL TO ROTATE\u00A0\u00A0${SCREENS[nearest].code} / 04`;
        }
        if (prevBtnRef.current) {
          prevBtnRef.current.disabled = nearest === 0;
        }
        if (nextBtnRef.current) {
          nextBtnRef.current.disabled = nearest === SCREENS.length - 1;
        }
      }
    },
    [],
  );

  useImperativeHandle(
    progressHandleRef,
    () => ({
      updateProgress: applyProgress,
    }),
    [applyProgress],
  );

  useEffect(() => {
    applyProgress(0, false);
  }, [applyProgress]);

  return (
    <>
      {/* Background Technical Grid Layer (behind z-10 robot) */}
      <div
        ref={gridLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0"
      >
        <div className="relative mx-auto h-full max-w-[1440px] overflow-hidden">
          <div className="hidden lg:block">
            <div className="absolute left-[72px] top-[12px] h-full w-px bg-white/5" />
            <div className="absolute left-[580px] top-[12px] h-full w-px bg-white/5" />
            <div className="absolute left-[1368px] top-[12px] h-full w-px bg-white/5" />
            <div className="absolute left-0 top-[11%] h-px w-full bg-white/5" />
            <div className="absolute left-0 top-[51%] h-px w-full bg-white/5" />
            <div className="absolute left-0 top-[92%] h-px w-full bg-white/5" />
            {/* Crosshairs */}
            <div className="absolute left-[66px] top-[92%] h-px w-3 -translate-y-1/2 bg-white/35" />
            <div className="absolute left-[72px] top-[92%] h-3 w-px -translate-y-1/2 bg-white/35" />
            <div className="absolute left-[1362px] top-[51%] h-px w-3 -translate-y-1/2 bg-white/35" />
            <div className="absolute left-[1368px] top-[51%] h-3 w-px -translate-y-1/2 bg-white/35" />
          </div>
        </div>
      </div>

      {/* Foreground Sticky UI Layer (z-20, always in front of z-10 robot) */}
      <section
        aria-label="Selected Work Showcase"
        className="pointer-events-none absolute inset-0 z-20"
      >
        {/* Static Layout Anchor for Showcase 3D GLB Framing (never transformed) */}
        <div className="pointer-events-none relative mx-auto h-full max-w-[1440px]">
          <div
            ref={robotAnchorRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 top-[24px] z-0 lg:left-[28%] lg:right-[2%] lg:top-[28px]"
          />
        </div>

        <div
          ref={foregroundLayerRef}
          className="pointer-events-none absolute inset-0 mx-auto h-full max-w-[1440px] overflow-hidden"
        >
          {/* Floating Editorial Typography (No Boxes) with Scroll-Driven Flow */}
          <div className="pointer-events-none relative z-20 flex h-full w-full flex-col justify-end px-6 pb-20 sm:px-10 sm:pb-24 lg:justify-center lg:px-[72px] lg:pb-12">
            <div className="grid max-w-[430px]">
              {SCREENS.map((screen, idx) => (
                <div
                  key={screen.id}
                  ref={(el) => setScreenRef(idx, "container", el)}
                  style={{
                    visibility: "hidden",
                    pointerEvents: "none",
                  }}
                  className="col-start-1 row-start-1 flex flex-col items-start"
                >
                  <div
                    ref={(el) => setScreenRef(idx, "tag", el)}
                    style={{ opacity: 0 }}
                    className="flex items-center gap-3 will-change-[opacity,transform]"
                  >
                    <span
                      className="h-[2px] w-7"
                      style={{ backgroundColor: screen.accent }}
                    />
                    <span
                      className="font-mono text-[12px] font-medium tracking-[2px] sm:text-[13px]"
                      style={{ color: screen.accent }}
                    >
                      {screen.tag}
                    </span>
                  </div>

                  <h2
                    ref={(el) => setScreenRef(idx, "title", el)}
                    style={{ opacity: 0 }}
                    className="mt-4 origin-left font-display text-[52px] leading-[0.94] tracking-[-0.015em] uppercase text-white will-change-[opacity,transform] sm:text-[68px] lg:text-[82px]"
                  >
                    {screen.title}
                  </h2>

                  <p
                    ref={(el) => setScreenRef(idx, "desc", el)}
                    style={{ opacity: 0 }}
                    className="mt-4 max-w-[390px] text-[15px] leading-[24px] text-[#c4c4cc] will-change-[opacity,transform] sm:mt-5 sm:text-[17px] sm:leading-[27px]"
                  >
                    {screen.description}
                  </p>

                  {screen.ctaLabel && screen.ctaHref && (
                    <div
                      ref={(el) => setScreenRef(idx, "cta", el)}
                      style={{ opacity: 0 }}
                      className="mt-6 origin-left will-change-[opacity,transform] sm:mt-7"
                    >
                      <a
                        href={screen.ctaHref}
                        target={
                          screen.ctaHref.startsWith("http")
                            ? "_blank"
                            : undefined
                        }
                        rel={
                          screen.ctaHref.startsWith("http")
                            ? "noopener noreferrer"
                            : undefined
                        }
                        className="inline-flex items-center gap-2.5 rounded-full bg-[#ff5500] px-6 py-3.5 text-[12px] font-semibold tracking-[0.06em] uppercase text-white transition-colors hover:bg-[#e64d00] sm:text-[13px]"
                      >
                        {screen.ctaLabel}&nbsp;↗
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Scroll Stage Controls / Screen Indicator */}
          <div
            ref={controlsRef}
            style={{ opacity: 0, pointerEvents: "none" }}
            className="absolute bottom-5 left-6 right-6 z-30 flex items-center justify-between gap-4 will-change-[opacity,transform] sm:left-10 sm:right-10 lg:bottom-6 lg:left-[72px] lg:right-[72px]"
          >
            <div className="flex items-center gap-2">
              {SCREENS.map((screen, idx) => (
                <button
                  key={screen.id}
                  ref={(el) => {
                    pillRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => onSelectScreen?.(idx)}
                  aria-label={`View screen ${screen.code}`}
                  aria-pressed={idx === 0}
                  data-active={idx === 0 ? "true" : "false"}
                  className="cursor-pointer rounded-full border border-[#2a2a2e] bg-[#161618]/80 px-3.5 py-1.5 font-mono text-[12px] text-[#a1a1aa] transition-colors hover:text-white data-[active=true]:border-[#ff5500] data-[active=true]:bg-[#ff5500]/20 data-[active=true]:text-white"
                >
                  {screen.code}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden h-[2px] w-24 overflow-hidden rounded-full bg-white/10 md:block">
                <div
                  ref={progressBarRef}
                  style={{ transform: "scaleX(0)" }}
                  className="h-full w-full origin-left bg-[#ff5500] will-change-transform"
                />
              </div>
              <span
                ref={counterRef}
                className="hidden font-mono text-[11px] tracking-[1.2px] text-[#a1a1aa] sm:inline"
              >
                SCROLL TO ROTATE&nbsp;&nbsp;01 / 04
              </span>
              <button
                ref={prevBtnRef}
                type="button"
                onClick={() => onSelectScreen?.(activeIndexRef.current - 1)}
                disabled
                aria-label="Previous screen"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#2a2a2e] bg-[#161618]/90 text-sm text-white transition-colors hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ←
              </button>
              <button
                ref={nextBtnRef}
                type="button"
                onClick={() => onSelectScreen?.(activeIndexRef.current + 1)}
                aria-label="Next screen"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#2a2a2e] bg-[#161618]/90 text-sm text-white transition-colors hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
