"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { notify } from "@/components/notification";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useReducedMotion,
  useDragControls,
  animate,
} from "motion/react";
import confetti from "canvas-confetti";
import {
  PartyPopper,
  Shuffle,
  Palette,
  Blend,
  Scaling,
  Sun,
  Rainbow,
  CircleDashed,
  Sparkles,
  Move,
  Move3d,
  Dices,
  Replace,
  RotateCcw,
  Info,
  Copy,
  Check,
  Bell,
  BellRing,
  GripHorizontal,
  NotebookPen,
  Code2,
} from "lucide-react";
import { HueSlider } from "@/components/toolbar-support/hue-slider";
import { Aurora } from "@/components/toolbar-support/aurora";
import { BubbleField } from "@/components/toolbar-support/bubble-field";
import { cn } from "@/lib/utils";
import { useScrollHost } from "@/hooks/useScrollHost";
import { SITE_RESET_EVENT } from "@/lib/site-reset";

export type Fill = "clear" | "solid" | "gradient" | "mesh";

export type PanelState = {
  hue: number;
  sat: number;
  radius: number;
  /** How the WHOLE panel is filled. */
  fill: Fill;
  glow: boolean;
  glowStrength: number;
  aurora: boolean;
  bubbles: boolean;
  noise: boolean;
  tilt: boolean;
};

// Default = pure light/dark theme, NO colour. sat:0 makes the accent a neutral
// grey, so every accent-driven brick reads monochrome until you hit the dice.
// The only colour on first visit is the blue "UI" chip in the wordmark.
export const DEFAULT_PANEL: PanelState = {
  hue: 210,
  sat: 0,
  radius: 12,
  fill: "clear",
  glow: false,
  glowStrength: 20,
  aurora: false,
  bubbles: false,
  noise: false,
  tilt: false,
};

const CONFETTI_COLORS = ["#FF5C8A", "#FFC24B", "#4B9BFF", "#57D9A3", "#B980FF", "#FFFFFF"];
const RAINBOW = "linear-gradient(90deg,#ff3b3b,#ffcf3b,#3bff7a,#3bd7ff,#3b6bff,#c23bff,#ff3b3b)";

// A finely-tiled grain, inlined as an SVG data URI so it ships no assets.
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const sliderCls = cn(
  "h-4 w-full cursor-pointer appearance-none bg-transparent",
  "[&::-webkit-slider-runnable-track]:h-[16px] [&::-webkit-slider-runnable-track]:rounded-md [&::-webkit-slider-runnable-track]:bg-foreground/15",
  "[&::-webkit-slider-thumb]:mt-[2px] [&::-webkit-slider-thumb]:h-[12px] [&::-webkit-slider-thumb]:w-[12px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-[5px] [&::-webkit-slider-thumb]:bg-[var(--cx-accent)] [&::-webkit-slider-thumb]:shadow-[0_0_0_2px_var(--card),0_1px_3px_rgba(0,0,0,0.35)]",
  "[&::-moz-range-track]:h-[16px] [&::-moz-range-track]:rounded-md [&::-moz-range-track]:bg-foreground/15",
  "[&::-moz-range-thumb]:h-[12px] [&::-moz-range-thumb]:w-[12px] [&::-moz-range-thumb]:rounded-[5px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[var(--cx-accent)]",
);

type IconType = typeof Blend;

// Pick a legible ink (near-black or white) for text sitting ON the accent fill.
// The accent spans the whole hue wheel at a fixed 55% lightness, so white fails
// contrast on yellows/greens/cyans — derive it from the accent's real luminance.
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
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
  return [r + m, g + m, b + m];
}
function accentInk(hue: number, satPct: number): string {
  const [r, g, b] = hslToRgb(hue, satPct / 100, 0.55);
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.4 ? "#111827" : "#ffffff";
}
// Derive readable ink straight from an `hsl(h s% l%)` accent string.
function inkForAccent(accent: string): string {
  const m = accent.match(/hsl\(\s*([\d.]+)\s+([\d.]+)%/);
  return m ? accentInk(Number(m[1]), Number(m[2])) : "#ffffff";
}

/** Each brick's signature showcase interaction. Same shape, different soul. */
type Effect =
  | "rainbow"
  | "gradient"
  | "morph"
  | "glow"
  | "wave"
  | "bubbles"
  | "grain"
  | "tilt"
  | "jiggle"
  | "shake"
  | "flip"
  | "ripple"
  | "spin"
  | "confetti";

// Squared-with-rounded corners like the Chopsticks panel — never a pill. Bricks
// grow to fill their row and stretch to fill the panel height (no empty space).
const BRICK_BASE =
  "relative flex h-full min-h-[26px] w-full shrink-0 select-none items-center justify-center gap-1 rounded-[var(--cx-brad)] border px-2 text-[10.5px] font-medium outline-none transition-[color,background-color,border-color,transform] active:scale-[0.97]";
const CLIP_EFFECTS: Effect[] = ["rainbow", "gradient", "wave", "bubbles", "grain"];

type PopupId = "color" | "fill" | "radius" | "glow";
// The wordmark occupies two grid cells; these bricks fill the next 18 cells.
const BRICK_IDS = [
  "color", "fill", "radius", "glow", "aurora", "bubbles", "grain", "tilt",
  "drag", "grip", "random", "tooltip", "copy", "badge", "notify", "swap", "shuffle", "reset",
] as const;
const BOTTOM_BRICK_IDS = ["party", "notes", "library", "source"] as const;
type BrickId = (typeof BRICK_IDS | typeof BOTTOM_BRICK_IDS)[number];
const INITIAL_BRICK_ORDER: BrickId[] = [...BRICK_IDS, ...BOTTOM_BRICK_IDS];

/* Each brick has its OWN look at rest — but all colour comes from --cx-accent,
   which is a neutral grey by default, so the wall is monochrome until the dice
   floods it with a real hue. Uniqueness at rest is carried by surface, border
   and texture, not fixed colours. */
const BRICK_REST: Record<BrickId, { className: string; style?: React.CSSProperties }> = {
  color: {
    className: "border-white/25 text-foreground dark:border-white/15",
    style: { background: "linear-gradient(90deg, rgba(128,128,128,0.16), rgba(128,128,128,0.04), rgba(128,128,128,0.16))" },
  },
  fill: {
    className: "border-transparent text-foreground",
    style: { background: "linear-gradient(120deg, color-mix(in srgb, var(--cx-accent) 42%, transparent), transparent)" },
  },
  radius: { className: "border-dashed border-foreground/35 bg-background/40 text-foreground/85" },
  glow: {
    className: "border-transparent text-foreground",
    style: { background: "color-mix(in srgb, var(--cx-accent) 15%, var(--card))" },
  },
  aurora: {
    className: "border-white/20 text-foreground/85",
    style: { background: "linear-gradient(120deg, color-mix(in srgb, var(--cx-accent) 30%, transparent), transparent 72%)" },
  },
  bubbles: {
    className: "border-white/20 text-foreground/85",
    style: {
      backgroundColor: "color-mix(in srgb, var(--cx-accent) 14%, var(--card))",
      backgroundImage:
        "radial-gradient(circle at 24% 66%, rgba(255,255,255,0.28) 2px, transparent 2.6px), radial-gradient(circle at 66% 36%, rgba(255,255,255,0.22) 2px, transparent 2.6px), radial-gradient(circle at 48% 82%, rgba(255,255,255,0.18) 1.6px, transparent 2.2px)",
    },
  },
  grain: { className: "border-foreground/15 text-foreground/80", style: { background: "var(--muted)" } },
  tilt: {
    className: "border-white/20 text-foreground/85",
    style: {
      background: "linear-gradient(180deg, rgba(255,255,255,0.14), transparent 60%)",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -3px 6px rgba(0,0,0,0.12)",
    },
  },
  drag: { className: "border-border border-l-[3px] border-l-foreground/45 bg-background/50 text-foreground/80" },
  grip: { className: "border-dashed border-foreground/30 bg-background/55 text-foreground/85" },
  swap: {
    className: "border-border text-foreground/85",
    style: { background: "linear-gradient(105deg, var(--muted) 0%, var(--muted) 48%, color-mix(in srgb, var(--cx-accent) 26%, var(--card)) 52%)" },
  },
  tooltip: { className: "border-foreground/25 border-double bg-background/55 text-foreground/85" },
  copy: { className: "border-border bg-background/60 text-foreground/85" },
  badge: { className: "border-border bg-background/60 text-foreground/85" },
  notify: { className: "border-border bg-background/60 text-foreground/85" },
  reset: { className: "border-border bg-background/60 text-foreground/85" },
  shuffle: { className: "border-border bg-background/60 text-foreground/85" },
  random: {
    className: "border-white/20 text-foreground/85",
    style: {
      backgroundColor: "var(--card)",
      backgroundImage:
        "radial-gradient(circle at 20% 32%, var(--cx-accent) 2px, transparent 2.6px), radial-gradient(circle at 72% 60%, var(--cx-accent) 2px, transparent 2.6px), radial-gradient(circle at 46% 82%, var(--cx-accent) 2px, transparent 2.6px), radial-gradient(circle at 86% 26%, var(--cx-accent) 2px, transparent 2.6px)",
    },
  },
  // Party keeps a live rainbow no matter what — the one always-colour brick
  // besides the "UI" chip, even in the monochrome default.
  party: {
    className: "border-transparent text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.55)]",
    style: { background: RAINBOW, backgroundSize: "150% 100%" },
  },
  library: { className: "border-transparent bg-foreground text-background hover:bg-foreground/90" },
  notes: { className: "border-border bg-background/60 text-foreground/85" },
  source: { className: "border-border bg-background/60 text-foreground/85" },
};

function LibraryLinkBrick({
  href,
  label,
  icon: Icon,
  rest,
  external = false,
}: {
  href: string;
  label: string;
  icon: IconType;
  rest: { className: string; style?: React.CSSProperties };
  external?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className={cn(BRICK_BASE, rest.className)}
      style={rest.style}
    >
      <Icon size={13} strokeWidth={2.2} className="shrink-0" />
      {label}
    </Link>
  );
}


/* ── The one brick shape, many different souls ────────────────────────────
   Every element in the wall is this identical rounded-rectangle button, but a
   distinct rest surface (from BRICK_REST) plus its own showcase interaction on
   hover / press. Same shape, so the wall stays neat; unique design + effect, so
   each tile teaches a different trick. */
function EffectButton({
  icon: Icon,
  label,
  effect,
  accent,
  rest,
  active,
  activeTone,
  onClick,
  title,
  reduce,
}: {
  icon: IconType;
  label: string;
  effect: Effect;
  accent: string;
  rest: { className: string; style?: React.CSSProperties };
  active?: boolean;
  activeTone?: "accent" | "green";
  onClick: () => void;
  title?: string;
  reduce: boolean;
}) {
  const [hover, setHover] = useState(false);
  const [ring, setRing] = useState(0);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 250, damping: 18 });
  const sry = useSpring(ry, { stiffness: 250, damping: 18 });
  const clip = CLIP_EFFECTS.includes(effect);
  const ink = inkForAccent(accent);

  const onMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (effect !== "tilt") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 22);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 22);
  };
  const onLeave = () => {
    setHover(false);
    if (effect === "tilt") {
      rx.set(0);
      ry.set(0);
    }
  };
  const onPress = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (effect === "ripple") setRing((v) => v + 1);
    if (effect === "confetti" && !reduce) {
      const r = e.currentTarget.getBoundingClientRect();
      const x = (r.left + r.width / 2) / window.innerWidth;
      const y = (r.top + r.height / 2) / window.innerHeight;
      const common = { colors: CONFETTI_COLORS, gravity: 1.05, scalar: 0.9, ticks: 240, startVelocity: 50 };
      confetti({ ...common, particleCount: 60, angle: 90, spread: 120, origin: { x, y } });
      confetti({ ...common, particleCount: 24, angle: 60, spread: 55, origin: { x, y } });
      confetti({ ...common, particleCount: 24, angle: 120, spread: 55, origin: { x, y } });
    }
    onClick();
  };

  const style: React.CSSProperties = {
    ...rest.style,
    ...(active
      ? activeTone === "green"
        ? { background: "#16a34a", color: "#ffffff", borderColor: "transparent" }
        : { background: accent, color: ink, borderColor: "transparent" }
      : {}),
    ...(effect === "tilt" ? ({ rotateX: srx, rotateY: sry, transformPerspective: 500 } as React.CSSProperties) : {}),
  };

  const animate = reduce
    ? undefined
    : effect === "glow"
      ? { boxShadow: hover ? `0 0 16px 2px ${accent}` : "0 0 0px 0px rgba(0,0,0,0)" }
      : effect === "morph"
        ? { borderRadius: hover ? 3 : 8 }
        : effect === "jiggle"
          ? hover ? { rotate: [0, -3, 3, -2, 2, 0] } : { rotate: 0 }
          : effect === "ripple"
            ? { scale: hover ? 1.04 : 1 }
            : undefined;

  const transition =
    effect === "jiggle" && hover
      ? { duration: 0.5, repeat: Infinity, ease: "easeInOut" as const }
      : effect === "glow"
        ? { duration: 0.3, ease: "easeOut" as const }
        : { type: "spring" as const, stiffness: 400, damping: 26 };

  return (
    <motion.button
      type="button"
      onClick={onPress}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={onLeave}
      onMouseMove={onMove}
      title={title}
      aria-pressed={active}
      style={style}
      animate={animate}
      transition={transition}
      whileTap={reduce ? undefined : { scale: 0.96 }}
      className={cn(BRICK_BASE, clip && "overflow-hidden", rest.className)}
    >
      {effect === "rainbow" && (
        <motion.span aria-hidden className="absolute inset-0" style={{ background: RAINBOW }}
          animate={{ opacity: hover ? 0.85 : 0 }} transition={{ duration: 0.25 }} />
      )}
      {effect === "gradient" && (
        <motion.span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(120deg, ${accent}, transparent)` }}
          animate={{ opacity: hover ? 0.9 : 0 }} transition={{ duration: 0.25 }} />
      )}
      {effect === "bubbles" && hover && <BubbleField color={accent} count={7} rise={38} />}
      {effect === "grain" && (
        <motion.span aria-hidden className="absolute inset-0 mix-blend-overlay"
          style={{ backgroundImage: NOISE, backgroundSize: "90px 90px" }}
          animate={{ opacity: hover ? 0.5 : 0.16 }} transition={{ duration: 0.2 }} />
      )}
      {effect === "ripple" && ring > 0 && (
        <motion.span key={ring} aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ border: `2px solid ${accent}` }}
          initial={{ scale: 0.4, opacity: 0.7 }} animate={{ scale: 4, opacity: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} />
      )}

      <motion.span
        aria-hidden
        className="relative z-10 flex shrink-0"
        animate={
          reduce
            ? undefined
            : effect === "spin"
              ? { rotate: hover ? -360 : 0 }
              : effect === "flip"
                ? { rotateY: hover ? 180 : 0 }
                : effect === "shake"
                  ? hover ? { rotate: [0, -18, 18, -12, 12, 0] } : { rotate: 0 }
                  : { rotate: 0 }
        }
        transition={effect === "shake" && hover ? { duration: 0.5, repeat: Infinity } : { type: "spring", stiffness: 300, damping: 20 }}
      >
        <Icon size={12} strokeWidth={2.3} />
      </motion.span>
      <span className="relative z-10">{label}</span>
    </motion.button>
  );
}

function PopupSlider({
  icon: Icon,
  label,
  min,
  max,
  value,
  onChange,
}: {
  icon: IconType;
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
        <Icon size={11} /> {label}
      </span>
      <input type="range" min={min} max={max} value={value} aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))} className={sliderCls} />
    </div>
  );
}

/** A brick whose click opens a small popover of controls anchored beneath it. */
function PopupBrick({
  icon,
  label,
  effect,
  accent,
  rest,
  active,
  open,
  onToggle,
  reduce,
  children,
}: {
  icon: IconType;
  label: string;
  effect: Effect;
  accent: string;
  rest: { className: string; style?: React.CSSProperties };
  active?: boolean;
  open: boolean;
  onToggle: () => void;
  reduce: boolean;
  children: React.ReactNode;
}) {
  return (
    <div data-cx-popup className="relative flex w-full">
      <EffectButton icon={icon} label={label} effect={effect} accent={accent} rest={rest} active={active || open} onClick={onToggle} reduce={reduce} />
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="absolute left-0 top-[calc(100%+6px)] z-40 w-[min(13rem,78vw)] origin-top-left rounded-xl border border-border bg-card/95 p-3 shadow-[0_18px_44px_rgba(0,0,0,0.24)] backdrop-blur-xl"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const FILL_OPTS: { value: Fill; label: string }[] = [
  { value: "solid", label: "Flat" },
  { value: "gradient", label: "Grad" },
  { value: "mesh", label: "Mesh" },
  { value: "clear", label: "Clear" },
];

/* Real UI-element bricks (not panel editors) — they showcase everyday patterns. */
function TooltipBrick() {
  const [hover, setHover] = useState(false);
  return (
    <div className="relative flex w-full">
      <button
        type="button"
        onClick={() => {}}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className={cn(BRICK_BASE, BRICK_REST.tooltip.className)}
      >
        <Info size={12} strokeWidth={2.3} className="shrink-0" /> Tooltip
      </button>
      <AnimatePresence>
        {hover && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 4, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.9 }}
            transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-none absolute bottom-[calc(100%+7px)] left-1/2 z-40 origin-bottom -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10px] font-medium text-background shadow-[0_8px_20px_rgba(0,0,0,0.28)]"
          >
            just a tooltip
            <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1 rotate-45 bg-foreground" />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    // Some embedded and permission-restricted browsers expose the API but reject
    // the write. Fall through to the legacy selection path instead of losing the
    // user's copy action and its feedback.
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("Clipboard copy was rejected");
}

function CopyBrick({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await copyText(code);
        } catch {
          return;
        }
        setCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      }}
      aria-live="polite"
      className={cn(BRICK_BASE, copied ? "border-transparent bg-emerald-500 text-white" : BRICK_REST.copy.className)}
    >
      {copied ? <Check size={12} strokeWidth={2.6} className="shrink-0" /> : <Copy size={12} strokeWidth={2.3} className="shrink-0" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function PersistentDragBrick({ reduce, accent, radius, rest }: { reduce: boolean; accent: string; radius: number; rest: { className: string; style?: React.CSSProperties } }) {
  const [detached, setDetached] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [dragRoot, setDragRoot] = useState<HTMLElement | null>(null);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);
  const detachedRef = useRef<typeof detached>(null);
  const homeRef = useRef<HTMLDivElement>(null);

  // The detached brick must escape the zoomed page body while remaining anchored
  // to document coordinates after it is dropped. A dedicated host under <html>
  // keeps the site's colour/effect/font switches from reaching it. The host
  // itself must stack above the panel; a z-index on its child cannot escape an
  // unlayered, isolated parent stacking context.
  useEffect(() => {
    const root = document.createElement("div");
    root.setAttribute("data-cx-detached-drag-root", "");
    root.className = "mh-base";
    root.style.position = "absolute";
    root.style.left = "0";
    root.style.top = "0";
    root.style.width = "100%";
    root.style.height = "0";
    root.style.zIndex = "90"; // panel tops out at 80; toolbar starts at 300
    root.style.isolation = "isolate";
    root.style.pointerEvents = "none";
    document.documentElement.appendChild(root);
    const frame = window.requestAnimationFrame(() => setDragRoot(root));
    return () => {
      window.cancelAnimationFrame(frame);
      root.remove();
    };
  }, []);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!dragRef.current || !detachedRef.current) return;
      const next = {
        ...detachedRef.current,
        left: event.clientX + window.scrollX - dragRef.current!.dx,
        top: event.clientY + window.scrollY - dragRef.current!.dy,
      };
      detachedRef.current = next;
      setDetached(next);
    };
    const up = () => {
      const current = detachedRef.current;
      const home = homeRef.current?.getBoundingClientRect();
      if (current && home) {
        if (Math.hypot(current.left - (home.left + window.scrollX), current.top - (home.top + window.scrollY)) <= 28) {
          detachedRef.current = null;
          setDetached(null);
        }
      }
      dragRef.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.currentTarget.querySelector("button") ?? event.currentTarget;
    const rect = target.getBoundingClientRect();
    dragRef.current = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    const next = { left: rect.left + window.scrollX, top: rect.top + window.scrollY, width: rect.width, height: rect.height };
    detachedRef.current = next;
    setDetached(next);
  };

  const node = (
    <div
      onPointerDown={beginDrag}
      className={cn("relative flex w-full touch-none", detached && "cursor-grabbing")}
      style={{
        ["--cx-accent" as string]: accent,
        ["--cx-brad" as string]: `${radius}px`,
        ...(detached ? { width: `${detached.width}px`, minWidth: `${detached.width}px`, height: `${detached.height}px`, flex: "none" } : {}),
      }}
    >
      <EffectButton icon={Move} label="Drag" effect="jiggle" accent={accent} rest={rest} reduce={reduce} onClick={() => {}} />
    </div>
  );

  if (!detached) return <div ref={homeRef} className="h-full w-full">{node}</div>;
  return (
    <>
      <div ref={homeRef} className="h-full w-full" aria-hidden />
      {dragRoot && createPortal(
        <div
          className="mh-base absolute"
          data-cx-detached-drag
          style={{
            left: detached.left,
            top: detached.top,
            width: detached.width,
            minWidth: detached.width,
            height: detached.height,
            pointerEvents: "auto",
          }}
        >
          {node}
        </div>,
        dragRoot,
      )}
    </>
  );
}

function BadgeBrick() {
  const [count, setCount] = useState(3);
  return (
    <button
      type="button"
      onClick={() => setCount((c) => c + 1)}
      className={cn(BRICK_BASE, "relative", BRICK_REST.badge.className)}
    >
      <Bell size={12} strokeWidth={2.3} className="shrink-0" /> Alerts
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF3B30] px-1 text-[9px] font-bold leading-none text-white shadow-[0_1px_4px_rgba(0,0,0,0.25)]">
          {count}
        </span>
      )}
    </button>
  );
}

/**
 * NotifyBrick — the "Notify" element fires a real, site-wide notification that
 * rises from the bottom of the screen and looks like it came from Samuel's
 * memoji (avatar + iMessage bubble). Portalled to the body so it floats over the
 * whole page. Enter springs up from below; exit is snappier (Emil). Auto-dismiss.
 */
function NotifyBrick() {
  const fire = () => notify.samuel("This is just a notification.");
  return (
    <button type="button" onClick={fire} className={cn(BRICK_BASE, BRICK_REST.notify.className)}>
      <BellRing size={12} strokeWidth={2.3} className="shrink-0" /> Notify
    </button>
  );
}

/**
 * Document-space rect of the panel's grid slot, in the coordinate space the
 * portaled (position:absolute, offsetParent = <body>) panel actually consumes.
 * On mobile <body> carries `zoom: var(--mobile-zoom)` (< 1 below a 390px phone,
 * e.g. 0.96 on an iPhone SE), and CSS zoom scales an absolutely-positioned child
 * of <body>: the browser reads its left/top/size in the body's PRE-zoom layout
 * space, then paints it scaled. `getBoundingClientRect()` returns POST-zoom
 * (visual) pixels, so feeding those straight in lands the panel short by the zoom
 * factor — off its slot, covering the tile above. Dividing by the zoom converts
 * visual → layout space so the panel sits exactly on its slot at every width.
 * On desktop the zoom is 1, so this is a no-op. `getBoundingClientRect` (not
 * `offsetTop`) is used so the value tracks the slot's rendered position.
 */
function measureAnchorRect(el: HTMLElement) {
  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const z = parseFloat(body.zoom) || parseFloat(root.getPropertyValue("--mobile-zoom")) || 1;
  const r = el.getBoundingClientRect();
  return {
    left: (r.left + window.scrollX) / z,
    top: (r.top + window.scrollY) / z,
    width: r.width / z,
    height: r.height / z,
  };
}

/**
 * The "UI Components" tile IS the library, running live. The whole panel is one
 * packed wall of rounded-rectangle bricks with no empty space — same shape,
 * but each with its own rest surface AND its own showcase effect (rainbow,
 * glow, water, bubbles, tilt, flip, ripple, confetti…). On first visit it's
 * pure light/dark theme, monochrome: the only colour is the blue "UI" chip in
 * the wordmark. The dice floods real colour in (hue, saturation, radius, fill).
 * Nothing shows a slider until you ask: Color / Radius / Glow / Water / Fill
 * bricks pop a little control panel. Hovering the "UI" wordmark reveals
 * "Components" and reflows the wall to make room. Shuffle re-arranges every
 * brick. Deeper controls drive the real registry components — waving water,
 * rising bubbles, drag-me-anywhere (release, it stays where it was dropped until Reset).
 */
export function ComponentsEditorCard({
  panel,
  onChange,
  onDraggingChange,
}: {
  panel: PanelState;
  onChange: (next: PanelState) => void;
  onDraggingChange?: (dragging: boolean) => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const overlayHost = useScrollHost();

  const [order, setOrder] = useState<BrickId[]>(INITIAL_BRICK_ORDER);
  const [popup, setPopup] = useState<PopupId | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragResetKey, setDragResetKey] = useState(0);

  // Grip drag handle: only the Grip brick starts a free-drag of the whole panel;
  // px/py hold its position so Reset can spring it home to its grid slot.
  const dragControls = useDragControls();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const [positionChanged, setPositionChanged] = useState(false);
  const updatePositionHint = () => setPositionChanged(Math.hypot(px.get(), py.get()) > 3);
  useMotionValueEvent(px, "change", updatePositionHint);
  useMotionValueEvent(py, "change", updatePositionHint);

  // The panel is PORTALED to <body> and positioned over this placeholder, so it
  // escapes `<main>`'s `overflow-x-clip` (the 1152px canvas edge) and can be
  // dragged into the empty gutters without being clipped. The placeholder holds
  // the panel's slot in the projects grid; we track its document-space rect.
  const anchorRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const measure = () => setRect(measureAnchorRect(el));
    measure();
    window.addEventListener("resize", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(document.body); // content above shifts → the slot moves
    return () => { window.removeEventListener("resize", measure); ro.disconnect(); };
  }, []);

  const accent = `hsl(${panel.hue} ${panel.sat}% 55%)`;
  const accent2 = `hsl(${(panel.hue + 42) % 360} ${panel.sat}% 58%)`;
  const accent3 = `hsl(${(panel.hue + 312) % 360} ${panel.sat}% 62%)`;
  const onFill = panel.fill !== "clear";
  const bubbleColor = onFill ? "#ffffff" : accent;
  const ink = accentInk(panel.hue, panel.sat);

  const set = (patch: Partial<PanelState>) => onChange({ ...panel, ...patch });
  const restOf = (id: BrickId) => BRICK_REST[id];

  // whole-tile tilt (its own transform, independent of the drag wrapper)
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 18 });
  const sry = useSpring(ry, { stiffness: 200, damping: 18 });
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panel.tilt) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 12);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 12);
  };
  const resetTilt = () => {
    rx.set(0);
    ry.set(0);
  };

  // Close any open popup on an outside pointer-down. The tile carries a transform
  // (tilt) which traps position:fixed, so a nested backdrop can't cover the
  // viewport — a document listener is the reliable close.
  useEffect(() => {
    if (!popup) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest?.("[data-cx-popup]")) setPopup(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [popup]);

  // Smooth, barely-there settle for the shuffle reflow (Emil: subtle spring, no wobble).
  const layoutTransition = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 460, damping: 42, mass: 0.8 };

  // Shuffle the upper wall while leaving the four bottom slots in place.
  const shuffleArrangement = () => {
    setPopup(null);
    setOrder((prev) => {
      const next = [...prev];
      for (let i = BRICK_IDS.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  // Reset restores BOTH the default panel style AND the default button arrangement.
  const resetAll = useCallback(() => {
    onChange(DEFAULT_PANEL);
    setOrder([...INITIAL_BRICK_ORDER]);
    setPopup(null);
    setDragResetKey((key) => key + 1);
    setDragging(false);
    onDraggingChange?.(false);
    // spring the panel back to its original spot in the projects section
    if (reduce) {
      px.set(0);
      py.set(0);
    } else {
      animate(px, 0, { type: "spring", stiffness: 380, damping: 34 });
      animate(py, 0, { type: "spring", stiffness: 380, damping: 34 });
    }
  }, [onChange, onDraggingChange, px, py, reduce]);
  useEffect(() => {
    window.addEventListener(SITE_RESET_EVENT, resetAll);
    return () => window.removeEventListener(SITE_RESET_EVENT, resetAll);
  }, [resetAll]);

  const startParty = () => {
    const common = { colors: CONFETTI_COLORS, gravity: 1.05, scalar: 0.9, ticks: 180, startVelocity: 48 };
    confetti({ ...common, particleCount: 90, angle: 90, spread: 150, origin: { x: 0.5, y: 0.28 } });
    confetti({ ...common, particleCount: 55, angle: 60, spread: 75, origin: { x: 0.08, y: 0.42 } });
    confetti({ ...common, particleCount: 55, angle: 120, spread: 75, origin: { x: 0.92, y: 0.42 } });
  };

  const swapBrick = () => {
    setPopup(null);
    setOrder((prev) => {
      const from = prev.indexOf("swap");
      // The wordmark fills two cells, so each brick's vertical neighbour is
      // four entries away. At the bottom edge, clicking Swap moves it back up.
      const to = from < BRICK_IDS.length ? from + 4 : from - 4;
      if (from < 0 || to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  };

  const panelCode = `import { ComponentsPanel } from "@/components/components-panel";\n\nexport function Example() {\n  return (\n    <ComponentsPanel\n      hue={${panel.hue}}\n      saturation={${panel.sat}}\n      radius={${panel.radius}}\n      fill="${panel.fill}"\n      glow={${panel.glow}}\n      aurora={${panel.aurora}}\n      bubbles={${panel.bubbles}}\n      noise={${panel.noise}}\n      tilt={${panel.tilt}}\n      buttons={[${order.map((id) => `"${id}"`).join(", ")}]}/>\n  );\n}`;

  const togglePopup = (id: PopupId) => {
    setPopup((cur) => (cur === id ? null : id));
  };

  const rollDice = () => {
    set({
      hue: Math.floor(Math.random() * 360),
      sat: 62 + Math.floor(Math.random() * 38),
      radius: 4 + Math.floor(Math.random() * 22),
      fill: FILL_OPTS[Math.floor(Math.random() * 3)].value,
    });
  };

  const fillBackground =
    panel.fill === "solid"
      ? accent
      : panel.fill === "gradient"
        ? `linear-gradient(140deg, ${accent}, ${accent2})`
        : panel.fill === "mesh"
          ? `radial-gradient(60% 65% at 12% 18%, ${accent}, transparent 62%), radial-gradient(55% 60% at 88% 12%, ${accent2}, transparent 60%), radial-gradient(75% 75% at 72% 96%, ${accent3}, transparent 62%), linear-gradient(140deg, hsl(${panel.hue} ${panel.sat}% 55% / 0.28), hsl(${(panel.hue + 42) % 360} ${panel.sat}% 58% / 0.2))`
          : undefined;

  /* ── one node per brick id ── */
  const brickNode = (id: BrickId) => {
    switch (id) {
      case "random":
        return (
          <EffectButton icon={Dices} label="Random" effect="shake" accent={accent} rest={restOf("random")} reduce={reduce} onClick={rollDice} />
        );
      case "reset":
        return (
          <EffectButton icon={RotateCcw} label="Reset" effect="spin" accent={accent}
            rest={{ ...restOf("reset"), className: cn(restOf("reset").className, "cx-position-reset", positionChanged && "cx-position-reset-needed") }}
            title={positionChanged ? "Return the panel to its starting position and reset its appearance" : undefined}
            reduce={reduce} onClick={resetAll} />
        );
      case "color":
        return (
          <PopupBrick icon={Palette} label="Color" effect="rainbow" accent={accent} rest={restOf("color")} reduce={reduce} open={popup === "color"} onToggle={() => togglePopup("color")}>
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-col gap-1">
                <span className="text-[10.5px] text-muted-foreground">Hue</span>
                <HueSlider value={panel.hue} saturation={panel.sat || 85} onChange={(v) => set({ hue: v, sat: panel.sat || 85 })} />
              </div>
              <PopupSlider icon={Blend} label="Saturation" min={0} max={100} value={panel.sat}
                onChange={(v) => set({ sat: v })} />
            </div>
          </PopupBrick>
        );
      case "fill":
        return (
          <PopupBrick icon={Blend} label="Fill" effect="gradient" accent={accent} rest={restOf("fill")} reduce={reduce} active={onFill} open={popup === "fill"} onToggle={() => togglePopup("fill")}>
            <div className="flex flex-col gap-1.5">
              <span className="text-[10.5px] text-muted-foreground">Panel fill</span>
              <div className="grid grid-cols-2 gap-1.5">
                {FILL_OPTS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => set({ fill: o.value, sat: panel.sat || 85 })}
                    aria-pressed={panel.fill === o.value}
                    style={panel.fill === o.value ? { color: ink } : undefined}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-[color,background-color,border-color,box-shadow] duration-150",
                      panel.fill === o.value
                        ? "border-transparent bg-[var(--cx-accent)] shadow-[0_1px_8px_var(--cx-accent)]"
                        : "border-border bg-background/50 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </PopupBrick>
        );
      case "radius":
        return (
          <PopupBrick icon={Scaling} label="Radius" effect="ripple" accent={accent} rest={restOf("radius")} reduce={reduce} open={popup === "radius"} onToggle={() => togglePopup("radius")}>
            <PopupSlider icon={Scaling} label="Corner radius" min={0} max={26} value={panel.radius}
              onChange={(v) => set({ radius: v })} />
          </PopupBrick>
        );
      case "glow":
        return (
          <PopupBrick icon={Sun} label="Glow" effect="glow" accent={accent} rest={restOf("glow")} reduce={reduce} active={panel.glow} open={popup === "glow"} onToggle={() => togglePopup("glow")}>
            <PopupSlider icon={Sun} label="Glow strength" min={0} max={40} value={panel.glowStrength}
              onChange={(v) => set({ glowStrength: v, glow: v > 0, sat: panel.sat || 85 })} />
          </PopupBrick>
        );
      case "aurora":
        return (
          <EffectButton icon={Rainbow} label="Aurora" effect="gradient" accent={accent} rest={restOf("aurora")} reduce={reduce} active={panel.aurora}
            onClick={() => set({ aurora: !panel.aurora, sat: panel.sat || 85 })} />
        );
      case "bubbles":
        return (
          <EffectButton icon={CircleDashed} label="Bubbles" effect="bubbles" accent={accent} rest={restOf("bubbles")} reduce={reduce} active={panel.bubbles}
            onClick={() => set({ bubbles: !panel.bubbles })} />
        );
      case "grain":
        return (
          <EffectButton icon={Sparkles} label="Grain" effect="grain" accent={accent} rest={restOf("grain")} reduce={reduce} active={panel.noise}
            onClick={() => set({ noise: !panel.noise })} />
        );
      case "tilt":
        return (
          <EffectButton icon={Move3d} label="Tilt" effect="tilt" accent={accent} rest={restOf("tilt")} reduce={reduce} active={panel.tilt} activeTone="green"
            onClick={() => { set({ tilt: !panel.tilt }); resetTilt(); }} />
        );
      case "drag":
        return <PersistentDragBrick key={`drag-${dragResetKey}`} reduce={reduce} accent={accent} radius={Math.min(panel.radius, 13)} rest={restOf("drag")} />;
      case "grip":
        // A live drag handle — press and drag it to move the WHOLE panel anywhere
        // (it stays where dropped). No toggle; Reset springs it back home.
        return (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dragControls.start(e);
            }}
            aria-label="Drag the panel"
            className={cn(BRICK_BASE, restOf("grip").className, "cursor-grab touch-none active:cursor-grabbing")}
          >
            <GripHorizontal size={13} strokeWidth={2.3} className="shrink-0" /> Grip
          </button>
        );
      case "swap":
        return (
          <EffectButton icon={Replace} label="Swap" effect="flip" accent={accent} rest={restOf("swap")} reduce={reduce}
            title={order.indexOf("swap") < BRICK_IDS.length ? "Swap with button below" : "Swap with button above"}
            onClick={swapBrick} />
        );
      case "tooltip":
        return <TooltipBrick />;
      case "copy":
        return <CopyBrick code={panelCode} />;
      case "badge":
        return <BadgeBrick />;
      case "notify":
        return <NotifyBrick />;
      case "party":
        return (
          <EffectButton icon={PartyPopper} label="Party" effect="confetti" accent={accent} rest={restOf("party")} reduce={reduce}
            onClick={startParty} />
        );
      case "shuffle":
        return (
          <EffectButton icon={Shuffle} label="Shuffle" effect="spin" accent={accent} rest={restOf("shuffle")} reduce={reduce} onClick={shuffleArrangement} />
        );
      case "library":
        return <LibraryLinkBrick href="https://ui.samhc.us" label="Examples" icon={Code2} rest={restOf("library")} external />;
      case "notes":
        return <LibraryLinkBrick href="https://ui.samhc.us/notes" label="Notes" icon={NotebookPen} rest={restOf("notes")} />;
      case "source":
        return <LibraryLinkBrick href="https://github.com/samhcus/ui-components" label="Source" icon={Code2} rest={restOf("source")} external />;
    }
  };

  return (
    <>
      {/* Holds the panel's slot in the grid; the real panel is portaled over it. */}
      <div ref={anchorRef} className="h-full w-full" aria-hidden />
      {rect && !overlayHost && createPortal(
        <motion.div
          data-cx-panel
          drag
          dragControls={dragControls}
          dragListener={false}
          dragMomentum={false}
          dragElastic={0}
          style={{ position: "absolute", left: rect.left, top: rect.top, width: rect.width, height: rect.height, x: px, y: py }}
          onDragStart={() => { setDragging(true); onDraggingChange?.(true); }}
          onDragEnd={() => { setDragging(false); onDraggingChange?.(false); }}
          whileDrag={{ scale: 1.02 }}
          className={cn(dragging ? "z-[80]" : "z-[20]")}
        >
      <motion.div
        onPointerMove={onPointerMove}
        onPointerLeave={resetTilt}
        style={{
          rotateX: srx,
          rotateY: sry,
          transformPerspective: 900,
          borderRadius: `${panel.radius}px`,
          ["--cx-accent" as string]: accent,
          ["--cx-brad" as string]: `${Math.min(panel.radius, 13)}px`,
          boxShadow: panel.glow
            ? `0 0 ${panel.glowStrength}px ${Math.round(panel.glowStrength * 0.35)}px color-mix(in srgb, ${accent} 55%, transparent)`
            : undefined,
        }}
        className="group relative flex h-full w-full flex-col border border-border/60 bg-card/50 text-left backdrop-blur-[3px]"
      >
        {/* effects layer — clipped to the panel's rounded corners; popups live in
            the un-clipped root above, so they can still overflow the tile. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          {fillBackground && <div className="absolute inset-0" style={{ background: fillBackground }} />}
          {panel.aurora && <Aurora colors={[accent, accent2, accent3]} blur={46} />}
          {panel.bubbles && <BubbleField key="panel-bubbles" color={bubbleColor} count={20} rise={230} className="z-[1]" />}
          {panel.noise && (
            <div className="absolute inset-0 opacity-[0.14] mix-blend-overlay" style={{ backgroundImage: NOISE, backgroundSize: "120px 120px" }} />
          )}
        </div>

        {/* One packed wall: the wordmark spans two cells, then all bricks share
            a four-column grid so Swap can trade places with its neighbour.
            Shuffle leaves the bottom four slots in place; Reset restores all.
            mh-base sits HERE, not on the tile: the bricks and their popups stay
            in the true theme palette + Inter, while the panel surface behind
            them still takes the site-wide colour/text toggles. */}
        <div className="mh-base relative z-10 grid h-full min-h-0 flex-1 grid-cols-4 grid-rows-[repeat(6,minmax(0,1fr))] gap-1 p-2">
          {/* The wordmark is pinned top-left; the last four bricks fill row six. */}
          <motion.div layout key="wm" className="col-span-2 flex min-w-0" transition={layoutTransition}>
            <Link
              href="https://ui.samhc.us"
              aria-label="UI Components"
              className="cx-wiggle mh-base relative flex h-full min-h-[26px] w-full min-w-0 items-center gap-[0.35em] overflow-visible rounded-[var(--cx-brad)] border border-border bg-card px-2 font-[family-name:var(--font-nunito)] font-extrabold leading-none tracking-tight text-foreground outline-none"
            >
              <span className="inline-flex shrink-0 items-center rounded-[0.28em] bg-[#3B82F6] px-[0.32em] py-[0.16em] text-[17px] font-bold leading-none text-white">UI</span>
              <span className="whitespace-nowrap text-[15px] leading-none text-muted-foreground">Components</span>
              <span className="cx-beta-tint pointer-events-none absolute -right-[6px] -top-[6px] z-20 rounded-[4px] border px-[4px] py-[2px] text-[8px] font-bold leading-none text-[#7c2d12]">beta</span>
            </Link>
          </motion.div>
          {order.map((id) => (
            <motion.div
              key={id}
              layout
              className="flex min-w-0"
              transition={layoutTransition}
            >
              {brickNode(id)}
            </motion.div>
          ))}
        </div>
      </motion.div>
        </motion.div>,
        document.body,
      )}
    </>
  );
}
