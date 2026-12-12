"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ToolbarPanel } from "@/components/ui/toolbar-panel";
import {
  Aperture,
  ArrowsCounterClockwise,
  Asterisk,
  Balloon,
  Binary,
  Broadcast,
  Confetti,
  Television,
  CirclesThree,
  Cloud,
  CloudRain,
  DotsNine,
  Diamond,
  Flashlight,
  Flower,
  Graph,
  Meteor,
  Moon,
  Palette,
  PencilSimple,
  Rocket,
  Snowflake,
  Sparkle,
  Star,
  Sun,
  SunDim,
  TextAa,
  Trash,
  WaveSine,
  Waves,
  Wind,
  Spiral,
  X,
} from "@phosphor-icons/react";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { Tip } from "@/components/ui/tooltip";
import { EFFECTS, type EffectId } from "@/components/background-effects";
import { cn } from "@/lib/utils";

/**
 * A bounded, operable replica of the site's dynamic island toolbar for the
 * "dynamic-toolbar" design post. Every visible class string (the island shell,
 * the button/tool sizing, the SV/hue chrome, the spring) is copied verbatim from
 * `components/toolbar.tsx` so it reads as the same object, not a re-derived
 * shell — but nothing here is wired to the real thing:
 *   - "Theme" reuses the real `AnimatedThemeToggler` with `mutateDocument={false}`,
 *     so it flips a LOCAL `dark` class on this stage only, never <html>.
 *   - "Colour" recolours one local sample card, deriving its ink with the exact
 *     WCAG contrast-walk `legibleInk()` runs (duplicated below — toolbar.tsx
 *     doesn't export it, and this file must not import/mutate that module).
 *   - "Font" restyles one local sample paragraph via the site's own
 *     `--font-*` custom properties (already registered globally in layout.tsx).
 *   - "Effects" runs a lightweight canvas loop, scoped to this stage's own
 *     rect, for four representative ids (snow, matrix, fireflies, warp); the
 *     rest just select + label, per spec.
 *   - "Draw" is a small scoped canvas overlaying the stage, pointer events
 *     confined to the stage's own bounding rect.
 * Nothing here ever touches `document.documentElement`/`body`, portals to
 * `<html>`, or starts the real site-wide effect/ink canvas — every stroke,
 * swatch, and effect is local React/canvas state that unmounts cleanly.
 */

/* ── colour maths — mirrors toolbar.tsx's legibleInk() so the auto-contrast
   trick the post describes is the SAME algorithm, scoped to one sample card. */
type RGB = [number, number, number];
function hsvToRgb(h: number, s: number, v: number): RGB {
  const c = v * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) [r, g] = [c, x];
  else if (hp < 2) [r, g] = [x, c];
  else if (hp < 3) [g, b] = [c, x];
  else if (hp < 4) [g, b] = [x, c];
  else if (hp < 5) [r, b] = [x, c];
  else [r, b] = [c, x];
  const m = v - c;
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
function hslToRgb(h: number, s: number, l: number): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) [r, g] = [c, x];
  else if (hp < 2) [r, g] = [x, c];
  else if (hp < 3) [g, b] = [c, x];
  else if (hp < 4) [g, b] = [x, c];
  else if (hp < 5) [r, b] = [x, c];
  else [r, b] = [c, x];
  const m = l - c / 2;
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
function relLum([r, g, b]: RGB): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
function legibleInk(bg: RGB, hue: number, satFrac: number): RGB {
  const bgL = relLum(bg);
  const wantDark = bgL > 0.18;
  const inkSat = Math.min(satFrac, wantDark ? 0.55 : 0.42);
  const start = wantDark ? 0.26 : 0.9;
  const end = wantDark ? 0.05 : 1;
  const step = wantDark ? -0.02 : 0.02;
  for (let l = start; wantDark ? l >= end : l <= end; l += step) {
    const ink = hslToRgb(hue, inkSat, l);
    if (contrast(relLum(ink), bgL) >= 4.5) return ink;
  }
  return wantDark ? [17, 17, 17] : [245, 245, 244];
}
const rgbStr = (c: RGB) => `rgb(${c[0]} ${c[1]} ${c[2]})`;

const SV_GRAD = (hueColor: string) => `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hueColor})`;
const HUE_BAR = "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)";

/* ── island chrome — verbatim class strings from toolbar.tsx ── */
const ICON = 19;
const BTN =
  "flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground outline-none transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)]:hover:bg-muted/70 [@media(hover:hover)]:hover:text-foreground active:scale-[0.96] [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out";
const BTN_ON = "!text-foreground bg-muted/80";
const TOOL =
  "flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground outline-none transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)]:hover:bg-muted/70 [@media(hover:hover)]:hover:text-foreground active:scale-[0.96] disabled:opacity-30 disabled:pointer-events-none [@media(hover:hover)]:hover:[&_svg]:scale-[1.15] [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out";

// Same glyph-per-effect mapping as toolbar.tsx (not exported there, so mirrored here).
const EFFECT_ICON: Record<EffectId, typeof Snowflake> = {
  snow: Snowflake,
  rain: CloudRain,
  prism: Diamond,
  aurora: Waves,
  dither: DotsNine,
  stars: Star,
  bubbles: CirclesThree,
  mist: Cloud,
  fireflies: SunDim,
  petals: Flower,
  meteors: Meteor,
  bokeh: Aperture,
  network: Graph,
  ripples: Broadcast,
  dust: Wind,
  sparkle: Asterisk,
  warp: Rocket,
  matrix: Binary,
  spotlight: Flashlight,
  waves: WaveSine,
  vortex: Spiral,
  confetti: Confetti,
  balloons: Balloon,
  grain: Television,
};
// Cheap to simulate on a stage-sized canvas; the rest just select + label.
const LIVE_EFFECTS = new Set<EffectId>(["snow", "matrix", "fireflies", "warp"]);

const FONT_FACES: { name: string; css: string | null }[] = [
  { name: "Inter", css: null },
  { name: "Nunito", css: "var(--font-nunito)" },
  { name: "Space Grotesk", css: "var(--font-space-grotesk)" },
  { name: "Instrument Serif", css: "var(--font-instrument-serif)" },
  { name: "Lora", css: "var(--font-lora)" },
  { name: "Geist Mono", css: "var(--font-geist-mono)" },
  { name: "Fraunces", css: "var(--font-fraunces)" },
  { name: "Bricolage", css: "var(--font-bricolage)" },
  { name: "Space Mono", css: "var(--font-space-mono)" },
  { name: "Playfair Display", css: "var(--font-playfair)" },
  { name: "DM Sans", css: "var(--font-dm-sans)" },
  { name: "Sora", css: "var(--font-sora)" },
  { name: "IBM Plex Mono", css: "var(--font-ibm-plex-mono)" },
  { name: "Newsreader", css: "var(--font-newsreader)" },
];

const PEN_COLORS = ["#111111", "#DC2626", "#2563EB", "#059669", "#D97706", "#7C3AED"];

type Particle = { x: number; y: number; r: number; vx: number; vy: number; a: number; seed: number; life?: number };
type Tool = "draw" | "font" | "color" | "effects";

export function DynamicToolbarDemo() {
  const reduce = useReducedMotion();

  const stageRef = useRef<HTMLDivElement>(null);

  /* theme — local to this stage only; reads the reader's current site theme once
     on mount (read-only) so the demo opens consistent with the page around it,
     then only ever flips via its own local state afterward. */
  const [demoDark, setDemoDark] = useState(false);
  useEffect(() => {
    setDemoDark(document.documentElement.classList.contains("dark"));
  }, []);

  // Collapse the panel before letting the local island settle back.
  const [open, setOpen] = useState<Tool | null>(null);
  const [engaged, setEngaged] = useState(false);
  const disengageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggleTool = (tool: Tool) => {
    if (disengageTimer.current) {
      clearTimeout(disengageTimer.current);
      disengageTimer.current = null;
    }
    if (open === tool) {
      setOpen(null);
      if (reduce) setEngaged(false);
      else disengageTimer.current = setTimeout(() => setEngaged(false), 280);
    } else {
      setOpen(tool);
      setEngaged(true);
    }
  };
  useEffect(
    () => () => {
      if (disengageTimer.current) clearTimeout(disengageTimer.current);
    },
    [],
  );

  const [lastPanel, setLastPanel] = useState(open);
  if (open && open !== lastPanel) setLastPanel(open);
  const contentPanel = open ?? lastPanel;

  /* colour — recolours the sample card only; ink is derived, never picked. */
  const [hue, setHue] = useState(210);
  const [sat, setSat] = useState(0.6);
  const [val, setVal] = useState(0.9);
  const [colorActive, setColorActive] = useState(false);
  const cardBg = colorActive ? hsvToRgb(hue, sat, val) : null;
  const cardInk = cardBg ? legibleInk(cardBg, hue, sat) : null;
  const swatch = rgbStr(hsvToRgb(hue, sat, val));

  const dragSV = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    setSat(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    setVal(Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height)));
    setColorActive(true);
  };
  const dragHue = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    setHue(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 360));
    setColorActive(true);
  };

  /* font — restyles the sample paragraph only. */
  const [fontI, setFontI] = useState(0);

  /* effects — a lightweight canvas loop scoped to this stage's own rect. */
  const [effectId, setEffectId] = useState<EffectId | null>(null);
  const effectIdRef = useRef<EffectId | null>(null);
  const reduceRef = useRef(false);
  const demoDarkRef = useRef(false);
  effectIdRef.current = effectId;
  reduceRef.current = !!reduce;
  demoDarkRef.current = demoDark;

  const fxCanvasRef = useRef<HTMLCanvasElement>(null);
  const fxPartsRef = useRef<Particle[]>([]);
  const fxSeededForRef = useRef<EffectId | null>(null);
  const fxSizeRef = useRef({ w: 0, h: 0 });

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = fxCanvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = stage.clientWidth, h = stage.clientHeight;
      fxSizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxSeededForRef.current = null;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    const rnd = () => Math.random();
    const MATRIX_GLYPHS = "01ｱｳｴｶｷｹｺｻｼABCDEF#$";

    const seed = (id: EffectId) => {
      const { w, h } = fxSizeRef.current;
      const parts: Particle[] = [];
      if (id === "snow") {
        for (let i = 0; i < 32; i++)
          parts.push({ x: rnd() * w, y: rnd() * h, r: 1 + rnd() * 2.2, vx: 0, vy: 0.3 + rnd() * 0.6, a: 0.3 + rnd() * 0.4, seed: rnd() * 6.283 });
      } else if (id === "matrix") {
        const cols = Math.max(6, Math.floor(w / 16));
        for (let i = 0; i < cols; i++)
          parts.push({ x: i * 16 + 8, y: rnd() * h - h, r: 0, vx: 0, vy: 2 + rnd() * 3, a: 0.45 + rnd() * 0.3, seed: rnd() });
      } else if (id === "fireflies") {
        for (let i = 0; i < 14; i++)
          parts.push({ x: rnd() * w, y: rnd() * h, r: 1 + rnd() * 1.4, vx: (rnd() - 0.5) * 0.5, vy: (rnd() - 0.5) * 0.5, a: 0.6 + rnd() * 0.3, seed: rnd() * 6.283 });
      } else if (id === "warp") {
        for (let i = 0; i < 20; i++) {
          const life = 4 + rnd() * Math.max(w, h) * 0.06;
          parts.push({ x: 0, y: 0, r: life, vx: 0, vy: 0, a: 0.3 + rnd() * 0.3, seed: rnd() * 6.283, life });
        }
      }
      fxPartsRef.current = parts;
      fxSeededForRef.current = id;
    };

    let t = 0;
    let raf = 0;
    const frame = () => {
      const { w, h } = fxSizeRef.current;
      ctx.clearRect(0, 0, w, h);
      const id = effectIdRef.current;
      if (id && LIVE_EFFECTS.has(id)) {
        const moving = !reduceRef.current;
        if (moving) t += 0.016;
        if (fxSeededForRef.current !== id) seed(id);
        const col = demoDarkRef.current ? "255,255,255" : "20,20,20";
        if (id === "snow") {
          for (const p of fxPartsRef.current) {
            if (moving) {
              p.y += p.vy;
              p.x += Math.sin(t * 0.6 + p.seed) * 0.3;
              if (p.y > h) p.y -= h;
              if (p.x < -4) p.x = w + 4;
              else if (p.x > w + 4) p.x = -4;
            }
            ctx.beginPath();
            ctx.fillStyle = `rgba(${col},${p.a})`;
            ctx.arc(p.x, p.y, p.r, 0, 6.283);
            ctx.fill();
          }
        } else if (id === "matrix") {
          ctx.font = "11px monospace";
          for (const p of fxPartsRef.current) {
            if (moving) {
              p.y += p.vy;
              if (p.y > h + 12) { p.y = -12; p.seed = rnd(); }
            }
            const ch = MATRIX_GLYPHS[Math.floor(p.seed * MATRIX_GLYPHS.length) % MATRIX_GLYPHS.length];
            ctx.fillStyle = `rgba(${col},${p.a})`;
            ctx.fillText(ch, p.x, p.y);
          }
        } else if (id === "fireflies") {
          ctx.globalCompositeOperation = "lighter";
          const tint = [188, 210, 120];
          for (const p of fxPartsRef.current) {
            if (moving) {
              p.x += p.vx + Math.sin(t * 0.7 + p.seed) * 0.3;
              p.y += p.vy + Math.cos(t * 0.5 + p.seed * 1.3) * 0.3;
              if (p.x < -4) p.x = w + 4;
              else if (p.x > w + 4) p.x = -4;
              if (p.y < -4) p.y = h + 4;
              else if (p.y > h + 4) p.y = -4;
            }
            const pulse = reduceRef.current ? 0.7 : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.3 + p.seed));
            const rr = p.r * 3;
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
            g.addColorStop(0, `rgba(${tint.join(",")},${p.a * pulse})`);
            g.addColorStop(1, `rgba(${tint.join(",")},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rr, 0, 6.283);
            ctx.fill();
          }
          ctx.globalCompositeOperation = "source-over";
        } else if (id === "warp") {
          const cx = w / 2, cy = h / 2, diag = Math.hypot(w, h) * 0.5 + 10;
          ctx.lineCap = "round";
          for (const p of fxPartsRef.current) {
            const prevR = p.r;
            if (moving) {
              p.r = p.life ?? 0;
              p.life = (p.life ?? 0) * 1.06 + 0.4;
              if ((p.life ?? 0) > diag) {
                p.life = 4 + rnd() * diag * 0.3;
                p.seed = rnd() * 6.283;
                p.r = p.life;
              }
            }
            const r0 = moving ? prevR : (p.life ?? 0) * 0.94;
            const r1 = p.life ?? 0;
            const f = Math.min(1, r1 / diag);
            ctx.strokeStyle = `rgba(${col},${p.a * f})`;
            ctx.lineWidth = 0.6 + f * 1.6;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(p.seed) * r0, cy + Math.sin(p.seed) * r0);
            ctx.lineTo(cx + Math.cos(p.seed) * r1, cy + Math.sin(p.seed) * r1);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // Persistent loop driven entirely by refs, so switching effects never tears
    // down and rebuilds the rAF/ResizeObserver pair.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* draw — a small scoped canvas overlaying the stage; pointer events confined
     to the stage's own bounding rect, never the document. */
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [strokeCount, setStrokeCount] = useState(0);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = drawCanvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawCtxRef.current = ctx;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = stage.clientWidth, h = stage.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  const onDrawStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (open !== "draw") return;
    const canvas = e.currentTarget;
    canvas.setPointerCapture(e.pointerId);
    const r = canvas.getBoundingClientRect();
    drawingRef.current = true;
    lastPtRef.current = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDrawMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = drawCtxRef.current;
    if (!ctx) return;
    const r = e.currentTarget.getBoundingClientRect();
    const p = { x: e.clientX - r.left, y: e.clientY - r.top };
    const prev = lastPtRef.current ?? p;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastPtRef.current = p;
  };
  const onDrawEnd = () => {
    if (drawingRef.current) setStrokeCount((c) => c + 1);
    drawingRef.current = false;
    lastPtRef.current = null;
  };
  const clearDraw = () => {
    const canvas = drawCanvasRef.current;
    const ctx = drawCtxRef.current;
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    setStrokeCount(0);
  };

  const customized = colorActive || fontI !== 0 || effectId !== null || strokeCount > 0;
  const reset = () => {
    setColorActive(false);
    setHue(210);
    setSat(0.6);
    setVal(0.9);
    setFontI(0);
    setEffectId(null);
    clearDraw();
    setOpen(null);
    setEngaged(false);
  };

  const EffIcon = effectId ? EFFECT_ICON[effectId] : Sparkle;
  const activeFont = FONT_FACES[fontI];

  return (
    <div className="mh-base">
      <div className={cn(demoDark && "dark")}>
        <div
          ref={stageRef}
          className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-border bg-background"
        >
          {/* ambient effect — behind the sample content, scoped to this stage's own rect */}
          <canvas ref={fxCanvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-0" />

          {/* sample content the tools visibly act on */}
          <div className="relative z-10 flex h-full flex-col gap-3 p-6 pb-20">
            <h4
              className="text-[15px] font-semibold text-foreground"
              style={{ fontFamily: activeFont.css ?? undefined }}
            >
              Sample article
            </h4>
            <p
              className="max-w-[420px] text-[13.5px] leading-relaxed text-muted-foreground"
              style={{ fontFamily: activeFont.css ?? undefined }}
            >
              This paragraph is exactly what the island touches: its face, its colour, and
              whatever drifts behind it. Nothing outside this box ever moves.
            </p>
            <div
              className="mt-1 w-fit rounded-xl border border-border px-4 py-3 transition-colors duration-200"
              style={{
                background: cardBg ? rgbStr(cardBg) : "var(--card)",
                color: cardInk ? rgbStr(cardInk) : "var(--card-foreground)",
              }}
            >
              <div className="text-[13px] font-medium">Sample card</div>
              <div className="text-[11.5px] opacity-80">Recolours live, contrast stays legible.</div>
            </div>
          </div>

          {/* scribble surface — pointer events confined to this canvas/stage only */}
          <canvas
            ref={drawCanvasRef}
            aria-hidden
            onPointerDown={onDrawStart}
            onPointerMove={onDrawMove}
            onPointerUp={onDrawEnd}
            onPointerCancel={onDrawEnd}
            className={cn("absolute inset-0 z-20", open === "draw" ? "cursor-crosshair touch-none" : "pointer-events-none")}
          />

          {/* the island itself — absolute within THIS stage, never fixed/viewport-pinned */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center">
            <motion.div
              // The 0.34s "collapse first" wait is already realized in JS (the
              // setTimeout in toggleTool delays `setEngaged(false)`, which is what
              // triggers this opacity change) — this transition must NOT also carry
              // a delay, or the settle would be pushed out twice.
              animate={{ opacity: engaged ? 1 : 0.92 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="pointer-events-auto flex w-fit flex-col-reverse overflow-hidden rounded-[16px] border border-border bg-card/85 shadow-[0_14px_44px_rgba(0,0,0,0.16)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-center gap-1 p-1.5 [&>*]:shrink-0">
                <Tip label="Theme" side="top">
                  <AnimatedThemeToggler
                    theme={demoDark ? "dark" : "light"}
                    onThemeChange={(t) => setDemoDark(t === "dark")}
                    mutateDocument={false}
                    aria-label="Preview the light and dark palette"
                    className={cn(BTN, "[@media(hover:hover)]:hover:[&_svg]:rotate-[25deg]")}
                    lightIcon={<Moon size={ICON} weight="bold" />}
                    darkIcon={<Sun size={ICON} weight="bold" />}
                  />
                </Tip>
                <Tip label={open === "draw" ? "Done" : "Draw"} side="top">
                  <button
                    type="button"
                    onClick={() => toggleTool("draw")}
                    aria-label={open === "draw" ? "Stop drawing on the sample" : "Draw on the sample"}
                    aria-pressed={open === "draw"}
                    className={cn(BTN, "[@media(hover:hover)]:hover:[&_svg]:-rotate-[18deg]", open === "draw" && BTN_ON)}
                  >
                    {open === "draw" ? <X size={ICON} weight="bold" /> : <PencilSimple size={ICON} weight="bold" />}
                  </button>
                </Tip>
                <Tip label="Font" side="top">
                  <button
                    type="button"
                    onClick={() => toggleTool("font")}
                    aria-label="Choose the sample paragraph's typeface"
                    aria-expanded={open === "font"}
                    className={cn(BTN, "[@media(hover:hover)]:hover:[&_svg]:scale-[1.18]", (open === "font" || fontI !== 0) && BTN_ON)}
                  >
                    <TextAa size={ICON} weight="bold" />
                  </button>
                </Tip>
                <Tip label="Colour" side="top">
                  <button
                    type="button"
                    onClick={() => toggleTool("color")}
                    aria-label="Recolour the sample card"
                    aria-expanded={open === "color"}
                    className={cn(BTN, "[@media(hover:hover)]:hover:[&_svg]:rotate-[30deg]", (open === "color" || colorActive) && BTN_ON)}
                  >
                    <Palette size={ICON} weight={colorActive ? "fill" : "bold"} />
                  </button>
                </Tip>
                <Tip label="Effects" side="top">
                  <button
                    type="button"
                    onClick={() => toggleTool("effects")}
                    aria-label={effectId ? `Ambient effect: ${effectId}` : "Ambient background effects"}
                    aria-expanded={open === "effects"}
                    className={cn(BTN, "[@media(hover:hover)]:hover:[&_svg]:rotate-[18deg]", (open === "effects" || effectId !== null) && BTN_ON)}
                  >
                    <EffIcon size={ICON} weight="bold" />
                  </button>
                </Tip>
                <Tip label="Reset" side="top">
                  <button
                    type="button"
                    onClick={reset}
                    disabled={!customized}
                    aria-label="Reset the demo"
                    className={cn(BTN, "[@media(hover:hover)]:hover:[&_svg]:-rotate-[200deg]", "disabled:opacity-30 disabled:pointer-events-none")}
                  >
                    <ArrowsCounterClockwise size={ICON - 1} weight="bold" />
                  </button>
                </Tip>
              </div>

              <ToolbarPanel open={!!open}>
                    <div className="border-b border-border px-3 pb-2.5 pt-3">
                      {contentPanel === "draw" ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            {PEN_COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setPenColor(c)}
                                aria-label={`Pen colour ${c}`}
                                aria-pressed={penColor === c}
                                className={cn(
                                  "h-6 w-6 shrink-0 rounded-[7px] border-2 outline-none transition-transform active:scale-90",
                                  penColor === c ? "border-foreground" : "border-transparent",
                                )}
                                style={{ background: c }}
                              />
                            ))}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="text-[12px] text-muted-foreground">Scribble on the sample above</span>
                            <Tip label="Clear drawing">
                              <button
                                type="button"
                                onClick={clearDraw}
                                disabled={strokeCount === 0}
                                aria-label="Clear drawing"
                                className={TOOL}
                              >
                                <Trash size={17} weight="bold" />
                              </button>
                            </Tip>
                          </div>
                        </>
                      ) : contentPanel === "color" ? (
                        <>
                          <Tip label="Card colour">
                            <div
                              onPointerDown={dragSV}
                              onPointerMove={(e) => e.buttons === 1 && dragSV(e)}
                              className="relative h-32 w-full cursor-crosshair touch-none rounded-lg"
                              style={{ background: SV_GRAD(`hsl(${hue} 100% 50%)`) }}
                            >
                              <span
                                className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-[5px] border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
                                style={{ left: `${sat * 100}%`, top: `${(1 - val) * 100}%`, background: swatch }}
                              />
                            </div>
                          </Tip>
                          <div
                            onPointerDown={dragHue}
                            onPointerMove={(e) => e.buttons === 1 && dragHue(e)}
                            className="relative mt-2.5 h-3 w-full cursor-pointer touch-none rounded-md"
                            style={{ background: HUE_BAR }}
                          >
                            <span
                              className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-[5px] border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
                              style={{ left: `${(hue / 360) * 100}%`, background: `hsl(${hue} 100% 50%)` }}
                            />
                          </div>
                        </>
                      ) : contentPanel === "effects" ? (
                        <div className="grid grid-cols-7 gap-1">
                          {EFFECTS.map((e) => {
                            const I = EFFECT_ICON[e.id];
                            const on = effectId === e.id;
                            return (
                              <Tip key={e.id} label={e.label} className="justify-center">
                                <button
                                  type="button"
                                  onClick={() => setEffectId(on ? null : e.id)}
                                  aria-label={on ? `Turn off ${e.label}` : `Turn on ${e.label}`}
                                  aria-pressed={on}
                                  className={cn(TOOL, on && BTN_ON)}
                                >
                                  <I size={18} weight="bold" />
                                </button>
                              </Tip>
                            );
                          })}
                        </div>
                      ) : (
                        <div data-font-scroll className="flex max-h-[228px] w-[200px] flex-col gap-0.5 overflow-y-auto overscroll-contain pr-0.5 [scrollbar-width:thin]">
                          {FONT_FACES.map((f, i) => (
                            <button
                              key={f.name}
                              type="button"
                              onClick={() => setFontI(i)}
                              aria-label={`Set sample font to ${f.name}`}
                              aria-pressed={fontI === i}
                              className={cn(
                                "flex h-9 shrink-0 items-center rounded-lg px-3 text-[15px] text-muted-foreground outline-none transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] [@media(hover:hover)]:hover:bg-muted/70 [@media(hover:hover)]:hover:text-foreground",
                                fontI === i && BTN_ON,
                              )}
                              style={{ fontFamily: f.css ?? undefined }}
                            >
                              {f.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
              </ToolbarPanel>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
