"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

let lenisInstance: Lenis | null = null;
const scrollListeners = new Set<() => void>();

export function isLenisActive(): boolean {
  return lenisInstance !== null;
}

export function subscribeLenisScroll(listener: () => void): () => void {
  scrollListeners.add(listener);
  return () => {
    scrollListeners.delete(listener);
  };
}

export function scrollToPosition(
  target: number | string | HTMLElement,
  options?: {
    offset?: number;
    duration?: number;
    immediate?: boolean;
    easing?: (t: number) => number;
  },
) {
  if (lenisInstance) {
    lenisInstance.scrollTo(target, {
      offset: options?.offset ?? 0,
      duration: options?.duration ?? 0.75,
      immediate: options?.immediate ?? false,
      easing: options?.easing,
    });
  } else if (typeof target === "number" && typeof window !== "undefined") {
    window.scrollTo({
      top: target,
      behavior: options?.immediate ? "auto" : "smooth",
    });
  }
}

export default function SmoothScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.095,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1,
      anchors: {
        offset: -64,
        duration: 0.85,
      },
    });

    lenisInstance = lenis;
    lenis.on("scroll", () => {
      scrollListeners.forEach((listener) => listener());
    });

    const onMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        lenis.destroy();
        if (lenisInstance === lenis) lenisInstance = null;
      }
    };

    mediaQuery.addEventListener("change", onMediaChange);

    return () => {
      mediaQuery.removeEventListener("change", onMediaChange);
      lenis.destroy();
      if (lenisInstance === lenis) {
        lenisInstance = null;
      }
    };
  }, []);

  return null;
}
