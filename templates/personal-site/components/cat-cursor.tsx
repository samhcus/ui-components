"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { useScrollHost } from "@/hooks/useScrollHost";
import { playSound } from "@/lib/ui-sound";

/**
 * Oneko — the classic pixel cat that chases the cursor. A faithful port of the
 * frame-by-frame sprite behaviour: it runs toward the pointer in eight directions
 * (two frames each), throws up an "alert" frame the instant it notices you before
 * it commits to the chase, sits when it catches up, and after idling long enough
 * washes itself or curls up to sleep. Poke the cat and it drops a poop that stays,
 * then fades. Reads position from a single 256x128 sprite sheet via background
 * offsets. Follows the pointer on desktop and taps on touch; calmed under reduced motion.
 */

// sprite-sheet cells, in 32px units (x, y). Straight from oneko's frame map.
const SPRITES: Record<string, [number, number][]> = {
  idle: [[-3, -3]],
  alert: [[-7, -3]],
  scratchSelf: [[-5, 0], [-6, 0], [-7, 0]],
  scratchWallN: [[0, 0], [0, -1]],
  scratchWallS: [[-7, -1], [-6, -2]],
  scratchWallE: [[-2, -2], [-2, -3]],
  scratchWallW: [[-4, 0], [-4, -1]],
  tired: [[-3, -2]],
  sleeping: [[-2, 0], [-2, -1]],
  N: [[-1, -2], [-1, -3]],
  NE: [[0, -2], [0, -3]],
  E: [[-3, 0], [-3, -1]],
  SE: [[-5, -1], [-5, -2]],
  S: [[-6, -3], [-7, -2]],
  SW: [[-5, -3], [-6, -1]],
  W: [[-4, -2], [-4, -3]],
  NW: [[-1, 0], [-1, -1]],
};

type Poop = { id: number; x: number; y: number };

function contentPoint(point: { x: number; y: number }, host: HTMLElement | null) {
  const zoom = host
    ? host.getBoundingClientRect().width / host.offsetWidth || 1
    : Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
  const rect = host?.getBoundingClientRect();
  return {
    x: (point.x - (rect?.left ?? 0)) / zoom + (host ? host.scrollLeft : window.scrollX / zoom),
    y: (point.y - (rect?.top ?? 0)) / zoom + (host ? host.scrollTop : window.scrollY / zoom),
  };
}

export function CatCursor({ active }: { active: boolean }) {
  const nekoRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: 0, y: 0 });
  // Keep the cat's last rendered position in viewport pixels as well as in the
  // current scroll host's content coordinates. When a post opens/closes the
  // portal host changes; viewport coordinates let the cat resume from the same
  // visible spot instead of reinitializing at the click target.
  const viewportPosRef = useRef<{ x: number; y: number } | null>(null);
  const cursorRef = useRef({ x: 0, y: 0 }); // last cursor, viewport coords for host changes
  const cursorContentRef = useRef<{ x: number; y: number } | null>(null);
  const reactRef = useRef(0); // startled window after a poke
  const poopId = useRef(0);
  const reduce = useReducedMotion();
  const host = useScrollHost(); // the open post overlay that owns scroll, or null
  const [mounted, setMounted] = useState(false);
  const [catRoot, setCatRoot] = useState<HTMLElement | null>(null);
  const [poops, setPoops] = useState<Poop[]>([]);

  useEffect(() => {
    const root = document.createElement("div");
    root.setAttribute("data-oneko-root", "");
    document.documentElement.appendChild(root);
    const frame = window.requestAnimationFrame(() => {
      setMounted(true);
      setCatRoot(root);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      root.remove();
    };
  }, []);
  // A pointer event sets a target in the current scroll surface. Scrolling alone
  // must not move that target to a new document position and summon the cat back
  // into the viewport. A touch drag scrolls; only a tap sets a new target.
  useEffect(() => {
    if (!cursorContentRef.current) cursorRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    cursorContentRef.current = contentPoint(cursorRef.current, host);
    let touchStart: { x: number; y: number } | null = null;
    const aim = (e: PointerEvent) => {
      cursorRef.current = { x: e.clientX, y: e.clientY };
      cursorContentRef.current = contentPoint(cursorRef.current, host);
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") aim(e); };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") touchStart = { x: e.clientX, y: e.clientY };
      else aim(e);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === "touch" && touchStart && Math.hypot(e.clientX - touchStart.x, e.clientY - touchStart.y) < 10) aim(e);
      touchStart = null;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [host]);

  useEffect(() => {
    if (!active) return;
    const neko = nekoRef.current;
    if (!neko) return;

    const TICK_MS = 100;
    const SPEED = 14; // px per tick (10fps) — a calm ~140px/s trot
    // The cat lives in the CONTENT space of the document or open post overlay.
    // Scroll moves it with that content without changing its last pointer target.
    // Pointer/viewport coordinates are physical CSS pixels, while a portal inside
    // the narrow layout uses the body's zoomed content coordinates.
    const scale = () => host
      ? host.getBoundingClientRect().width / host.offsetWidth || 1
      : Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
    const pointer = () => cursorContentRef.current ?? contentPoint(cursorRef.current, host);
    const maxW = () => host ? host.scrollWidth : document.documentElement.scrollWidth / scale();
    const maxH = () => host ? host.scrollHeight : document.documentElement.scrollHeight / scale();

    let { x: nekoX, y: nekoY } = viewportPosRef.current ? contentPoint(viewportPosRef.current, host) : pointer();
    let frameCount = 0;
    let idleTime = 0;
    let idleAnim: string | null = null;
    let idleFrame = 0;

    const setSprite = (name: string, frame: number) => {
      const set = SPRITES[name];
      // Enabling the cat explicitly opts into its running animation. Freezing
      // these frames while it still moves makes it slide instead of run.
      const [sx, sy] = set[frame % set.length];
      neko.style.backgroundPosition = `${sx * 32}px ${sy * 32}px`;
    };
    const place = (x = nekoX, y = nekoY) => {
      const zoom = scale();
      const rect = host?.getBoundingClientRect();
      viewportPosRef.current = {
        x: (x - (host ? host.scrollLeft : window.scrollX / zoom)) * zoom + (rect?.left ?? 0),
        y: (y - (host ? host.scrollTop : window.scrollY / zoom)) * zoom + (rect?.top ?? 0),
      };
      // The page cat is absolutely positioned in document pixels, so browser
      // scrolling moves it with the page even before the next animation frame.
      // The post surface still uses its own content coordinates while open.
      const renderX = host ? viewportPosRef.current.x : x * zoom;
      const renderY = host ? viewportPosRef.current.y : y * zoom;
      neko.style.transform = `translate3d(${(renderX - 16).toFixed(1)}px, ${(renderY - 16).toFixed(1)}px, 0)`;
      posRef.current = { x, y };
    };
    const resetIdle = () => { idleAnim = null; idleFrame = 0; };

    const idle = () => {
      idleTime += 1;
      // occasionally pick a longer idle routine — wash, or curl up to sleep
      if (!reduce && idleTime > 10 && idleAnim == null && Math.floor(Math.random() * 200) === 0) {
        const avail = ["sleeping", "scratchSelf"];
        if (nekoX < 32) avail.push("scratchWallW");
        if (nekoY < 32) avail.push("scratchWallN");
        if (nekoX > maxW() - 32) avail.push("scratchWallE");
        if (nekoY > maxH() - 32) avail.push("scratchWallS");
        idleAnim = avail[Math.floor(Math.random() * avail.length)];
        idleFrame = 0;
      }
      switch (idleAnim) {
        case "sleeping":
          if (idleFrame < 8) { setSprite("tired", 0); break; } // yawn/settle first
          setSprite("sleeping", Math.floor(idleFrame / 4));
          if (idleFrame > 192) resetIdle();
          break;
        case "scratchWallN":
        case "scratchWallS":
        case "scratchWallE":
        case "scratchWallW":
        case "scratchSelf":
          setSprite(idleAnim, idleFrame);
          if (idleFrame > 9) resetIdle();
          break;
        default:
          setSprite("idle", 0);
          return;
      }
      idleFrame += 1;
    };

    const tick = () => {
      frameCount += 1;
      const now = performance.now();

      // just poked → startled for a beat
      if (now < reactRef.current) { setSprite("alert", 0); return; }

      // The last pointer event set a content target. A scroll does not retarget it.
      const { x: mouseX, y: mouseY } = pointer();

      const diffX = nekoX - mouseX;
      const diffY = nekoY - mouseY;
      const dist = Math.hypot(diffX, diffY);

      // close enough → sit / idle behaviours, keeps a gap so it's pokeable
      if (dist < SPEED || dist < 48) { idle(); return; }

      resetIdle();

      // the "decides to follow" beat: after resting, hold an alert frame a few
      // ticks before committing to the chase, then go
      if (idleTime > 1) {
        setSprite("alert", 0);
        idleTime = Math.min(idleTime, 7) - 1;
        return;
      }

      let dir = "";
      dir += diffY / dist > 0.5 ? "N" : "";
      dir += diffY / dist < -0.5 ? "S" : "";
      dir += diffX / dist > 0.5 ? "W" : "";
      dir += diffX / dist < -0.5 ? "E" : "";
      setSprite(dir || "idle", frameCount);

      nekoX -= (diffX / dist) * SPEED;
      nekoY -= (diffY / dist) * SPEED;
      nekoX = Math.max(16, Math.min(maxW() - 16, nekoX));
      nekoY = Math.max(16, Math.min(maxH() - 16, nekoY));
    };

    place();
    setSprite("idle", 0);
    // Keep the original 10fps sprite cadence and interpolate between those steps
    // so the cat follows with the same relaxed trailing motion as before.
    let previousX = nekoX;
    let previousY = nekoY;
    let tickAt = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      if (now - tickAt >= TICK_MS) {
        previousX = nekoX;
        previousY = nekoY;
        tick();
        tickAt = now;
      }
      const progress = Math.min(1, (now - tickAt) / TICK_MS);
      place(previousX + (nekoX - previousX) * progress, previousY + (nekoY - previousY) * progress);
      raf = requestAnimationFrame(frame);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        previousX = nekoX;
        previousY = nekoY;
        tickAt = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    if (!document.hidden) raf = requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active, reduce, mounted, host]);

  const dropPoop = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    reactRef.current = performance.now() + 300; // startled little jump
    playSound("fart");
    // Spawn at the cat's document position. The poop remains attached to that
    // page location as the browser scrolls, including while overlays open.
    const point = viewportPosRef.current ?? { x: posRef.current.x, y: posRef.current.y };
    const id = ++poopId.current;
    setPoops((p) => [...p, { id, x: point.x + window.scrollX, y: point.y + window.scrollY + 8 }]);
    window.setTimeout(() => setPoops((p) => p.filter((q) => q.id !== id)), 9000);
  };

  if (!active) return null;

  return (
    <>
      <style>{`
        .oneko-poop { animation: oneko-poop-in 0.24s var(--ease-out) both, oneko-poop-out 0.6s var(--ease-out) 8.4s both; }
        @keyframes oneko-poop-in { from { transform: scale(0) translateY(-4px); opacity: 0; } to { transform: none; opacity: 1; } }
        @keyframes oneko-poop-out { to { opacity: 0; transform: scale(0.85); } }
        @media (prefers-reduced-motion: reduce) { .oneko-poop { animation: none; } }
        /* When a post is hovered the site-wide focus scrim blurs the page, the ink
           and the poop (all below it). The cat sits above the scrim, so blur it in
           place to match — it recedes with everything else instead of staying sharp. */
        .oneko-cat { transition: filter 0.2s var(--ease-out), opacity 0.2s var(--ease-out); }
        html.post-focus .oneko-cat { filter: blur(2.5px); opacity: 0.45; }
      `}</style>

      {mounted && catRoot && createPortal(
        <>
          {poops.map((p) => (
            <div key={p.id} aria-hidden className="oneko-poop pointer-events-none absolute z-[24]" style={{ left: p.x - 7, top: p.y }}>
              <PixelPoop />
            </div>
          ))}
          <div
            ref={nekoRef}
            role="button"
            tabIndex={-1}
            aria-label="Poke the cat"
            onPointerDown={dropPoop}
            className={`oneko-cat ${host ? "fixed" : "absolute"} left-0 top-0 z-[200] cursor-pointer`}
            style={{
              width: 32,
              height: 32,
              backgroundImage: "url(/oneko.png)",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "-96px -96px",
              imageRendering: "pixelated",
            }}
          />
        </>,
        catRoot,
      )}
    </>
  );
}

function PixelPoop() {
  // a tiny pixel-art poop coil to match oneko's aesthetic
  const d = "#6b4a30"; // dark brown
  const l = "#815a3a"; // lighter top
  return (
    <svg width="14" height="12" viewBox="0 0 7 6" style={{ imageRendering: "pixelated", display: "block" }} shapeRendering="crispEdges">
      <rect x="1" y="5" width="5" height="1" fill={d} />
      <rect x="1" y="4" width="5" height="1" fill={d} />
      <rect x="2" y="3" width="4" height="1" fill={d} />
      <rect x="2" y="2" width="3" height="1" fill={l} />
      <rect x="3" y="1" width="2" height="1" fill={l} />
      <rect x="3" y="0" width="1" height="1" fill={l} />
    </svg>
  );
}
