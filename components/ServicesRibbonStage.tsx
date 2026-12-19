"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { scrollToPosition, subscribeLenisScroll } from "./SmoothScroll";

export interface ServiceItem {
  number: string;
  title: string;
  description: string;
  image: string;
}

interface ServicesRibbonStageProps {
  services: readonly ServiceItem[];
  onWebGLUnavailable?: () => void;
}

interface CardRecord {
  index: number;
  service: ServiceItem;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  img: HTMLImageElement;
  tex: THREE.CanvasTexture;
  geo: THREE.PlaneGeometry;
  mat: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  rect: GridRect | null;
  hoverVal: number;
}

interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
  vw: number;
  vh: number;
  c: number;
  r: number;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

const CARD_W = 2.45;
const CARD_H = 1.7;
const CARD_ASPECT = CARD_W / CARD_H;
const GAP = 0.06;
const STEP = CARD_W + GAP;
const NX = 28;
const NY = 3;
const GZ = 8;
const FOV = 35;
const SAMPLES = 1200;
const PH0 = -1.5;
const PH1 = Math.PI * 2 + 1.35;
const RIB_A = 0.05;
const RIB_B = 0.62;

const TEX_W = 1280;
const TEX_H = 890;

const VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT_SHADER = `
uniform sampler2D map;
uniform vec2 cover;
uniform float aspect, ready, radius, hover;
varying vec2 vUv;
void main() {
  vec2 q = (abs(vUv - 0.5) - 0.5) * vec2(aspect, 1.0) + radius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  float px = fwidth(d);
  float a = 1.0 - smoothstep(-px, px, d);
  if (a < 0.01) discard;
  vec2 uv = vUv;
  if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  vec3 texel = texture2D(map, (uv - 0.5) * cover + 0.5).rgb;
  vec3 c = mix(vec3(0.075), texel, ready);
  c += vec3(0.035, 0.015, 0.0) * hover;
  float edge = smoothstep(-0.012 - px, -0.012, d);
  vec3 rimColor = mix(vec3(1.0), vec3(1.0, 0.333, 0.0), hover);
  float rimAlpha = mix(0.10, 0.52, hover);
  gl_FragColor = vec4(mix(c, rimColor, edge * rimAlpha), a);
}
`;

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2,
) {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const visible = lines.slice(0, maxLines);
  visible.forEach((line, idx) => {
    let output = line;
    if (idx === maxLines - 1 && lines.length > maxLines) {
      while (
        output.length > 0 &&
        ctx.measureText(`${output}…`).width > maxWidth
      ) {
        output = output.slice(0, -1).trimEnd();
      }
      output = `${output}…`;
    }
    ctx.fillText(output, x, y + idx * lineHeight);
  });
}

function paintCardCanvas(
  card: CardRecord,
  sansFont: string,
  monoFont: string,
) {
  const { ctx, service, img, tex } = card;
  ctx.clearRect(0, 0, TEX_W, TEX_H);

  // Base card surface matching WebCook service cards
  ctx.fillStyle = "#141418";
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  const surfaceGrad = ctx.createLinearGradient(0, 0, 0, TEX_H);
  surfaceGrad.addColorStop(0, "rgba(255, 255, 255, 0.055)");
  surfaceGrad.addColorStop(0.5, "rgba(255, 85, 0, 0.025)");
  surfaceGrad.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  ctx.fillStyle = surfaceGrad;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Outer subtle border inset slightly so it tracks shader rounded mask
  ctx.strokeStyle = "#2a2a2e";
  ctx.lineWidth = 3;
  drawRoundedRectPath(ctx, 2, 2, TEX_W - 4, TEX_H - 4, 20);
  ctx.stroke();

  // Top image frame (balanced height to give bold text generous reading space)
  const pad = 40;
  const imgX = pad;
  const imgY = pad;
  const imgW = TEX_W - pad * 2;
  const imgH = 448;

  ctx.save();
  drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 14);
  ctx.clip();

  ctx.fillStyle = "#161618";
  ctx.fillRect(imgX, imgY, imgW, imgH);

  if (img.complete && img.naturalWidth > 0) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const boxAspect = imgW / imgH;
    const imgAspect = iw / ih;
    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;
    if (imgAspect > boxAspect) {
      sw = ih * boxAspect;
      sx = (iw - sw) * 0.5;
    } else {
      sh = iw / boxAspect;
      sy = (ih - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
  }

  const imgVig = ctx.createLinearGradient(0, imgY, 0, imgY + imgH);
  imgVig.addColorStop(0, "rgba(11, 11, 11, 0)");
  imgVig.addColorStop(1, "rgba(11, 11, 11, 0.42)");
  ctx.fillStyle = imgVig;
  ctx.fillRect(imgX, imgY, imgW, imgH);
  ctx.restore();

  ctx.strokeStyle = "#2a2a2e";
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 14);
  ctx.stroke();

  // Title + Service Number row
  const titleY = imgY + imgH + 86;
  ctx.fillStyle = "#ffffff";
  ctx.font = `600 56px ${sansFont}`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(service.title, pad, titleY, TEX_W - pad * 2 - 112);

  ctx.fillStyle = "#ff5500";
  ctx.font = `500 42px ${monoFont}`;
  ctx.textAlign = "right";
  ctx.fillText(service.number, TEX_W - pad, titleY - 1);

  // Description
  ctx.fillStyle = "#e4e4e7";
  ctx.font = `400 40px ${sansFont}`;
  ctx.textAlign = "left";
  drawWrappedText(
    ctx,
    service.description,
    pad,
    titleY + 68,
    TEX_W - pad * 2,
    55,
    3,
  );

  tex.needsUpdate = true;
}

export default function ServicesRibbonStage({
  services,
  onWebGLUnavailable,
}: ServicesRibbonStageProps) {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const l1Ref = useRef<HTMLDivElement>(null);
  const l2Ref = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const pagerRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const settledHeaderRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const monoProbeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const trackEl = trackRef.current;
    const stageEl = stageRef.current;
    const canvasEl = canvasRef.current;
    if (!trackEl || !stageEl || !canvasEl) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvasEl,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onWebGLUnavailable?.();
      return;
    }

    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Build fixed 3D spiral rail
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const ph = mix(PH0, PH1, t);
      const cs = Math.cos(ph);
      const u = 2 * t - 1;
      const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
      const edge =
        0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
      pts.push(
        new THREE.Vector3(
          edge * Math.sin(ph) * depth * 0.561,
          0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
          -depth,
        ),
      );
    }
    const path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    path.arcLengthDivisions = 1500;
    const PATH_L = path.getLength();
    const pathP: THREE.Vector3[] = [];
    const pathT: THREE.Vector3[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const u = i / SAMPLES;
      pathP.push(path.getPointAt(u));
      pathT.push(path.getTangentAt(u));
    }

    const at = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
      const f = clamp(s / PATH_L) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
    };

    const getFontFamilies = () => {
      const sans =
        getComputedStyle(document.body).fontFamily ||
        "Inter, system-ui, sans-serif";
      const mono = monoProbeRef.current
        ? getComputedStyle(monoProbeRef.current).fontFamily
        : '"IBM Plex Mono", monospace';
      return { sans, mono };
    };

    // Create 6 service cards
    const cards: CardRecord[] = services.map((service, index) => {
      const cardCanvas = document.createElement("canvas");
      cardCanvas.width = TEX_W;
      cardCanvas.height = TEX_H;
      const ctx = cardCanvas.getContext("2d")!;

      const tex = new THREE.CanvasTexture(cardCanvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = maxAniso;

      const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: tex },
          cover: { value: new THREE.Vector2(1, 1) },
          aspect: { value: CARD_ASPECT },
          ready: { value: 1 },
          radius: { value: 0.02 },
          hover: { value: 0 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      scene.add(mesh);

      const img = new window.Image();
      const record: CardRecord = {
        index,
        service,
        canvas: cardCanvas,
        ctx,
        img,
        tex,
        geo,
        mat,
        mesh,
        rect: null,
        hoverVal: 0,
      };

      const redraw = () => {
        const { sans, mono } = getFontFamilies();
        paintCardCanvas(record, sans, mono);
      };

      img.onload = redraw;
      img.src = service.image;
      redraw();

      return record;
    });

    let disposed = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (disposed) return;
        const { sans, mono } = getFontFamilies();
        cards.forEach((card) => paintCardCanvas(card, sans, mono));
      });
    }

    // Viewport & grid sizing
    let W = 1;
    let H = 1;
    let asp = 1;
    let cols = 3;
    let rows = 2;
    let tanH = 0.3153;

    const resize = () => {
      W = stageEl.clientWidth || window.innerWidth;
      H = stageEl.clientHeight || window.innerHeight;
      asp = W / Math.max(1, H);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(W, H, false);
      camera.aspect = asp;
      camera.fov =
        asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      cols = asp < 0.9 ? 2 : 3;
      rows = asp < 0.9 ? 3 : 2;
    };

    const grid = (i: number): GridRect => {
      const vh = 2 * GZ * tanH;
      const vw = vh * asp;
      const maxGh = vh * (cols === 3 ? 0.78 : 0.8);
      let gw = vw * (cols === 3 ? 0.94 : 0.96);
      let gap = gw * 0.016;
      const rowGapScale = 1.25;
      let cw = (gw - gap * (cols - 1)) / cols;
      let ch = cw / CARD_ASPECT;
      let gh = ch * rows + gap * rowGapScale * (rows - 1);

      if (gh > maxGh) {
        const scale = maxGh / gh;
        gw *= scale;
        gap *= scale;
        cw *= scale;
        ch *= scale;
        gh *= scale;
      }

      const c = i % cols;
      const r = Math.floor(i / cols);
      return {
        x: -gw / 2 + cw / 2 + c * (cw + gap),
        y: gh / 2 - ch / 2 - r * (ch + gap * rowGapScale) - vh * 0.024,
        w: cw,
        h: ch,
        vw,
        vh,
        c,
        r,
      };
    };

    resize();
    const resizeObs = new ResizeObserver(resize);
    resizeObs.observe(stageEl);
    window.addEventListener("resize", resize);

    // Scroll tracking
    let target = 0;
    let p = 0;
    let isActive = false;
    let rafId = 0;
    let hoveredIndex = -1;

    const readScroll = () => {
      const rect = trackEl.getBoundingClientRect();
      const navHeight = 64;
      const stickyH = stageEl.clientHeight || window.innerHeight - navHeight;
      const travel = Math.max(1, rect.height - stickyH);
      target = clamp((navHeight - rect.top) / travel);
      if (!isActive) {
        p = target;
      }
    };

    const unsubLenis = subscribeLenisScroll(readScroll);
    window.addEventListener("scroll", readScroll, { passive: true });
    readScroll();
    p = target;

    // 3D pose updaters
    const op = new THREE.Vector3();
    const ot = new THREE.Vector3();
    const up = new THREE.Vector3();
    const Y = new THREE.Vector3(0, 1, 0);
    const vp = new THREE.Vector3();

    const poseRibbon = (card: CardRecord, head: number) => {
      const pos = card.geo.attributes.position as THREE.BufferAttribute;
      const centre = head - card.index * STEP;
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const lu = ix / NX - 0.5;
          const lv = 0.5 - iy / NY;
          at(centre + lu * CARD_W, op, ot);
          up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
          vp.copy(op).addScaledVector(up, lv * CARD_H);
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
    };

    const poseGrid = (card: CardRecord, q: number) => {
      const g = grid(card.index);
      const pos = card.geo.attributes.position as THREE.BufferAttribute;
      const dx = (g.c - (cols - 1) / 2) * 1.2;
      const dy = g.r < rows / 2 ? 1 : -1;
      const ox = dx * g.vw * 0.62 * (1 - q);
      const oy = dy * g.vh * (g.c === 1 && cols === 3 ? 0.95 : 0.34) * (1 - q);
      const tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy;
      const cs = Math.cos(tilt);
      const sn = Math.sin(tilt);

      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const x = (ix / NX - 0.5) * g.w;
          const y = (0.5 - iy / NY) * g.h;
          pos.setXYZ(
            k,
            g.x + ox + x * cs - y * sn,
            g.y + oy + x * sn + y * cs,
            -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI),
          );
        }
      }
      pos.needsUpdate = true;
      card.rect = g;
    };

    const renderFrame = () => {
      const pp = p;

      // Two-part headline glides in opposite directions
      const rise = 1 - out(span(pp, 0, 0.12));
      const run = mix(-42, 76, span(pp, 0, 0.58));
      if (l1Ref.current) {
        l1Ref.current.style.transform = `translate3d(${run}vw, ${rise * 28}vh, 0)`;
      }
      if (l2Ref.current) {
        l2Ref.current.style.transform = `translate3d(${-run}vw, ${rise * 28}vh, 0)`;
      }

      const capA = 1 - span(pp, 0.52, 0.57);
      if (capRef.current) {
        capRef.current.style.opacity = String(capA);
        capRef.current.style.transform = `translate(-50%, calc(-50% + ${rise * 28}vh))`;
      }

      const intro = 1 - span(pp, 0, 0.06);
      for (const el of [
        hintRef.current,
        pagerRef.current,
        crossRef.current,
        glowRef.current,
      ]) {
        if (el) el.style.opacity = String(intro);
      }

      const ruleProg = ease(span(pp, 0.68, 0.82));
      if (ruleRef.current) {
        ruleRef.current.style.opacity = cols === 3 ? String(ruleProg > 0.01 ? 1 : 0) : "0";
        ruleRef.current.style.transform = `scaleX(${ruleProg})`;
      }

      if (settledHeaderRef.current) {
        settledHeaderRef.current.style.opacity = String(ruleProg);
        settledHeaderRef.current.style.transform = `translate3d(0, ${(1 - ruleProg) * 14}px, 0)`;
      }

      // Ribbon sweep then fly-to-grid
      const pr = span(pp, RIB_A, RIB_B);
      const head = mix(0, PATH_L + cards.length * STEP, pr);
      const end = PATH_L - CARD_W;

      for (const card of cards) {
        const s = head - card.index * STEP;
        if (s < end) {
          card.mesh.visible = s > CARD_W;
          card.rect = null;
          if (card.mesh.visible) poseRibbon(card, head);
        } else {
          const st = mix(
            RIB_A,
            RIB_B,
            (end + card.index * STEP) / (PATH_L + cards.length * STEP),
          );
          const q = out(span(pp, st, st + 0.13));
          card.mesh.visible = q > 0.001;
          if (card.mesh.visible) poseGrid(card, q);
        }

        const targetHover = pp > 0.80 && hoveredIndex === card.index ? 1 : 0;
        card.hoverVal += (targetHover - card.hoverVal) * 0.16;
        card.mat.uniforms.hover.value = card.hoverVal;
      }

      if (pp <= 0.80 && nameRef.current) {
        nameRef.current.style.opacity = "0";
        stageEl.style.cursor = "";
      }

      renderer.render(scene, camera);
    };

    // Pointer hover & click on settled 3x2 grid
    const hitTestCard = (clientX: number, clientY: number): CardRecord | null => {
      if (p <= 0.80) return null;
      const bounds = stageEl.getBoundingClientRect();
      const nx = (clientX - bounds.left) / W - 0.5;
      const ny = 0.5 - (clientY - bounds.top) / H;
      for (const card of cards) {
        const g = card.rect;
        if (!g) continue;
        const x = nx * g.vw;
        const y = ny * g.vh;
        if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) {
          return card;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = hitTestCard(e.clientX, e.clientY);
      hoveredIndex = hit ? hit.index : -1;
      stageEl.style.cursor = hit ? "pointer" : "";
      if (nameRef.current) {
        nameRef.current.style.opacity = hit ? "1" : "0";
        if (hit) {
          const bounds = stageEl.getBoundingClientRect();
          nameRef.current.textContent = `${hit.service.number} // ${hit.service.title.toUpperCase()}`;
          nameRef.current.style.transform = `translate3d(${e.clientX - bounds.left + 14}px, ${e.clientY - bounds.top + 16}px, 0)`;
        }
      }
    };

    const onPointerLeave = () => {
      hoveredIndex = -1;
      stageEl.style.cursor = "";
      if (nameRef.current) nameRef.current.style.opacity = "0";
    };

    const onClick = (e: MouseEvent) => {
      const hit = hitTestCard(e.clientX, e.clientY);
      if (hit) {
        scrollToPosition("#contact", { offset: -64 });
      }
    };

    stageEl.addEventListener("pointermove", onPointerMove);
    stageEl.addEventListener("pointerleave", onPointerLeave);
    stageEl.addEventListener("click", onClick);

    const loop = () => {
      if (disposed || !isActive) {
        rafId = 0;
        return;
      }
      p += (target - p) * 0.09;
      if (Math.abs(target - p) < 0.00005) p = target;
      renderFrame();
      rafId = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!rafId && !disposed) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isActive = entry.isIntersecting;
        if (isActive) {
          readScroll();
          renderFrame();
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: "350px 0px" },
    );
    observer.observe(trackEl);

    // Paint initial frame immediately
    renderFrame();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObs.disconnect();
      unsubLenis();
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", resize);
      stageEl.removeEventListener("pointermove", onPointerMove);
      stageEl.removeEventListener("pointerleave", onPointerLeave);
      stageEl.removeEventListener("click", onClick);

      cards.forEach((card) => {
        card.img.onload = null;
        card.geo.dispose();
        card.mat.dispose();
        card.tex.dispose();
      });
      renderer.dispose();
    };
  }, [services, onWebGLUnavailable]);

  return (
    <section
      ref={trackRef}
      aria-label="Our Services"
      className="relative h-full w-full bg-[#0b0b0b]"
    >
      {/* Semantic list for screen readers & search indexing */}
      <ul className="sr-only">
        {services.map((service) => (
          <li key={service.number}>
            <h3>
              {service.number} {service.title}
            </h3>
            <p>{service.description}</p>
          </li>
        ))}
      </ul>

      {/* Font family probe for CanvasTexture rendering */}
      <span
        ref={monoProbeRef}
        aria-hidden="true"
        className="pointer-events-none invisible fixed font-plex-mono"
      />

      <div
        ref={stageRef}
        className="sticky top-[64px] h-[calc(100dvh-64px)] min-h-[520px] w-full overflow-hidden bg-[#0b0b0b]"
      >
        {/* Subtle ambient WebCook orange glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[220px] -top-[180px] h-[720px] w-[720px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,85,0,0.12) 0%, rgba(255,85,0,0) 68%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[240px] -right-[180px] h-[720px] w-[720px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,85,0,0.10) 0%, rgba(255,85,0,0) 68%)",
          }}
        />

        {/* Subtle technical grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden lg:block"
        >
          <div className="absolute left-[72px] top-0 h-full w-px bg-white/[0.04]" />
          <div className="absolute left-1/2 top-0 h-full w-px bg-white/[0.04]" />
          <div className="absolute right-[72px] top-0 h-full w-px bg-white/[0.04]" />
        </div>

        {/* Kinetic two-part sliding headline */}
        <h2 aria-label="Our Services">
          <div
            ref={l1Ref}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-[calc(50%-0.96em)] whitespace-nowrap text-center font-display text-[clamp(48px,8.2vw,138px)] leading-none tracking-[-0.01em] text-white will-change-transform"
          >
            <span className="mr-[15vw] inline-block">OUR</span>
          </div>
          <div
            ref={l2Ref}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-[calc(50%+0.04em)] whitespace-nowrap text-center font-display text-[clamp(48px,8.2vw,138px)] leading-none tracking-[-0.01em] text-[#ff5500] will-change-transform"
          >
            <span className="ml-[15vw] inline-block">SERVICES</span>
          </div>
        </h2>

        {/* Center caption */}
        <div
          ref={capRef}
          className="pointer-events-none absolute left-1/2 top-1/2 w-[17em] -translate-x-1/2 -translate-y-1/2 text-center font-plex-mono text-[clamp(9px,0.75vw,13px)] font-medium uppercase leading-[1.35] tracking-[0.06em] text-white/90"
        >
          Strategy, design &amp; engineering built to turn ideas into growth.
        </div>

        {/* Intro top glow & crosshair hairline (fades out p: 0 -> .06) */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[42%]"
          style={{
            background:
              "linear-gradient(rgba(255,85,0,0.10), rgba(244,241,234,0))",
          }}
        />
        <div
          ref={crossRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-6 right-6 top-[37.5%] h-px bg-white/15 sm:left-10 sm:right-10 lg:left-[72px] lg:right-[72px]"
        >
          <i className="absolute left-1/2 top-[-0.62em] -ml-[0.3em] bg-[#0b0b0b] px-[0.3em] font-plex-mono text-[13px] not-italic leading-[1.2] text-[#a1a1aa]">
            +
          </i>
        </div>

        {/* Horizontal rule drawing between the 2 rows */}
        <div
          ref={ruleRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-[3vw] right-[3vw] top-[52.4%] h-px origin-left scale-x-0 bg-white/15"
        />

        {/* Three.js WebGL Ribbon & 3x2 Grid Canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block h-full w-full"
        />

        {/* Intro scroll hint (fades out p: 0 -> .06) */}
        <div
          ref={hintRef}
          className="pointer-events-none absolute left-1/2 top-7 hidden -translate-x-1/2 border-b border-white/15 pb-1.5 font-plex-mono text-[11.5px] tracking-[0.06em] text-white/90 sm:block"
        >
          01—06 &nbsp;//&nbsp; SCROLL TO EXPLORE &nbsp;↓
        </div>

        {/* Intro top-left boxed pager marks (fades out p: 0 -> .06) */}
        <header className="pointer-events-none absolute left-6 right-6 top-6 flex items-center justify-between sm:left-10 sm:right-10 lg:left-[72px] lg:right-[72px]">
          <div className="flex items-center">
            <div ref={pagerRef} className="-mt-6 hidden sm:flex">
              <span className="grid h-[48px] w-[44px] place-items-center border border-t-0 border-white/15 font-plex-mono text-[11px] text-[#a1a1aa]">
                01
              </span>
              <span className="-ml-px grid h-[48px] w-[44px] place-items-center border border-t-0 border-white/15 font-plex-mono text-[11px] text-[#ff5500]">
                06
              </span>
            </div>
          </div>
        </header>

        {/* Settled section header fading in as cards land in the 3x2 grid */}
        <div
          ref={settledHeaderRef}
          className="pointer-events-none absolute left-6 right-6 top-3.5 flex items-end justify-between opacity-0 sm:left-10 sm:right-10 lg:left-[72px] lg:right-[72px]"
        >
          <div>
            <div className="mb-1.5 h-[3px] w-[64px] bg-[#ff5500]" />
            <div className="font-display text-[26px] leading-none tracking-[-0.01em] uppercase text-white sm:text-[32px] lg:text-[36px]">
              OUR SERVICES
            </div>
          </div>
          <span className="hidden font-plex-mono text-[11.5px] tracking-[0.08em] text-[#a1a1aa] sm:block">
            01—06 &nbsp;//&nbsp; CAPABILITIES
          </span>
        </div>

        {/* Bottom metadata bar */}
        <footer className="pointer-events-none absolute bottom-3.5 left-6 right-6 grid grid-cols-1 items-end gap-3 text-[12px] leading-[1.35] sm:left-10 sm:right-10 md:grid-cols-[1fr_auto] lg:bottom-4 lg:left-[72px] lg:right-[72px]">
          <p className="max-w-[24em] text-[11px] text-[#a1a1aa] sm:text-[12.5px]">
            Six core capabilities engineered for speed, clarity and measurable
            conversion.
          </p>
          <div className="hidden font-plex-mono text-[11.5px] tracking-[0.06em] text-white/90 md:block">
            UI/UX<span className="mx-3 text-[#a1a1aa]">/</span>CODE
            <span className="mx-3 text-[#a1a1aa]">/</span>COMMERCE
            <span className="mx-3 text-[#a1a1aa]">/</span>SEO
          </div>
        </footer>

        {/* Cursor hover pill */}
        <div
          ref={nameRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full bg-white px-3 py-1.5 font-plex-mono text-[11.5px] font-medium tracking-[0.04em] text-[#0b0b0b] opacity-0 transition-opacity duration-150"
        />
      </div>
    </section>
  );
}
