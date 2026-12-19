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
          className="pointer-events-none absolute inset-0 hidden desk:block"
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
          className="pointer-events-none absolute inset-0 hidden overflow-hidden desk:block"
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
          className="pointer-events-none absolute bottom-0 top-[14px] z-10 hidden desk:left-[45%] desk:right-0 desk:block"
        />

        {/* Hero Foreground Content */}
        <div
          ref={contentLayerRef}
          className="pointer-events-auto relative z-20 flex h-full flex-col justify-between desk:pointer-events-none desk:justify-center"
        >
          <div className="flex flex-1 flex-col justify-center px-[clamp(20px,5vw,64px)] py-[clamp(10px,1.8dvh,28px)] desk:block desk:flex-none desk:px-0 desk:py-0">
            <div className="relative desk:ml-[72px] desk:w-[660px]">
              {/* Headline Top Accent */}
              <div
                ref={topBarRef}
                className="mb-[clamp(8px,1.4dvh,16px)] h-[clamp(5px,0.7vw,8px)] w-[clamp(72px,13vw,124px)] bg-[#ff5500] will-change-transform desk:mb-0 desk:ml-[4px] desk:h-[6px] desk:w-[96px]"
              />

              {/* Headline + Vertical Meta Tag Row (Mobile/Tablet) */}
              <div className="flex items-stretch justify-between gap-[clamp(8px,2vw,24px)] desk:mt-[4px] desk:block">
                {/* Hero Headline */}
                <div className="relative min-w-0 flex-1">
                  <h1 className="font-display text-[clamp(38px,10.8vw,116px)] leading-[0.95] tracking-[-0.01em] uppercase desk:text-[clamp(88px,13.5dvh,132px)] desk:leading-[0.97]">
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
                    className="mt-[clamp(6px,1dvh,14px)] h-[clamp(5px,0.7vw,8px)] w-[clamp(50px,8.5vw,92px)] bg-[#d4ff00] will-change-transform desk:absolute desk:left-[376px] desk:top-[min(122px,13.2dvh)] desk:mt-0 desk:h-[6px] desk:w-[64px]"
                  />
                </div>

                {/* Meta / Agency Tag: rotated 90° CCW beside headline on < desk */}
                <div
                  ref={metaRef}
                  className="flex shrink-0 flex-col items-end justify-start gap-1.5 self-center [writing-mode:vertical-rl] rotate-180 will-change-transform desk:absolute desk:left-[508px] desk:top-[32px] desk:items-start desk:gap-1 desk:self-auto desk:[writing-mode:horizontal-tb] desk:rotate-0"
                >
                  <div className="flex items-start gap-1">
                    <div className="h-[clamp(16px,2.2vw,24px)] w-[clamp(4px,0.55vw,6px)] bg-[#a1a1aa] desk:h-[4px] desk:w-[18px]" />
                    <div className="h-[clamp(6px,0.8vw,9px)] w-[clamp(4px,0.55vw,6px)] bg-[#666673] desk:h-[4px] desk:w-[6px]" />
                  </div>
                  <div className="font-mono text-[clamp(9.5px,1.25vw,13px)] leading-[1.35] tracking-[0.06em] text-[#a1a1aa] whitespace-nowrap desk:text-[10px] desk:leading-[14px] desk:tracking-[0.04em]">
                    <p>INDEPENDENT WEB DEV</p>
                    <p>AND SEO // 2026</p>
                  </div>
                </div>
              </div>

              {/* Hero Subheadline */}
              <p
                ref={subheadRef}
                className="mt-[clamp(10px,2dvh,28px)] max-w-[clamp(340px,62vw,680px)] text-[clamp(14px,2vw,21px)] leading-[1.45] text-[#a1a1aa] will-change-transform desk:ml-[2px] desk:mt-[34px] desk:max-w-[421px] desk:text-[17px] desk:leading-[26px]"
              >
                We design, develop and optimise digital experiences that turn
                ambitious ideas into business growth.
              </p>

              {/* Hero CTAs */}
              <div
                ref={ctaRef}
                className="pointer-events-auto mt-[clamp(12px,2.2dvh,30px)] flex flex-nowrap items-center gap-[clamp(8px,2vw,20px)] will-change-transform desk:ml-[2px] desk:mt-[28px] desk:gap-4"
              >
                <a
                  href="#contact"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#ff5500] px-[clamp(12px,2.8vw,32px)] py-[clamp(10px,1.5vw,17px)] text-[clamp(11px,1.5vw,15px)] font-semibold tracking-[0.03em] text-white transition-colors hover:bg-[#e64d00] sm:flex-none sm:gap-2 desk:px-6 desk:py-3.5 desk:text-[13px] desk:tracking-[0.04em]"
                >
                  <span>BUILD WITH US</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <a
                  href="#work"
                  onClick={(e) => {
                    if (onExploreWorkClick) {
                      e.preventDefault();
                      onExploreWorkClick();
                    }
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#2a2a2e] bg-[#161618] px-[clamp(12px,2.8vw,32px)] py-[clamp(10px,1.5vw,17px)] text-[clamp(11px,1.5vw,15px)] font-semibold tracking-[0.03em] text-white transition-colors hover:border-white/30 sm:flex-none sm:gap-2 desk:px-6 desk:py-3.5 desk:text-[13px] desk:tracking-[0.04em]"
                >
                  <span>EXPLORE OUR WORK</span>
                  <span aria-hidden="true">↓</span>
                </a>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet 3D Model Anchor (full-bleed, flush to bottom) */}
          <div className="relative h-[min(76vw,50%)] w-full shrink-0 desk:hidden">
            <div
              ref={mobileRobotAnchorRef}
              aria-hidden="true"
              className="pointer-events-none h-full w-full"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
