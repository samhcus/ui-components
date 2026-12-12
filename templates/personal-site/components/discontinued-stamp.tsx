import { useId } from "react";
import { cn } from "@/lib/utils";

/** A lightly worn rubber-stamp imprint with a transparent face. */
export function DiscontinuedStamp({ className }: { className?: string }) {
  // The grid and expanded dialog can render together; each owns its ink filter.
  const inkId = useId();
  return (
    <span
      data-discontinued-stamp
      className={cn(
        "site-effect-locked pointer-events-none absolute left-1/2 top-1/2 z-30 w-[min(98%,420px)] -translate-x-1/2 -translate-y-1/2 rotate-[12deg] text-[#ae2429] dark:text-[#ef6266]",
        className,
      )}
    >
      <span className="sr-only">Discontinued</span>
      <svg aria-hidden="true" viewBox="0 0 420 84" fill="none" className="block w-full">
        <defs>
          <filter id={inkId} filterUnits="userSpaceOnUse" x="0" y="0" width="420" height="84" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.64" numOctaves="3" seed="12" result="grain" />
            <feColorMatrix in="grain" type="luminanceToAlpha" />
            <feComponentTransfer>
              <feFuncA type="table" tableValues="0 0 0.15 0.72 0.96 1 1 1" />
            </feComponentTransfer>
            <feComposite in="SourceGraphic" operator="in" />
          </filter>
        </defs>
        <g filter={`url(#${inkId})`}>
          <rect x="6" y="6" width="408" height="72" rx="2" stroke="currentColor" strokeWidth="3.5" />
          <rect x="12" y="12" width="396" height="60" rx="1" stroke="currentColor" strokeWidth="1" />
          <text
            x="210"
            y="54"
            textAnchor="middle"
            fill="currentColor"
            fontFamily="var(--font-inter-locked), sans-serif"
            fontSize="43"
            fontWeight="800"
            letterSpacing="1.8"
          >
            DISCONTINUED
          </text>
        </g>
      </svg>
    </span>
  );
}
