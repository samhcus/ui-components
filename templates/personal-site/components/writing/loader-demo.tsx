"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BAR_ENTRANCE,
  EASE_OUT,
  GLITCH_FACES,
  INTER,
  LIFT,
  WORD_DELAYS,
  barFillStyle,
  markStyle,
  useLoaderTimeline,
} from "@/components/loading-screen";

/**
 * A replayable, contained demo of the site's first-load curtain, for embedding in a
 * design post. It drives the SAME `useLoaderTimeline` state machine the real
 * `LoadingScreen` uses — never a re-derived copy — so it can't drift from what
 * ships. Unlike the real loader it:
 *  - renders in a bounded box, not `fixed inset-0`
 *  - never touches the site's "entered" sessionStorage flag or the real curtain
 *  - holds on the lifted end state until the visitor hits Replay
 */
export function LoaderDemo() {
  const [loopKey, setLoopKey] = useState(0);
  const { phase, mark, progress, barFilling, barSettled, started, reduce } = useLoaderTimeline({
    active: true,
    loopKey,
  });

  const leaving = phase === "out" || phase === "done";
  const words = ["Welcome", "to", "my", "website"];
  const { showMark, filter: markFilter, transform: markTransform, transition: markTransition } =
    markStyle({ phase, mark });

  return (
    <div className="mh-base flex flex-col gap-3">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-background">
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 grid place-items-center overflow-hidden",
            // Tailwind v4 `-translate-y-full` animates the `translate` property, so the
            // transition must list it or the wipe snaps (same fix as the real curtain).
            "transition-[translate,opacity]",
            leaving && "pointer-events-none",
            leaving && !reduce && "-translate-y-full",
            leaving && reduce && "opacity-0",
          )}
          style={{
            transitionDuration: `${LIFT}ms`,
            transitionTimingFunction: reduce ? EASE_OUT : "var(--ease-drawer)",
          }}
        >
          {/* Warm the glitch faces off-screen so the shuffle never renders a fallback. */}
          <div className="pointer-events-none absolute left-[-9999px] top-0 select-none text-3xl font-bold" aria-hidden>
            {[...GLITCH_FACES.map((f) => f.font), INTER].map((f) => (
              <span key={f} style={{ fontFamily: f, fontSizeAdjust: "none" }}>
                Samuel
              </span>
            ))}
          </div>

          <div className="flex flex-col items-center gap-3 md:gap-4">
            <div className="grid place-items-center">
              <div
                className={cn(
                  "flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 text-center [grid-area:1/1]",
                  "text-lg font-semibold tracking-tight text-foreground",
                  "transition-[opacity,filter] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
                  phase !== "welcome" && "opacity-0 blur-[6px]",
                )}
              >
                {words.map((w, i) => (
                  <span
                    key={w}
                    className={cn("inline-block", started ? "loader-word" : "opacity-0")}
                    style={{ animationDelay: `${WORD_DELAYS[i]}ms` }}
                  >
                    {w}
                  </span>
                ))}
              </div>

              <div
                className={cn(
                  "px-4 text-center [grid-area:1/1]",
                  "text-lg font-semibold tracking-tight text-foreground",
                  "transition-[opacity,filter] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
                  phase !== "name" && "opacity-0 blur-[6px]",
                )}
              >
                my name is
              </div>

              <span
                className={cn(
                  "select-none text-3xl font-bold tracking-tight text-foreground [grid-area:1/1] md:text-4xl",
                  showMark ? "opacity-100" : "opacity-0",
                )}
                style={{
                  fontFamily: mark.font,
                  fontSizeAdjust: "none",
                  color: mark.color || undefined,
                  filter: markFilter,
                  transform: markTransform,
                  transition: markTransition,
                }}
              >
                Samuel
              </span>
            </div>

            <div
              className={cn(reduce ? "opacity-100" : started ? "loader-word" : "opacity-0")}
              style={reduce ? undefined : { animationDelay: `${BAR_ENTRANCE}ms` }}
            >
              <div className="loader-track relative h-[3px] w-24 rounded-full md:w-40">
                <div
                  className={cn(
                    "absolute inset-0 origin-left rounded-full",
                    barSettled && !reduce && "loader-bar-settle",
                  )}
                  style={barFillStyle({ progress, barFilling, reduce })}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setLoopKey((k) => k + 1)}
        className={cn(
          "inline-flex w-fit items-center gap-1.5 self-center rounded-lg border border-border bg-card px-3 py-1.5 text-[12.5px] font-medium text-foreground outline-none",
          "transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]",
          "[@media(hover:hover)]:hover:border-foreground/25 [@media(hover:hover)]:hover:bg-muted/40",
        )}
      >
        <RotateCcw size={13} strokeWidth={2} aria-hidden />
        Replay
      </button>
    </div>
  );
}
