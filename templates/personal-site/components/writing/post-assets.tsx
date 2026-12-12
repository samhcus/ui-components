"use client";

import { cn } from "@/lib/utils";

/** Real image thumbnails per post, shown as a small stack in front of the writing
 *  in the feed. */
export const POST_THUMBS: Record<string, string[]> = {
  "crisis-governance-necropolitics": [
    "/writing/crisis-governance/world-war-z.jpg",
    "/writing/crisis-governance/zone-one.jpg",
  ],
  "human-in-the-loop": [
    "/writing/human-in-the-loop/line-cover.svg",
  ],
  "chi-chi-woto": [
    "/writing/chi-chi/woto-woto-window.jpg",
    "/writing/chi-chi/chi-chi-bed.jpg",
    "/writing/chi-chi/woto-woto-face.jpg",
  ],
};

const EASE = "duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]";
// Same outline as the flags: dark grey in light mode, a light grey lifted off
// the dark background in dark mode.
const THUMB_STYLE = { borderColor: "var(--flag-border)" } as const;

/**
 * A pile of a post's photo thumbnails, overlapping like the flag stack —
 * landscape cards, not square crops. On hover the middle card sorta stays while
 * the left and right cards lift diagonally out. Everything moves with transforms
 * only, so the pile never changes width and never pushes or clips the writing.
 */
export function PostAssets({
  slug,
  thumbs: thumbsProp,
  showEmpty,
  className,
}: {
  /** Look thumbnails up by post slug. */
  slug?: string;
  /** Or pass an explicit set (e.g. the "More" row aggregating hidden posts). */
  thumbs?: string[];
  /** With no thumbnails, draw a dashed empty frame instead of nothing. */
  showEmpty?: boolean;
  className?: string;
}) {
  const thumbs = (thumbsProp ?? (slug ? POST_THUMBS[slug] : undefined))?.slice(0, 3);
  if (!thumbs?.length) {
    if (!showEmpty) return null;
    return (
      <span className={cn("inline-flex shrink-0 items-center", className)} aria-hidden>
        <span
          style={THUMB_STYLE}
          className="block h-[32px] w-[46px] rounded-[4px] border-2 border-dashed bg-transparent"
        />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex shrink-0 items-center", className)} aria-hidden>
      {thumbs.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- tiny decorative thumbnail
        <img
          key={i}
          src={`${src}?auto=format&fit=crop&w=160&q=70`}
          alt=""
          loading="lazy"
          decoding="async"
          style={THUMB_STYLE}
          className={cn(
            "h-[32px] w-[46px] origin-bottom rounded-[4px] border-2 object-cover shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition-transform",
            EASE,
            // Left card: front of the pile, lifts up and to the left.
            i === 0 && "z-30 -rotate-6 group-hover/post:-translate-x-2 group-hover/post:-translate-y-2 group-hover/post:-rotate-12",
            // Middle card: sorta stays, just a hair of lift.
            i === 1 && "z-20 -ml-7 rotate-3 group-hover/post:-translate-y-0.5",
            // Right card: lifts up and to the right (into the gap, never over the text).
            i === 2 && "z-10 -ml-7 -rotate-3 group-hover/post:translate-x-2 group-hover/post:-translate-y-2 group-hover/post:rotate-12"
          )}
        />
      ))}
    </span>
  );
}
