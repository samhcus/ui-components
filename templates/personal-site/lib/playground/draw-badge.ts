import * as THREE from "three";
import type { BadgeConfig, BadgePattern, PlaygroundKind } from "./config";

/** Rounded-rect path helper. */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draw the printed face of a card/ticket onto `canvas` from the config. */
export async function drawBadgeFace(
  canvas: HTMLCanvasElement,
  config: BadgeConfig,
  kind: PlaygroundKind,
  opts: { transparentBg?: boolean } = {}
) {
  const portrait = kind === "lanyard";
  const W = portrait ? 640 : 960;
  const H = portrait ? 960 : 410;
  // Assigning canvas.width/height resets the backing store and forces a full
  // texture realloc; some GL backends (swiftshader) fail that copy. Only resize
  // when the size actually differs, then clear.
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);

  // Opaque laminate ground for the lanyard card; the ticket prints onto a
  // transparent layer so the holographic foil beneath shows through.
  if (!opts.transparentBg) {
    ctx.fillStyle = "#0d0d0f";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.5, portrait ? H * 0.22 : H * 0.3, 0, W * 0.5, H * 0.3, W * 0.9);
    glow.addColorStop(0, hexToRgba(config.accent, 0.22));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  if (portrait) {
    await drawPortrait(ctx, config, W, H);
  } else {
    await drawTicket(ctx, config, W, H);
  }
}

async function drawPortrait(
  ctx: CanvasRenderingContext2D,
  config: BadgeConfig,
  W: number,
  H: number
) {
  const pad = 64;

  // Accent bar
  ctx.fillStyle = config.accent;
  roundRect(ctx, pad, 96, 150, 12, 6);
  ctx.fill();

  // Photo (or accent placeholder disc)
  const photoY = 150;
  const photoSize = W - pad * 2;
  ctx.save();
  roundRect(ctx, pad, photoY, photoSize, photoSize, 28);
  ctx.clip();
  if (config.photo) {
    try {
      const img = await loadImage(config.photo);
      const scale = Math.max(photoSize / img.width, photoSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, pad + (photoSize - dw) / 2, photoY + (photoSize - dh) / 2, dw, dh);
    } catch {
      fillPlaceholder(ctx, pad, photoY, photoSize, config.accent);
    }
  } else {
    fillPlaceholder(ctx, pad, photoY, photoSize, config.accent);
  }
  ctx.restore();

  // Name + role
  const textY = photoY + photoSize + 96;
  ctx.fillStyle = "#f4f2f8";
  ctx.font = "600 68px ui-sans-serif, system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(config.name || "Samuel", pad, textY);

  ctx.fillStyle = "rgba(244,242,248,0.5)";
  ctx.font = "400 34px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(config.role || "", pad, textY + 48);

  // Barcode strip at the bottom
  drawBarcode(ctx, pad, H - 96, W - pad * 2, 44, config.accent);
}

async function drawTicket(
  ctx: CanvasRenderingContext2D,
  config: BadgeConfig,
  W: number,
  H: number
) {
  const pad = 56;
  const stubX = W - 220;

  // Soft info scrim on the left so printed text stays legible over the foil,
  // while the right half keeps a clean holographic surface.
  const scrim = ctx.createLinearGradient(0, 0, W * 0.62, 0);
  scrim.addColorStop(0, "rgba(8,6,14,0.6)");
  scrim.addColorStop(1, "rgba(8,6,14,0)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W * 0.62, H);

  // Perforation line between body and stub
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.moveTo(stubX, 24);
  ctx.lineTo(stubX, H - 24);
  ctx.stroke();
  ctx.setLineDash([]);

  // Accent bar
  ctx.fillStyle = config.accent;
  roundRect(ctx, pad, pad, 130, 11, 5);
  ctx.fill();

  // Name + role
  ctx.fillStyle = "#f4f2f8";
  ctx.font = "600 78px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(config.name || "Admit One", pad, H * 0.55);

  ctx.fillStyle = "rgba(244,242,248,0.55)";
  ctx.font = "400 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(config.role || "", pad, H * 0.55 + 46);

  // Small photo chip if provided
  if (config.photo) {
    try {
      const img = await loadImage(config.photo);
      const size = 120;
      const x = pad;
      const y = H - size - pad + 10;
      ctx.save();
      roundRect(ctx, x, y, size, size, 20);
      ctx.clip();
      const scale = Math.max(size / img.width, size / img.height);
      ctx.drawImage(img, x + (size - img.width * scale) / 2, y + (size - img.height * scale) / 2, img.width * scale, img.height * scale);
      ctx.restore();
    } catch {
      /* ignore */
    }
  }

  // Vertical barcode on the stub
  const bx = stubX + 60;
  ctx.save();
  ctx.translate(bx, H - 40);
  ctx.rotate(-Math.PI / 2);
  drawBarcode(ctx, 0, 0, H - 80, 100, config.accent);
  ctx.restore();
}

function fillPlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  accent: string
) {
  const g = ctx.createLinearGradient(x, y, x + size, y + size);
  g.addColorStop(0, hexToRgba(accent, 0.35));
  g.addColorStop(1, "rgba(20,18,30,0.9)");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.font = "500 28px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("add a photo", x + size / 2, y + size / 2 + 10);
  ctx.textAlign = "left";
}

/** Deterministic pseudo-barcode from a seed so it looks real, not random noise. */
function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string
) {
  let seed = 9;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  ctx.fillStyle = "rgba(244,242,248,0.72)";
  let cx = x;
  while (cx < x + w) {
    const bw = 2 + Math.floor(rand() * 6);
    if (rand() > 0.32) ctx.fillRect(cx, y, bw, h);
    cx += bw + 2 + Math.floor(rand() * 3);
  }
  ctx.fillStyle = accent;
  ctx.fillRect(x, y + h + 6, w * 0.24, 4);
}

/** Repeating band texture for the lanyard strap. */
export function makeBandTexture(accent: string, pattern: BadgePattern): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, c.width, c.height);

  const ink = contrastInk(accent);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;

  if (pattern === "stripes") {
    ctx.lineWidth = 18;
    for (let i = -c.height; i < c.height; i += 52) {
      ctx.beginPath();
      ctx.moveTo(-10, i);
      ctx.lineTo(c.width + 10, i + c.width);
      ctx.stroke();
    }
  } else if (pattern === "dots") {
    for (let y = 22; y < c.height; y += 44) {
      for (let x = 22; x < c.width; x += 44) {
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === "chevron") {
    ctx.lineWidth = 16;
    for (let y = -c.width; y < c.height; y += 46) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width / 2, y + c.width / 2);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  tex.anisotropy = 4;
  return tex;
}

function hexToRgba(hex: string, a: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}

/** Black or white ink depending on accent luminance, for pattern contrast. */
function contrastInk(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.42)";
}
