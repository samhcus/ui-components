"use client";

import { QpDither } from "@/components/design/qp-dither";

/** The qp mark lives directly in the project grid as a responsive organism. */
export function QpDitherPanel() {
  return (
    <div
      role="img"
      aria-label="QP dither mark"
      className="site-effect-locked relative h-[210px] w-full overflow-hidden md:h-full"
    >
      <QpDither className="text-foreground" />
    </div>
  );
}
