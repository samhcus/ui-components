"use client";

import { useEffect, useRef } from "react";
import { SITE_RESET_EVENT } from "@/lib/site-reset";

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Pointer positions become angles in the document-owned SVG, never translations. */
export function useKeychainSwing() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const handle = svg.querySelector<HTMLButtonElement>("[data-keychain-handle]")!;
    const parts = [...svg.querySelectorAll<SVGGElement>("[data-keychain-segment]")];
    const anchor = { x: Number(parts[0].dataset.pivotX), y: Number(parts[0].dataset.pivotY) };
    const bounds = { min: Number(svg.dataset.angleMin), max: Number(svg.dataset.angleMax) };
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let theta = 0, velocity = 0, lag = 0, frame = 0, previous = 0;
    let pointer: number | null = null, offset = 0, lastMove = 0;
    let controlled = false;
    const paint = () => {
      [theta, lag * .3, lag * .55, lag * .85].forEach((angle, i) => {
        parts[i].style.transform = `rotate(${angle}deg)`;
      });
    };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; previous = 0; };
    const activate = () => {
      if (controlled) return;
      const matrix = new DOMMatrix(getComputedStyle(parts[0]).transform);
      theta = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
      controlled = true;
      for (const part of parts) part.style.animation = "none";
      paint();
    };
    const releaseCapture = () => {
      const id = pointer;
      pointer = null;
      if (id !== null && handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
    };
    const rest = () => {
      activate(); stop(); releaseCapture();
      theta = velocity = lag = 0;
      svg.dataset.keychainState = "resting";
      paint();
    };
    const tick = (time: number) => {
      const dt = previous ? Math.min((time - previous) / 1000, 1 / 30) : 1 / 60;
      previous = time;
      // Small substeps keep a released joint stable even after a slow painted frame.
      for (let remaining = dt; remaining > 0;) {
        const step = Math.min(remaining, 1 / 120); remaining -= step;
        velocity += (-29 * Math.sin(theta * Math.PI / 180) * 180 / Math.PI - 3.2 * velocity) * step;
        theta += velocity * step;
        const bounded = clamp(theta, bounds.min, bounds.max);
        if (bounded !== theta) { theta = bounded; velocity *= -.18; }
      }
      lag += (clamp(-velocity * .012, -1, 1) - lag) * Math.min(1, dt * 12);
      paint();
      if (Math.abs(theta) < .04 && Math.abs(velocity) < .15 && Math.abs(lag) < .02) { rest(); return; }
      frame = requestAnimationFrame(tick);
    };
    const swing = () => {
      stop();
      if (preference.matches) { rest(); return; }
      svg.dataset.keychainState = "swinging";
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };
    const angleAt = (event: PointerEvent) => {
      const matrix = svg.getScreenCTM();
      if (!matrix) return theta;
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      return Math.atan2(anchor.x - p.x, Math.max(12, p.y - anchor.y)) * 180 / Math.PI;
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary || pointer !== null) return;
      event.preventDefault(); activate(); stop();
      pointer = event.pointerId; velocity = 0;
      svg.dataset.keychainInput = "pointer";
      offset = theta - angleAt(event); lastMove = performance.now();
      handle.setPointerCapture(pointer);
      handle.focus({ preventScroll: true });
      svg.dataset.keychainState = "dragging";
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      event.preventDefault();
      const next = clamp(angleAt(event) + offset, bounds.min, bounds.max), now = performance.now();
      velocity = clamp((next - theta) / Math.max(.008, (now - lastMove) / 1000), -100, 100);
      theta = next; lag = preference.matches ? 0 : clamp(-velocity * .012, -1, 1);
      lastMove = now; paint();
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      if (performance.now() - lastMove > 100) velocity = 0;
      releaseCapture(); swing();
    };
    const cancel = () => {
      if (pointer === null) return;
      velocity = 0; releaseCapture(); swing();
    };
    const lost = (event: PointerEvent) => { if (event.pointerId === pointer) cancel(); };
    const interact = (key: string) => {
      svg.dataset.keychainInput = "keyboard";
      if (key === "Home" || key === "Escape") { rest(); return; }
      activate(); stop(); releaseCapture();
      if (key === "ArrowLeft" || key === "ArrowRight") {
        theta = clamp(theta + (key === "ArrowLeft" ? 7 : -7), bounds.min, bounds.max); velocity = 0;
      } else if (preference.matches) { theta = theta < 0 ? 0 : -12; }
      else { velocity = theta < -8 ? 65 : -65; }
      paint();
      if (preference.matches) { svg.dataset.keychainState = theta === 0 ? "resting" : "posed"; return; }
      swing();
    };
    const key = (event: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "Enter", " ", "Home", "Escape"].includes(event.key)) return;
      event.preventDefault(); interact(event.key);
    };
    // Assistive technology can activate a native button without a pointer/key event.
    const click = (event: MouseEvent) => { if (event.detail === 0) interact("Enter"); };
    const visibility = () => {
      if (document.hidden) { cancel(); stop(); }
      else if (controlled && svg.dataset.keychainState === "swinging") swing();
    };
    const preferenceChanged = () => { if (controlled) rest(); };
    const focus = () => { if (pointer === null) svg.dataset.keychainInput = "keyboard"; };
    handle.addEventListener("pointerdown", down);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", cancel);
    handle.addEventListener("lostpointercapture", lost);
    handle.addEventListener("keydown", key);
    handle.addEventListener("click", click);
    handle.addEventListener("focus", focus);
    window.addEventListener("blur", cancel);
    window.addEventListener(SITE_RESET_EVENT, rest);
    document.addEventListener("visibilitychange", visibility);
    preference.addEventListener("change", preferenceChanged);
    return () => {
      stop(); releaseCapture();
      handle.removeEventListener("pointerdown", down);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", cancel);
      handle.removeEventListener("lostpointercapture", lost);
      handle.removeEventListener("keydown", key);
      handle.removeEventListener("click", click);
      handle.removeEventListener("focus", focus);
      window.removeEventListener("blur", cancel);
      window.removeEventListener(SITE_RESET_EVENT, rest);
      document.removeEventListener("visibilitychange", visibility);
      preference.removeEventListener("change", preferenceChanged);
    };
  }, []);
  return ref;
}
