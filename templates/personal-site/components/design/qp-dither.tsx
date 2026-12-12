"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const BAYER8 = [
  0, 48, 12, 60, 3, 51, 15, 63,
  32, 16, 44, 28, 35, 19, 47, 31,
  8, 56, 4, 52, 11, 59, 7, 55,
  40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61,
  34, 18, 46, 30, 33, 17, 45, 29,
  10, 58, 6, 54, 9, 57, 5, 53,
  42, 26, 38, 22, 41, 25, 37, 21,
];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Signed chamfer distance: positive inside the mark, negative outside. */
function distanceField(mask: Uint8Array, width: number, height: number) {
  const distance = (inside: boolean) => {
    const result = new Float32Array(mask.length);
    for (let i = 0; i < mask.length; i++) result[i] = Boolean(mask[i]) === inside ? 0 : 1e4;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = y * width + x;
      let d = result[i];
      if (x) d = Math.min(d, result[i - 1] + 1);
      if (y) {
        d = Math.min(d, result[i - width] + 1);
        if (x) d = Math.min(d, result[i - width - 1] + Math.SQRT2);
        if (x + 1 < width) d = Math.min(d, result[i - width + 1] + Math.SQRT2);
      }
      result[i] = d;
    }
    for (let y = height - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x;
      let d = result[i];
      if (x + 1 < width) d = Math.min(d, result[i + 1] + 1);
      if (y + 1 < height) {
        d = Math.min(d, result[i + width] + 1);
        if (x) d = Math.min(d, result[i + width - 1] + Math.SQRT2);
        if (x + 1 < width) d = Math.min(d, result[i + width + 1] + Math.SQRT2);
      }
      result[i] = d;
    }
    return result;
  };
  const toInk = distance(true);
  const toAir = distance(false);
  return toAir.map((value, i) => value - toInk[i]);
}

/** A proportion-correct, elastic silhouette, shaded with actual binary dithering. */
export function QpDither({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionPreference.matches;
    let visible = false;
    let disposed = false;
    let raf = 0;
    let touchRelease: ReturnType<typeof setTimeout> | undefined;
    let dirty = true;
    let last = 0;
    let time = 0;
    let width = 0;
    let height = 0;
    let cells = 1.5;
    let field = new Float32Array(0);
    let arms = new Float32Array(0);
    let edges: Array<{ x: number; y: number }> = [];
    let buffer: ImageData;
    let ink = [24, 24, 27];
    let sourceBounds: { x: number; y: number; w: number; h: number } | null = null;
    const source = new Image();
    const pointer = { x: 0, y: 0, active: false };
    const tissue = { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, strength: 0 };
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    const probeCtx = probe.getContext("2d", { willReadFrequently: true });

    const sample = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= width - 1 || y >= height - 1) return -100;
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy, i = iy * width + ix;
      return (field[i] * (1 - fx) + field[i + 1] * fx) * (1 - fy)
        + (field[i + width] * (1 - fx) + field[i + width + 1] * fx) * fy;
    };
    const nearest = (x: number, y: number) => {
      let best = edges[0], distance = Infinity;
      for (const edge of edges) {
        const d = (edge.x - x) ** 2 + (edge.y - y) ** 2;
        if (d < distance) { distance = d; best = edge; }
      }
      return best;
    };
    const wake = () => {
      dirty = true;
      if (!raf && visible && !document.hidden && field.length) raf = requestAnimationFrame(frame);
    };
    const resolveInk = () => {
      if (probeCtx) {
        probeCtx.clearRect(0, 0, 1, 1);
        probeCtx.fillStyle = getComputedStyle(canvas).color;
        probeCtx.fillRect(0, 0, 1, 1);
        ink = [...probeCtx.getImageData(0, 0, 1, 1).data].slice(0, 3);
      }
      wake();
    };
    const resize = () => {
      if (!sourceBounds || !canvas.clientWidth || !canvas.clientHeight) return;
      // Work in local CSS pixels, including when the phone canvas is CSS-zoomed.
      // Both raster axes use the same cell size; the bitmap is never square-stretched.
      cells = Math.max(clamp(canvas.clientHeight / 150, 1.4, 1.8),
        Math.sqrt(canvas.clientWidth * canvas.clientHeight / 48000));
      const nextWidth = Math.ceil(canvas.clientWidth / cells);
      const nextHeight = Math.ceil(canvas.clientHeight / cells);
      if (nextWidth === width && nextHeight === height) return;
      width = nextWidth; height = nextHeight;
      canvas.width = width; canvas.height = height;
      buffer = ctx.createImageData(width, height);
      arms = new Float32Array(width * height);
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = width; maskCanvas.height = height;
      const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
      if (!maskCtx) return;
      maskCtx.fillStyle = "white";
      maskCtx.fillRect(0, 0, width, height);
      const scale = Math.min(width * 0.78 / sourceBounds.w, height * 0.86 / sourceBounds.h);
      const w = sourceBounds.w * scale, h = sourceBounds.h * scale;
      maskCtx.drawImage(source, sourceBounds.x, sourceBounds.y, sourceBounds.w, sourceBounds.h,
        (width - w) / 2, (height - h) / 2, w, h);
      const pixels = maskCtx.getImageData(0, 0, width, height).data;
      const mask = new Uint8Array(width * height);
      for (let i = 0; i < mask.length; i++) mask[i] = pixels[i * 4] < 160 ? 1 : 0;
      field = distanceField(mask, width, height);
      edges = [];
      for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
        const d = field[y * width + x];
        if (d > 0 && d < 1.5) edges.push({ x, y });
      }
      tissue.x = tissue.ax = width / 2;
      tissue.y = tissue.ay = height / 2;
      tissue.vx = tissue.vy = tissue.strength = 0;
      pointer.active = false;
      resolveInk();
    };

    // Capsule segments form connected, tapered tissue rather than loose particles.
    const capsule = (ax: number, ay: number, bx: number, by: number, ra: number, rb: number) => {
      const radius = Math.max(ra, rb) + 2;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - radius));
      const x1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx) + radius));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - radius));
      const y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by) + radius));
      const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy || 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / length, 0, 1);
        const d = ra + (rb - ra) * t - Math.hypot(x - ax - dx * t, y - ay - dy * t);
        const i = y * width + x;
        if (d > arms[i]) arms[i] = d;
      }
    };

    function frame(now: number) {
      raf = 0;
      if (disposed || !visible || document.hidden || !field.length) return;
      const dt = Math.min((now - (last || now - 16)) / 1000, 0.035);
      last = now;
      if (!reduced) time += dt;
      const anchor = nearest(pointer.x, pointer.y);
      if (!anchor) return;
      if (!pointer.active && tissue.strength < 0.002) {
        tissue.ax = tissue.x = anchor.x;
        tissue.ay = tissue.y = anchor.y;
        tissue.vx = tissue.vy = 0;
      }
      const response = 1 - Math.exp(-dt * (reduced ? 18 : 10));
      tissue.ax += (anchor.x - tissue.ax) * response;
      tissue.ay += (anchor.y - tissue.ay) * response;
      const reach = Math.min(width * 0.25, height * 0.38) * (reduced ? 0.38 : 1);
      const dx = pointer.x - tissue.ax, dy = pointer.y - tissue.ay;
      const distance = Math.hypot(dx, dy) || 1;
      const proximity = pointer.active ? 1 - smooth(reach, reach * 2.5, distance) : 0;
      tissue.strength += (proximity - tissue.strength) * response;
      const extension = Math.min(distance, reach) * proximity;
      const tx = clamp(tissue.ax + dx / distance * extension, 6, width - 7);
      const ty = clamp(tissue.ay + dy / distance * extension, 6, height - 7);
      if (reduced) {
        tissue.x += (tx - tissue.x) * response;
        tissue.y += (ty - tissue.y) * response;
      } else {
        tissue.vx = (tissue.vx + (tx - tissue.x) * 145 * dt) * Math.exp(-dt * 12);
        tissue.vy = (tissue.vy + (ty - tissue.y) * 145 * dt) * Math.exp(-dt * 12);
        tissue.x += tissue.vx * dt; tissue.y += tissue.vy * dt;
      }
      arms.fill(-100);
      if (tissue.strength > 0.015) {
        const len = Math.hypot(tissue.x - tissue.ax, tissue.y - tissue.ay) || 1;
        const nx = -(tissue.y - tissue.ay) / len, ny = (tissue.x - tissue.ax) / len;
        for (let branch = 0; branch < 2; branch++) {
          const base = nearest(tissue.ax + nx * branch * 8, tissue.ay + ny * branch * 8);
          const endX = clamp(tissue.x + nx * branch * 5 - (tissue.x - tissue.ax) * branch * 0.2, 6, width - 7);
          const endY = clamp(tissue.y + ny * branch * 5 - (tissue.y - tissue.ay) * branch * 0.2, 6, height - 7);
          let px = base.x, py = base.y;
          const bend = clamp(Math.sin(time * 1.8 + branch * 2.8) * Math.min(8, len * 0.32)
            - (tissue.vx * nx + tissue.vy * ny) * 0.12, -len * 0.65, len * 0.65) * tissue.strength;
          const radiusAt = (t: number) => ((4.8 * (1 - t) ** 1.7 + 0.9
            + 2.1 * Math.exp(-(((t - 0.98) / 0.15) ** 2))) * (branch ? 0.6 : 1)) * tissue.strength;
          for (let step = 1; step <= 24; step++) {
            const t = step / 24, bow = Math.sin(t * Math.PI) * bend;
            const x = clamp(base.x + (endX - base.x) * t + nx * bow, 5, width - 6);
            const y = clamp(base.y + (endY - base.y) * t + ny * bow, 5, height - 6);
            capsule(px, py, x, y, radiusAt(t - 1 / 24), radiusAt(t));
            px = x; py = y;
          }
        }
      }
      const pix = buffer.data;
      pix.fill(0);
      const breath = reduced ? 1 : 1 + Math.sin(time * 1.3) * 0.012;
      const pullX = (tissue.x - tissue.ax) * tissue.strength * 0.26;
      const pullY = (tissue.y - tissue.ay) * tissue.strength * 0.26;
      const phase = reduced ? 0 : time;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const local = Math.exp(-((x - tissue.ax) ** 2 + (y - tissue.ay) ** 2) / 500);
        const sx = (x - width / 2) / breath + width / 2 - pullX * local
          + (reduced ? 0 : Math.sin(y * 0.065 + phase * 0.7) * 1.25);
        const sy = (y - height / 2) / breath + height / 2 - pullY * local
          + (reduced ? 0 : Math.sin(x * 0.052 - phase * 0.6) * 1.2);
        const body = sample(sx, sy), arm = arms[i];
        const blend = Math.max(0, 2.2 - Math.abs(body - arm)) / 2.2;
        const surface = Math.max(body, arm) + blend * blend * 0.55;
        if (surface < -1) continue;
        const shade = 0.63 + 0.19 * Math.sin(sx * 0.074 + sy * 0.045 - phase * 0.65)
          + 0.12 * Math.cos(sy * 0.15 - sx * 0.025 + phase * 0.44);
        const density = smooth(-0.8, 1.2, surface) * clamp(shade + Math.min(surface, 8) * 0.012, 0, 0.96);
        // Tone determines spatial coverage. Surviving cells are always solid ink.
        if (density <= (BAYER8[(y & 7) * 8 + (x & 7)] + 0.5) / 64) continue;
        const p = i * 4;
        pix[p] = ink[0]; pix[p + 1] = ink[1]; pix[p + 2] = ink[2]; pix[p + 3] = 255;
      }
      ctx!.putImageData(buffer, 0, 0);
      if (dirty) { setReady(true); canvas!.dataset.qpReady = "true"; dirty = false; }
      const settling = Math.abs(tissue.strength - proximity) > 0.002
        || Math.hypot(tissue.x - tx, tissue.y - ty) > 0.05
        || Math.hypot(tissue.ax - anchor.x, tissue.ay - anchor.y) > 0.05;
      if (!reduced || settling) raf = requestAnimationFrame(frame);
    }

    const move = (event: PointerEvent) => {
      clearTimeout(touchRelease);
      const rect = canvas.getBoundingClientRect();
      pointer.x = clamp((event.clientX - rect.left) / rect.width * width, 0, width);
      pointer.y = clamp((event.clientY - rect.top) / rect.height * height, 0, height);
      if (!pointer.active) {
        const edge = nearest(pointer.x, pointer.y);
        if (edge) { tissue.ax = tissue.x = edge.x; tissue.ay = tissue.y = edge.y; tissue.vx = tissue.vy = 0; }
      }
      pointer.active = true;
      wake();
    };
    const leave = () => { clearTimeout(touchRelease); pointer.active = false; wake(); };
    const pointerLeave = (event: PointerEvent) => { if (event.pointerType !== "touch") leave(); };
    const touchUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") touchRelease = setTimeout(leave, 180);
    };
    const preferenceChanged = () => { reduced = motionPreference.matches; time = 0; last = 0; wake(); };
    const visibilityChanged = () => { pointer.active = false; last = 0; wake(); };
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("pointerdown", move, { passive: true });
    canvas.addEventListener("pointerleave", pointerLeave);
    canvas.addEventListener("pointerup", touchUp);
    canvas.addEventListener("pointercancel", leave);
    window.addEventListener("scroll", leave, { passive: true });
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", visibilityChanged);
    motionPreference.addEventListener("change", preferenceChanged);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) pointer.active = false;
      last = 0;
      wake();
    });
    intersection.observe(canvas);
    const colors = new MutationObserver(resolveInk);
    colors.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    colors.observe(document.body, { attributes: true, attributeFilter: ["class", "style"] });
    source.onload = () => {
      if (disposed) return;
      const mask = document.createElement("canvas");
      mask.width = 256; mask.height = Math.round(256 * source.naturalHeight / source.naturalWidth);
      const context = mask.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(source, 0, 0, mask.width, mask.height);
      const pixels = context.getImageData(0, 0, mask.width, mask.height).data;
      let left = mask.width, top = mask.height, right = 0, bottom = 0;
      for (let y = 0; y < mask.height; y++) for (let x = 0; x < mask.width; x++) {
        const i = (y * mask.width + x) * 4;
        if (pixels[i + 3] > 80 && pixels[i] < 160) {
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      }
      if (right <= left || bottom <= top) return;
      const scale = source.naturalWidth / mask.width;
      sourceBounds = { x: left * scale, y: top * scale, w: (right - left + 1) * scale, h: (bottom - top + 1) * scale };
      resize();
    };
    source.src = "/design/qp/qp-gothic.png";
    return () => {
      disposed = true;
      clearTimeout(touchRelease);
      cancelAnimationFrame(raf);
      resizeObserver.disconnect(); intersection.disconnect(); colors.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointerleave", pointerLeave);
      canvas.removeEventListener("pointerup", touchUp);
      canvas.removeEventListener("pointercancel", leave);
      window.removeEventListener("scroll", leave);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", visibilityChanged);
      motionPreference.removeEventListener("change", preferenceChanged);
      source.onload = null;
    };
  }, []);

  return (
    <div className={cn("relative h-full w-full", className)}>
      {/* The authored image remains a useful fallback if canvas is unavailable. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/design/qp/qp-gothic.png" alt="" aria-hidden className={cn("absolute inset-0 h-full w-full object-contain dark:invert", ready && "invisible")} />
      <canvas ref={canvasRef} role="img" aria-label="qp dithered mark" data-qp-dither
        className="absolute inset-0 h-full w-full text-inherit" style={{ imageRendering: "pixelated", touchAction: "pan-y" }} />
    </div>
  );
}
