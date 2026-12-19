"use client";

import Image from "next/image";
import { useCallback, useImperativeHandle, useRef } from "react";
import {
  HANDOFF_END,
  HERO_EXIT_END,
  smootherstep,
  span,
} from "./heroShowcaseTimeline";

export interface HeroSectionHandle {
  updateProgress: (p: number, reducedMotion: boolean) => void;
}

interface HeroSectionProps {
  desktopRobotAnchorRef?: React.RefObject<HTMLDivElement | null>;
  mobileRobotAnchorRef?: React.RefObject<HTMLDivElement | null>;
  progressHandleRef?: React.RefObject<HeroSectionHandle | null>;
  onExploreWorkClick?: () => void;
}

export default function HeroSection({
  desktopRobotAnchorRef,
  mobileRobotAnchorRef,
  progressHandleRef,
  onExploreWorkClick,
}: HeroSectionProps) {
  const rootRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const glowPrimaryRef = useRef<HTMLDivElement>(null);
  const glowSecondaryRef = useRef<HTMLDivElement>(null);
  const burntFieldRef = useRef<HTMLDivElement>(null);
  const limeUpperRef = useRef<HTMLDivElement>(null);
  const limeLowerRef = useRef<HTMLDivElement>(null);
  const limeSteppedRef = useRef<HTMLDivElement>(null);
  const cobaltUpperRef = useRef<HTMLDivElement>(null);
  const cobaltLowerRef = useRef<HTMLDivElement>(null);
  const circuitRef = useRef<HTMLDivElement>(null);

  const contentLayerRef = useRef<HTMLDivElement>(null);
  const topBarRef = useRef<HTMLDivElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const line3Ref = useRef<HTMLSpanElement>(null);
  const limeNotchRef = useRef<HTMLDivElement>(null);
  const subheadRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const mobileFrameRef = useRef<HTMLDivElement>(null);

  const applyProgress = useCallback((p: number, reducedMotion: boolean) => {
    const glide = smootherstep(span(p, 0, HERO_EXIT_END));
    const earlyGlide = smootherstep(span(p, 0, 0.16));
    const backdropGlide = smootherstep(span(p, 0, HANDOFF_END - 0.02));
    const headlineFade = 1 - smootherstep(span(p, 0.07, HERO_EXIT_END));
    const isHeroInteractive = p < 0.15;

    if (rootRef.current) {
      rootRef.current.style.visibility =
        backdropGlide >= 0.999 ? "hidden" : "visible";
    }

    if (contentLayerRef.current) {
      contentLayerRef.current.style.pointerEvents = isHeroInteractive
        ? "auto"
        : "none";
    }

    if (ctaRef.current) {
      ctaRef.current.style.pointerEvents = isHeroInteractive ? "auto" : "none";
    }

    // Background grid cross-fades cleanly into Section 2 grid
    if (gridRef.current) {
      gridRef.current.style.opacity = String(1 - backdropGlide);
    }

    // Ambient radial glows
    if (glowPrimaryRef.current) {
      glowPrimaryRef.current.style.opacity = String(1 - backdropGlide * 0.85);
      glowPrimaryRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(-backdropGlide * 80).toFixed(1)}px, ${(backdropGlide * 45).toFixed(1)}px, 0) scale(${(1 + backdropGlide * 0.14).toFixed(4)})`;
    }
    if (glowSecondaryRef.current) {
      glowSecondaryRef.current.style.opacity = String(1 - backdropGlide);
      glowSecondaryRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(backdropGlide * 65).toFixed(1)}px, ${(-backdropGlide * 35).toFixed(1)}px, 0)`;
    }

    // Layered depth parallax on geometric SVGs
    if (burntFieldRef.current) {
      burntFieldRef.current.style.opacity = String(1 - backdropGlide);
      burntFieldRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(backdropGlide * 135).toFixed(1)}px, ${(-backdropGlide * 55).toFixed(1)}px, 0) scale(${(1 + backdropGlide * 0.08).toFixed(4)})`;
    }
    if (limeUpperRef.current) {
      limeUpperRef.current.style.opacity = String(1 - glide);
      limeUpperRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(glide * 175).toFixed(1)}px, ${(-glide * 110).toFixed(1)}px, 0)`;
    }
    if (limeLowerRef.current) {
      limeLowerRef.current.style.opacity = String(1 - glide);
      limeLowerRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(glide * 115).toFixed(1)}px, ${(glide * 125).toFixed(1)}px, 0)`;
    }
    if (limeSteppedRef.current) {
      limeSteppedRef.current.style.opacity = String(1 - glide);
      limeSteppedRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(-glide * 90).toFixed(1)}px, ${(glide * 115).toFixed(1)}px, 0)`;
    }
    if (cobaltUpperRef.current) {
      cobaltUpperRef.current.style.opacity = String(1 - glide);
      cobaltUpperRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(glide * 190).toFixed(1)}px, ${(-glide * 75).toFixed(1)}px, 0)`;
    }
    if (cobaltLowerRef.current) {
      cobaltLowerRef.current.style.opacity = String(1 - glide);
      cobaltLowerRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(-glide * 80).toFixed(1)}px, ${(glide * 100).toFixed(1)}px, 0)`;
    }
    if (circuitRef.current) {
      circuitRef.current.style.opacity = String(1 - glide);
      circuitRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(glide * 160).toFixed(1)}px, ${(-glide * 90).toFixed(1)}px, 0)`;
    }

    // Kinetic opposing headline glide with smooth S-curve acceleration
    if (line1Ref.current) {
      line1Ref.current.style.opacity = String(headlineFade);
      line1Ref.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(-glide * 34).toFixed(3)}vw, ${(-glide * 4.5).toFixed(3)}vh, 0)`;
    }
    if (line2Ref.current) {
      line2Ref.current.style.opacity = String(headlineFade);
      line2Ref.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(glide * 34).toFixed(3)}vw, ${(-glide * 1.5).toFixed(3)}vh, 0)`;
    }
    if (line3Ref.current) {
      line3Ref.current.style.opacity = String(headlineFade);
      line3Ref.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(-glide * 28).toFixed(3)}vw, ${(glide * 3.5).toFixed(3)}vh, 0)`;
    }

    // Top accent, meta tag, lime notch, subhead & CTAs
    const earlyFade = 1 - earlyGlide;
    if (topBarRef.current) {
      topBarRef.current.style.opacity = String(earlyFade);
      topBarRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(-earlyGlide * 60).toFixed(1)}px, ${(-earlyGlide * 28).toFixed(1)}px, 0)`;
    }
    if (metaRef.current) {
      metaRef.current.style.opacity = String(earlyFade);
      metaRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(0, ${(-earlyGlide * 36).toFixed(1)}px, 0)`;
    }
    if (limeNotchRef.current) {
      limeNotchRef.current.style.opacity = String(earlyFade);
      limeNotchRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(earlyGlide * 100).toFixed(1)}px, 0, 0)`;
    }
    if (subheadRef.current) {
      const a = 1 - smootherstep(span(p, 0.02, 0.18));
      subheadRef.current.style.opacity = String(a);
      subheadRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(${(-earlyGlide * 42).toFixed(1)}px, ${(earlyGlide * 28).toFixed(1)}px, 0)`;
    }
    if (ctaRef.current) {
      const a = 1 - smootherstep(span(p, 0.02, 0.16));
      ctaRef.current.style.opacity = String(a);
      ctaRef.current.style.transform = reducedMotion
        ? "none"
        : `translate3d(0, ${(earlyGlide * 36).toFixed(1)}px, 0)`;
    }
    if (mobileFrameRef.current) {
      const a = 1 - smootherstep(span(p, 0.02, 0.21));
      mobileFrameRef.current.style.opacity = String(a);
      mobileFrameRef.current.style.transform = reducedMotion
        ? "none"
        : `scale(${(1 - earlyGlide * 0.06).toFixed(4)})`;
    }
  }, []);

  useImperativeHandle(
    progressHandleRef,
    () => ({
      updateProgress: applyProgress,
    }),
    [applyProgress],
  );

  return (
    <section
      ref={rootRef}
      aria-label="Hero"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="relative mx-auto h-full max-w-[1440px]">
        {/* Background Technical Grid */}
        <div
          ref={gridRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden lg:block"
        >
          <div className="absolute left-[72px] top-0 h-full w-px bg-white/5" />
          <div className="absolute left-[580px] top-0 h-full w-px bg-white/5" />
          <div className="absolute left-[1368px] top-0 h-full w-px bg-white/5" />
          <div className="absolute left-0 top-[328px] h-px w-full bg-white/5" />
          <div className="absolute bottom-[36px] left-0 h-px w-full bg-white/5" />
          {/* Crosshairs */}
          <div className="absolute bottom-[36px] left-[66px] h-px w-3 bg-white/35" />
          <div className="absolute bottom-[30px] left-[72px] h-3 w-px bg-white/35" />
          <div className="absolute left-[1362px] top-[328px] h-px w-3 bg-white/35" />
          <div className="absolute left-[1368px] top-[322px] h-3 w-px bg-white/35" />
        </div>

        {/* Hero Backdrop SVGs (Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
        >
          <div
            ref={glowPrimaryRef}
            className="absolute left-[436px] top-[206px] h-[721px] w-[761px] will-change-transform"
            style={{
              background:
                "radial-gradient(ellipse 38% 36% at 50% 50%, rgba(255, 75, 0, 0.24) 0%, rgba(255, 75, 0, 0) 100%)",
            }}
          />
          <div
            ref={glowSecondaryRef}
            className="absolute left-[596px] top-[314px] h-[502px] w-[480px] will-change-transform"
            style={{
              background:
                "radial-gradient(ellipse 38% 38% at 50% 50%, rgba(248, 80, 8, 0.15) 0%, rgba(248, 80, 8, 0) 100%)",
            }}
          />
          <div
            ref={cobaltUpperRef}
            className="absolute left-[1338.75px] top-[55.81px] h-[147.656px] w-[47.813px] will-change-transform"
          >
            <div className="absolute inset-[-11.43%_-35.29%]">
              <Image
                alt=""
                fill
                unoptimized
                decoding="async"
                className="block max-w-none"
                src="/images/hero/cobalt-upper-reveal.svg"
              />
            </div>
          </div>
          <div
            ref={limeSteppedRef}
            className="absolute left-[652.5px] top-[525.5px] h-[202.5px] w-[177.188px] will-change-transform"
          >
            <div className="absolute inset-[-9.03%_-10.32%]">
              <Image
                alt=""
                fill
                unoptimized
                decoding="async"
                className="block max-w-none"
                src="/images/hero/lime-stepped-lower-tail.svg"
              />
            </div>
          </div>
          <div
            ref={burntFieldRef}
            className="absolute left-[760.78px] top-0 h-[728.438px] w-[604.688px] will-change-transform"
          >
            <div className="absolute inset-[-3.47%_-4.19%]">
              <Image
                alt=""
                fill
                unoptimized
                decoding="async"
                className="block max-w-none"
                src="/images/hero/burnt-orange-notched-field.svg"
              />
            </div>
          </div>
          <div
            ref={limeUpperRef}
            className="absolute left-[1088.44px] top-0 h-[189.844px] w-[277.031px] will-change-transform"
          >
            <div className="absolute inset-[-6.67%_-4.57%]">
              <Image
                alt=""
                fill
                unoptimized
                decoding="async"
                className="block max-w-none"
                src="/images/hero/lime-upper-diagonal.svg"
              />
            </div>
          </div>
          <div
            ref={cobaltLowerRef}
            className="absolute left-[760.78px] top-[504.41px] h-[71.719px] w-[43.594px] will-change-transform"
          >
            <div className="absolute inset-[-15.69%_-25.81%]">
              <Image
                alt=""
                fill
                unoptimized
                decoding="async"
                className="block max-w-none"
                src="/images/hero/cobalt-lower-stripe.svg"
              />
            </div>
          </div>
          <div
            ref={limeLowerRef}
            className="absolute left-[804.38px] top-[420.03px] h-[222.188px] w-[223.594px] will-change-transform"
          >
            <div className="absolute inset-[-6.33%_-6.29%]">
              <Image
                alt=""
                fill
                unoptimized
                decoding="async"
                className="block max-w-none"
                src="/images/hero/lime-lower-diagonal.svg"
              />
            </div>
          </div>
          <div
            ref={circuitRef}
            className="absolute left-[1293.75px] top-[54.41px] h-[125.156px] w-[77.344px] overflow-hidden will-change-transform"
          >
            <div className="absolute inset-[2.25%_32.73%_7.87%_7.27%]">
              <div className="absolute inset-[0_-1.06%_-0.44%_-1.06%]">
                <Image
                  alt=""
                  fill
                  unoptimized
                  decoding="async"
                  className="block max-w-none"
                  src="/images/hero/circuit-detail.svg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Desktop 3D Model Anchor (untransformed layout box) */}
        <div
          ref={desktopRobotAnchorRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 top-[14px] z-10 hidden lg:left-[45%] lg:right-0 lg:block"
        />

        {/* Hero Foreground Content */}
        <div
          ref={contentLayerRef}
          className="pointer-events-auto relative z-20 flex h-full flex-col justify-between px-6 pb-5 pt-4 sm:px-10 sm:pb-6 sm:pt-6 lg:pointer-events-none lg:flex lg:flex-col lg:justify-center lg:px-0 lg:pb-0 lg:pt-0"
        >
          <div className="relative lg:ml-[72px] lg:w-[660px]">
            {/* Headline Top Accent */}
            <div
              ref={topBarRef}
              className="mb-2.5 h-[5px] w-[84px] bg-[#ff5500] will-change-transform sm:mb-3 sm:h-[6px] sm:w-[96px] lg:mb-0 lg:ml-[4px]"
            />

            {/* Meta / Agency Tag */}
            <div
              ref={metaRef}
              className="mb-3 flex flex-col gap-1 will-change-transform sm:mb-4 lg:absolute lg:left-[508px] lg:top-[32px] lg:mb-0"
            >
              <div className="flex items-start gap-1">
                <div className="h-[4px] w-[18px] bg-[#a1a1aa]" />
                <div className="h-[4px] w-[6px] bg-[#666673]" />
              </div>
              <div className="font-mono text-[10px] leading-[14px] tracking-[0.04em] text-[#a1a1aa]">
                <p>INDEPENDENT WEB DEV</p>
                <p>AND SEO // 2026</p>
              </div>
            </div>

            {/* Hero Headline */}
            <div className="relative lg:mt-[4px]">
              <h1 className="font-display text-[clamp(44px,11.5vw,82px)] leading-[0.95] tracking-[-0.01em] uppercase lg:text-[clamp(88px,13.5dvh,132px)] lg:leading-[0.97]">
                <span
                  ref={line1Ref}
                  className="block text-white will-change-transform"
                >
                  WE COOK
                </span>
                <span
                  ref={line2Ref}
                  className="block text-[#ff5500] will-change-transform"
                >
                  DIGITAL
                </span>
                <span
                  ref={line3Ref}
                  className="block text-white will-change-transform"
                >
                  EXPERIENCES.
                </span>
              </h1>
              {/* Lime Accent Notch under "WE COOK" */}
              <div
                ref={limeNotchRef}
                className="mt-1.5 h-[5px] w-[56px] bg-[#d4ff00] will-change-transform sm:mt-2 sm:h-[6px] sm:w-[64px] lg:absolute lg:left-[376px] lg:top-[min(122px,13.2dvh)] lg:mt-0"
              />
            </div>

            {/* Hero Subheadline */}
            <p
              ref={subheadRef}
              className="mt-3 max-w-[421px] text-[15px] leading-[22px] text-[#a1a1aa] will-change-transform sm:mt-5 sm:text-[17px] sm:leading-[26px] lg:mt-[34px] lg:ml-[2px]"
            >
              We design, develop and optimise digital experiences that turn
              ambitious ideas into business growth.
            </p>

            {/* Hero CTAs */}
            <div
              ref={ctaRef}
              className="pointer-events-auto mt-4 flex flex-wrap items-center gap-3 will-change-transform sm:mt-6 sm:gap-4 lg:mt-[28px] lg:ml-[2px]"
            >
              <a
                href="#contact"
                className="inline-flex items-center rounded-full bg-[#ff5500] px-5 py-3 text-[12px] font-semibold tracking-[0.04em] text-white transition-colors hover:bg-[#e64d00] sm:px-6 sm:py-3.5 sm:text-[13px]"
              >
                BUILD WITH US&nbsp;&nbsp;↗
              </a>
              <a
                href="#work"
                onClick={(e) => {
                  if (onExploreWorkClick) {
                    e.preventDefault();
                    onExploreWorkClick();
                  }
                }}
                className="inline-flex items-center rounded-full border border-[#2a2a2e] bg-[#161618] px-5 py-3 text-[12px] font-semibold tracking-[0.04em] text-white transition-colors hover:border-white/30 sm:px-6 sm:py-3.5 sm:text-[13px]"
              >
                EXPLORE OUR WORK&nbsp;&nbsp;↓
              </a>
            </div>
          </div>

          {/* Mobile / Tablet 3D Model Frame & Static Anchor */}
          <div className="relative mt-3 min-h-[180px] flex-1 lg:hidden">
            <div
              ref={mobileFrameRef}
              aria-hidden="true"
              className="absolute inset-0 rounded-lg border border-white/10 bg-[#ff5500]/90 will-change-transform"
            />
            <div
              ref={mobileRobotAnchorRef}
              aria-hidden="true"
              className="pointer-events-none relative h-full w-full"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
