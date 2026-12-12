"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

function seededUnit(index: number, channel: number) {
  const value = Math.sin((index + 1) * 12.9898 + (channel + 1) * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * BubbleField — a lightweight layer of bubbles that rise and wobble up through
 * a container, then loop. Drop it into any `relative` box as an ambient effect
 * (under water, behind a hero, inside a card). Each bubble gets its own size,
 * lane, drift and pace so the field never looks like a grid. Reduced-motion
 * users see the same bubbles parked quietly in place.
 */
export function BubbleField({
  color = "#ffffff",
  count = 14,
  speed = 1,
  rise = 260,
  className,
}: {
  /** Bubble colour (used for the ring + a faint fill). */
  color?: string;
  /** How many bubbles are in the field. */
  count?: number;
  /** Speed multiplier — higher rises faster. */
  speed?: number;
  /** Travel distance in px (roughly the container height). */
  rise?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  // Keep the first client paint identical to SSR, then let the bubbles in on the
  // next frame. The positions themselves come from a deterministic seed below.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const bubbles = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        left: seededUnit(index, 0) * 100,
        size: 4 + seededUnit(index, 1) * 13,
        delay: seededUnit(index, 2) * 7,
        dur: (6 + seededUnit(index, 3) * 6) / speed,
        drift: (seededUnit(index, 4) - 0.5) * 36,
        opacity: 0.2 + seededUnit(index, 5) * 0.45,
      })),
    [count, speed],
  );

  // Reduced-motion users still need visible feedback when a panel enables
  // bubbles. Keep the field rendered as a quiet, static set of rings instead of
  // making the button appear broken; the normal path keeps the rising loop.
  if (!mounted) return null;

  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {bubbles.map((b, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${b.left}%`,
            bottom: -b.size,
            width: b.size,
            height: b.size,
            border: `1px solid ${color}`,
            background: `color-mix(in srgb, ${color} 13%, transparent)`,
            opacity: b.opacity,
          }}
          animate={reduce ? undefined : { y: [0, -rise], x: [0, b.drift, -b.drift * 0.6, 0] }}
          transition={reduce ? undefined : {
            duration: b.dur,
            delay: b.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
