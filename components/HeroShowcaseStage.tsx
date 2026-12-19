"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import HeroSection, { type HeroSectionHandle } from "./HeroSection";
import {
  clamp,
  getScreenTrackProgress,
  NAV_HEIGHT,
  SHOWCASE_START,
  stepCascadeDamper,
} from "./heroShowcaseTimeline";
import ProjectShowcaseSection, {
  type ProjectShowcaseHandle,
} from "./ProjectShowcaseSection";
import RobotCanvasDynamic from "./RobotCanvasDynamic";
import { scrollToPosition, subscribeLenisScroll } from "./SmoothScroll";

export default function HeroShowcaseStage() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const workAnchorRef = useRef<HTMLDivElement>(null);
  const heroDesktopAnchorRef = useRef<HTMLDivElement>(null);
  const heroMobileAnchorRef = useRef<HTMLDivElement>(null);
  const showcaseAnchorRef = useRef<HTMLDivElement>(null);
  const heroProgressRef = useRef<HeroSectionHandle>(null);
  const showcaseProgressRef = useRef<ProjectShowcaseHandle>(null);

  const targetProgressRef = useRef(0);
  const leadProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const robotReadyRef = useRef(false);
  const isActiveRef = useRef(true);
  const [isStageActive, setIsStageActive] = useState(true);
  const [isStageMounted, setIsStageMounted] = useState(true);

  const applyProgressToDom = useCallback(
    (p: number, reducedMotion: boolean) => {
      heroProgressRef.current?.updateProgress(p, reducedMotion);
      showcaseProgressRef.current?.updateProgress(p, reducedMotion);
    },
    [],
  );

  useEffect(() => {
    const trackEl = trackRef.current;
    const stageEl = stageRef.current;
    if (!trackEl || !stageEl) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mediaQuery.matches;
    const onMediaChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mediaQuery.addEventListener("change", onMediaChange);

    const syncWorkAnchor = () => {
      const stickyH = stageEl.clientHeight || window.innerHeight - NAV_HEIGHT;
      const travel = Math.max(1, trackEl.offsetHeight - stickyH);
      if (workAnchorRef.current) {
        workAnchorRef.current.style.top = `${Math.round(SHOWCASE_START * travel)}px`;
      }
    };

    const readScroll = () => {
      const rect = trackEl.getBoundingClientRect();
      const stickyH = stageEl.clientHeight || window.innerHeight - NAV_HEIGHT;
      const travel = Math.max(1, rect.height - stickyH);
      const nextTarget = clamp((NAV_HEIGHT - rect.top) / travel);
      targetProgressRef.current = nextTarget;
      if (!isActiveRef.current || reducedMotionRef.current) {
        leadProgressRef.current = nextTarget;
        smoothProgressRef.current = nextTarget;
      }
    };

    syncWorkAnchor();
    readScroll();
    leadProgressRef.current = targetProgressRef.current;
    smoothProgressRef.current = targetProgressRef.current;
    applyProgressToDom(smoothProgressRef.current, reducedMotionRef.current);

    let fallbackRaf = 0;
    let lastTime = performance.now();

    const fallbackLoop = (now: number) => {
      if (robotReadyRef.current || !isActiveRef.current) {
        fallbackRaf = 0;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sp = stepCascadeDamper(
        targetProgressRef.current,
        leadProgressRef,
        smoothProgressRef,
        dt,
        reducedMotionRef.current,
      );

      applyProgressToDom(sp, reducedMotionRef.current);
      fallbackRaf = requestAnimationFrame(fallbackLoop);
    };

    const startFallbackLoop = () => {
      if (!robotReadyRef.current && !fallbackRaf && isActiveRef.current) {
        lastTime = performance.now();
        fallbackRaf = requestAnimationFrame(fallbackLoop);
      }
    };

    const onResize = () => {
      syncWorkAnchor();
      readScroll();
      applyProgressToDom(smoothProgressRef.current, reducedMotionRef.current);
    };

    const resizeObs =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    resizeObs?.observe(trackEl);
    resizeObs?.observe(stageEl);

    const unsubLenis = subscribeLenisScroll(readScroll);
    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let observer: IntersectionObserver | null = null;
    let mountObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          isActiveRef.current = entry.isIntersecting;
          setIsStageActive(entry.isIntersecting);
          if (entry.isIntersecting) {
            readScroll();
            applyProgressToDom(
              smoothProgressRef.current,
              reducedMotionRef.current,
            );
            startFallbackLoop();
          } else if (fallbackRaf) {
            cancelAnimationFrame(fallbackRaf);
            fallbackRaf = 0;
          }
        },
        { rootMargin: "350px 0px" },
      );
      observer.observe(trackEl);

      // Fully unmount WebGL context & textures when scrolled well past Hero + Section 2;
      // remount seamlessly when scrolling back near them.
      mountObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) {
            robotReadyRef.current = false;
          }
          setIsStageMounted(entry.isIntersecting);
        },
        { rootMargin: "900px 0px" },
      );
      mountObserver.observe(trackEl);
    }

    startFallbackLoop();

    return () => {
      mediaQuery.removeEventListener("change", onMediaChange);
      if (fallbackRaf) cancelAnimationFrame(fallbackRaf);
      observer?.disconnect();
      mountObserver?.disconnect();
      resizeObs?.disconnect();
      unsubLenis();
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [applyProgressToDom]);

  const handleRobotReady = useCallback(() => {
    robotReadyRef.current = true;
  }, []);

  const scrollToTrackProgress = useCallback((pTarget: number) => {
    const trackEl = trackRef.current;
    const stageEl = stageRef.current;
    if (!trackEl || !stageEl) return;

    const rect = trackEl.getBoundingClientRect();
    const stickyH = stageEl.clientHeight || window.innerHeight - NAV_HEIGHT;
    const travel = Math.max(1, rect.height - stickyH);
    const trackTopDoc = window.scrollY + rect.top - NAV_HEIGHT;
    const targetY = trackTopDoc + clamp(pTarget) * travel;

    scrollToPosition(targetY, {
      duration: 1.05,
      immediate: reducedMotionRef.current,
      easing: (t) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    });
  }, []);

  const handleExploreWorkClick = useCallback(() => {
    scrollToTrackProgress(SHOWCASE_START);
  }, [scrollToTrackProgress]);

  const handleSelectScreen = useCallback(
    (index: number) => {
      scrollToTrackProgress(getScreenTrackProgress(index));
    },
    [scrollToTrackProgress],
  );

  return (
    <section
      ref={trackRef}
      aria-label="Hero and Selected Work"
      className="relative h-[700dvh] min-h-[4400px] w-full bg-[#0b0b0b]"
    >
      {/* Scroll anchor for #work navigation links */}
      <div
        id="work"
        ref={workAnchorRef}
        aria-hidden="true"
        style={{ top: "32%" }}
        className="pointer-events-none absolute left-0 right-0 h-px"
      />

      <div
        ref={stageRef}
        className="sticky top-[64px] h-[calc(100dvh-64px)] min-h-[540px] w-full overflow-hidden bg-[#0b0b0b]"
      >
        {/* Layer 0 & 20: Hero Kinetic Section */}
        <HeroSection
          desktopRobotAnchorRef={heroDesktopAnchorRef}
          mobileRobotAnchorRef={heroMobileAnchorRef}
          progressHandleRef={heroProgressRef}
          onExploreWorkClick={handleExploreWorkClick}
        />

        {/* Layer 0 & 20: Section 2 4-Screen Showcase */}
        <ProjectShowcaseSection
          robotAnchorRef={showcaseAnchorRef}
          progressHandleRef={showcaseProgressRef}
          onSelectScreen={handleSelectScreen}
        />

        {/* Layer 10: Unified 3D Robot Stage (unmounted when far off-screen to free WebGL VRAM) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        >
          {isStageMounted && (
            <RobotCanvasDynamic
              stageRef={stageRef}
              heroDesktopAnchorRef={heroDesktopAnchorRef}
              heroMobileAnchorRef={heroMobileAnchorRef}
              showcaseAnchorRef={showcaseAnchorRef}
              targetProgressRef={targetProgressRef}
              leadProgressRef={leadProgressRef}
              smoothProgressRef={smoothProgressRef}
              onProgressFrame={applyProgressToDom}
              onReady={handleRobotReady}
              active={isStageActive}
              className="h-full w-full"
            />
          )}
        </div>
      </div>
    </section>
  );
}
