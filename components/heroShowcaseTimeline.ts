export const NAV_HEIGHT = 64;

/**
 * Matches Tailwind `@custom-variant desk` (`min-width: 1024px` and landscape).
 * Keeps portrait iPad Pro 13" (1024×1366 / 1032×1376) on the tablet/mobile layout.
 */
export function isDesktopStage(): boolean {
  if (typeof window === "undefined") return true;
  return window.innerWidth >= 1024 && window.innerWidth >= window.innerHeight;
}
export const HERO_EXIT_END = 0.25;
export const HANDOFF_END = 0.32;
export const SHOWCASE_START = 0.32;
export const SHOWCASE_END = 0.94;
export const SHOWCASE_SCREEN_COUNT = 4;

// Two-stage critically-damped cascade filter at 60Hz: zero initial jerk + liquid inertia tail
export const DAMPER_LEAD_60HZ = 0.11;
export const DAMPER_FOLLOW_60HZ = 0.082;

export const clamp = (x: number, a = 0, b = 1): number =>
  Math.min(b, Math.max(a, x));

export const mix = (a: number, b: number, t: number): number =>
  a + (b - a) * t;

export const ease = (t: number): number => t * t * (3 - 2 * t);

export const smootherstep = (t: number): number => {
  const c = clamp(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
};

export const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const out = (t: number): number => 1 - (1 - t) ** 3;

export const span = (p: number, a: number, b: number): number =>
  clamp((p - a) / (b - a));

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/**
 * Advances a 2-stage cascade damper (zero initial acceleration snap, smooth settle).
 */
export function stepCascadeDamper(
  target: number,
  leadRef: { current: number },
  smoothRef: { current: number },
  dt: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion) {
    leadRef.current = target;
    smoothRef.current = target;
    return target;
  }
  const frames = Math.min(dt, 0.05) * 60;
  const a1 = 1 - Math.pow(1 - DAMPER_LEAD_60HZ, frames);
  const a2 = 1 - Math.pow(1 - DAMPER_FOLLOW_60HZ, frames);
  leadRef.current += (target - leadRef.current) * a1;
  smoothRef.current += (leadRef.current - smoothRef.current) * a2;
  if (
    Math.abs(target - leadRef.current) < 0.00003 &&
    Math.abs(target - smoothRef.current) < 0.00003
  ) {
    leadRef.current = target;
    smoothRef.current = target;
  }
  return smoothRef.current;
}

/**
 * Returns the overall track progress p in [0, 1] for a given showcase screen index [0..3].
 */
export function getScreenTrackProgress(index: number): number {
  const clamped = clamp(index, 0, SHOWCASE_SCREEN_COUNT - 1);
  return mix(
    SHOWCASE_START,
    SHOWCASE_END,
    clamped / (SHOWCASE_SCREEN_COUNT - 1),
  );
}

/**
 * Maps overall track progress p in [0, 1] to showcase screen progress s in [0, 3]
 * with soft cushion dwells around each screen.
 */
export function getShowcaseStageProgress(p: number): {
  raw: number;
  curved: number;
  phase: number;
  index: number;
} {
  const raw = span(p, SHOWCASE_START, SHOWCASE_END) * (SHOWCASE_SCREEN_COUNT - 1);
  const index = Math.min(SHOWCASE_SCREEN_COUNT - 1, Math.floor(raw));
  const frac = raw - index;
  const phase = index >= 3 ? 0 : mix(frac, smootherstep(frac), 0.68);
  const curved = index >= 3 ? 3 : index + phase;
  return { raw, curved, phase, index };
}
