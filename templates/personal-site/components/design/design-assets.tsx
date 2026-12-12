"use client";

import Image from "next/image";
import type { DesignAsset } from "@/lib/design";
import { cn } from "@/lib/utils";

const EASE = "duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]";
const THUMB_STYLE = { borderColor: "var(--flag-border)" } as const;

/**
 * A pile of a post's asset thumbnails, overlapping like the flag stack — the
 * same overlapping-card motion the Writing feed uses. Transforms only, so the
 * pile never changes width and never pushes or clips the title. "contain" marks
 * sit on a neutral paper so transparent art stays legible; wide art covers.
 */
export function DesignAssets({
  assets,
  paper,
  className,
}: {
  assets: DesignAsset[];
  paper?: boolean;
  className?: string;
}) {
  // Typed empty state — no fake art. A single dashed frame holds the slot so the
  // title lines up with the other rows and reads as "assets on the way".
  if (!assets.length) {
    return (
      <span className={cn("inline-flex shrink-0 items-center", className)} aria-hidden>
        <span
          style={THUMB_STYLE}
          className="block h-[32px] w-[46px] rounded-[4px] border-2 border-dashed bg-transparent"
        />
      </span>
    );
  }
  const thumbs = assets.slice(0, 3);

  // A single asset has no pile to fan out of, so the stack tilt/rotate reads as a
  // lone crooked card. Sit it flat and, on hover, lift it straight up — nothing else.
  if (thumbs.length === 1) {
    const asset = thumbs[0];
    const contain = asset.fit === "contain";
    return (
      <span className={cn("inline-flex shrink-0 items-center", className)} aria-hidden>
        <span
          style={THUMB_STYLE}
          className={cn(
            "relative block h-[32px] w-[46px] overflow-hidden rounded-[4px] border-2 shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition-transform group-hover/post:-translate-y-1.5",
            contain && paper ? "bg-neutral-100 dark:bg-neutral-200" : "bg-muted",
            EASE
          )}
        >
          <Image
            src={asset.src}
            alt=""
            fill
            sizes="46px"
            unoptimized={asset.unoptimized}
            className={cn(contain ? "object-contain p-[3px]" : "object-cover")}
          />
        </span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex shrink-0 items-center", className)} aria-hidden>
      {thumbs.map((asset, i) => {
        const contain = asset.fit === "contain";
        return (
          <span
            key={i}
            style={THUMB_STYLE}
            className={cn(
              "relative block h-[32px] w-[46px] origin-bottom overflow-hidden rounded-[4px] border-2 shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition-transform",
              contain && paper ? "bg-neutral-100 dark:bg-neutral-200" : "bg-muted",
              EASE,
              i === 0 &&
                "z-30 -rotate-6 group-hover/post:-translate-x-2 group-hover/post:-translate-y-2 group-hover/post:-rotate-12",
              i === 1 && "z-20 -ml-7 rotate-3 group-hover/post:-translate-y-0.5",
              i === 2 &&
                "z-10 -ml-7 -rotate-3 group-hover/post:translate-x-2 group-hover/post:-translate-y-2 group-hover/post:rotate-12"
            )}
          >
            <Image
              src={asset.src}
              alt=""
              fill
              sizes="46px"
              unoptimized={asset.unoptimized}
              className={cn(contain ? "object-contain p-[3px]" : "object-cover")}
            />
          </span>
        );
      })}
    </span>
  );
}
