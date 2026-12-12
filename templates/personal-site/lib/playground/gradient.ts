import { encode } from "qss";

/**
 * The gradient toy's data model. Fully separate from the 3D BadgeConfig — a
 * gradient is a 2D thing (CSS + canvas), no three.js. Shared only by the
 * gradient scene and its exports.
 */
export type GradientType = "linear" | "radial" | "conic";

export type GradientStop = {
  /** Hex color. */
  color: string;
  /** Position along the gradient, 0–100. */
  pos: number;
};

export type GradientConfig = {
  type: GradientType;
  /** Degrees. Used by linear + conic; ignored by radial. */
  angle: number;
  /** Two or more stops. Rendered in position order. */
  stops: GradientStop[];
};

export const GRADIENT_TYPES: { value: GradientType; label: string }[] = [
  { value: "linear", label: "Linear" },
  { value: "radial", label: "Radial" },
  { value: "conic", label: "Conic" },
];

export const DEFAULT_GRADIENT: GradientConfig = {
  type: "linear",
  angle: 135,
  stops: [
    { color: "#111111", pos: 0 },
    { color: "#6B7280", pos: 100 },
  ],
};

/** Named starting points. A gradient tool is about color, so these carry it. */
export const GRADIENT_PRESETS: { name: string; config: GradientConfig }[] = [
  { name: "Ink", config: { type: "linear", angle: 135, stops: [{ color: "#111111", pos: 0 }, { color: "#434343", pos: 100 }] } },
  { name: "Paper", config: { type: "linear", angle: 135, stops: [{ color: "#FAFAF9", pos: 0 }, { color: "#D6D3D1", pos: 100 }] } },
  { name: "Ember", config: { type: "linear", angle: 120, stops: [{ color: "#F03728", pos: 0 }, { color: "#F97316", pos: 100 }] } },
  { name: "Meadow", config: { type: "linear", angle: 160, stops: [{ color: "#10B981", pos: 0 }, { color: "#064E3B", pos: 100 }] } },
  { name: "Bloom", config: { type: "radial", angle: 0, stops: [{ color: "#EC4899", pos: 0 }, { color: "#7C2D12", pos: 100 }] } },
  { name: "Halo", config: { type: "conic", angle: 90, stops: [{ color: "#F5B301", pos: 0 }, { color: "#F03728", pos: 50 }, { color: "#F5B301", pos: 100 }] } },
];

const HEX = /^#[0-9a-fA-F]{6}$/;
const clampPos = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const clampAngle = (n: number) => ((Math.round(n) % 360) + 360) % 360;

function sortStops(stops: GradientStop[]): GradientStop[] {
  return [...stops].sort((a, b) => a.pos - b.pos);
}

function stopsToCss(stops: GradientStop[]): string {
  return sortStops(stops)
    .map((s) => `${s.color} ${s.pos}%`)
    .join(", ");
}

/** The CSS `background` value for this gradient. */
export function gradientCSS(c: GradientConfig): string {
  const stops = stopsToCss(c.stops);
  if (c.type === "radial") return `radial-gradient(circle at center, ${stops})`;
  if (c.type === "conic") return `conic-gradient(from ${c.angle}deg at center, ${stops})`;
  return `linear-gradient(${c.angle}deg, ${stops})`;
}

/** A full `background: <gradient>;` declaration, for copy-to-clipboard. */
export function gradientCSSRule(c: GradientConfig): string {
  return `background: ${gradientCSS(c)};`;
}

/** Tailwind arbitrary-value class, for the Tailwind crowd. */
export function gradientTailwind(c: GradientConfig): string {
  return `bg-[${gradientCSS(c).replace(/\s+/g, "_")}]`;
}

/* ─── Share URL (round-trips the whole gradient) ───────────────────────── */

/** stops packed as `hex@pos-hex@pos` so the query stays short. */
function packStops(stops: GradientStop[]): string {
  return sortStops(stops).map((s) => `${s.color}@${s.pos}`).join("-");
}

function unpackStops(raw: string): GradientStop[] | null {
  const parts = raw.split("-").map((p) => {
    const [color, pos] = p.split("@");
    if (!HEX.test(color)) return null;
    const n = Number(pos);
    if (!Number.isFinite(n)) return null;
    return { color, pos: clampPos(n) };
  });
  if (parts.some((p) => p === null) || parts.length < 2) return null;
  return parts as GradientStop[];
}

export function encodeGradient(c: GradientConfig): string {
  return encode({ type: c.type, angle: c.angle, stops: packStops(c.stops) });
}

/** Rebuild from a URL search string, falling back to defaults. Never throws. */
export function decodeGradient(search: string): GradientConfig {
  if (!search) return { ...DEFAULT_GRADIENT, stops: DEFAULT_GRADIENT.stops.map((s) => ({ ...s })) };
  const params = new URLSearchParams(search);
  const raw = { type: params.get("type"), angle: params.get("angle"), stops: params.get("stops") };
  const type: GradientType =
    raw.type === "radial" || raw.type === "conic" ? raw.type : "linear";
  const angle = raw.angle !== null && Number.isFinite(Number(raw.angle)) ? clampAngle(Number(raw.angle)) : DEFAULT_GRADIENT.angle;
  const stops = typeof raw.stops === "string" ? unpackStops(raw.stops) : null;
  return {
    type,
    angle,
    stops: stops ?? DEFAULT_GRADIENT.stops.map((s) => ({ ...s })),
  };
}

export function buildGradientShareURL(c: GradientConfig): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://samhc.us";
  return `${origin}/sandbox/gradient?${encodeGradient(c)}`;
}

/* ─── PNG export (paints the gradient to a canvas) ─────────────────────── */

/** Render the gradient to an offscreen canvas and download it as a PNG. */
export function exportGradientPNG(c: GradientConfig, size = 1600) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const stops = sortStops(c.stops);

  let grad: CanvasGradient;
  if (c.type === "radial") {
    grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  } else if (c.type === "conic" && "createConicGradient" in ctx) {
    grad = (ctx as CanvasRenderingContext2D).createConicGradient(
      (c.angle * Math.PI) / 180,
      size / 2,
      size / 2
    );
  } else {
    // linear: project the angle onto the square
    const rad = (c.angle - 90) * (Math.PI / 180);
    const x = Math.cos(rad);
    const y = Math.sin(rad);
    const half = size / 2;
    grad = ctx.createLinearGradient(
      half - x * half,
      half - y * half,
      half + x * half,
      half + y * half
    );
  }
  for (const s of stops) grad.addColorStop(s.pos / 100, s.color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "gradient.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
