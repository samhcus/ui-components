"use client";

import { useRef, useState } from "react";
import { playSound, SOUND_PACK, type SoundName } from "@/lib/ui-sound";
import { notify } from "@/components/notification";
import { cn } from "@/lib/utils";

const EASE = "ease-[cubic-bezier(0.23,1,0.32,1)]";

// The pack is a weight ladder; the grid lays it out as that ladder so you read
// "feather to firm" spatially. With four cues per tier the grid packs to a full
// four-by-four — every row filled, no ragged half-rows or empty slots.
const TIERS = ["Feather", "Light", "Medium", "Firm"] as const;
const TIER_LEVEL: Record<(typeof TIERS)[number], number> = { Feather: 1, Light: 2, Medium: 3, Firm: 4 };

/** One playable cue: a plain text chip, the word centred. Tap to hear it. No icon,
 *  no meter — just the label, so the grid reads as a clean block of names. */
function HapticCell({ name, label }: { name: SoundName; label: string }) {
  return (
    <button
      type="button"
      onClick={() => playSound(name)}
      aria-label={`Play ${label} haptic`}
      className={cn(
        "flex items-center justify-center rounded-lg border border-border bg-card px-3 py-2.5 text-center text-[12.5px] font-medium leading-none text-foreground outline-none transition-[transform,background-color,border-color] duration-150 active:scale-[0.96]",
        EASE,
        "[@media(hover:hover)]:hover:border-foreground/25 [@media(hover:hover)]:hover:bg-muted/40",
      )}
    >
      {label}
    </button>
  );
}

/** The four-segment weight indicator that sits beside each tier's name. */
function WeightDots({ level }: { level: number }) {
  return (
    <span className="flex items-center gap-[3px]" aria-hidden>
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={cn("h-[6px] w-[6px] rounded-[2px]", n <= level ? "bg-foreground/80" : "bg-border")}
        />
      ))}
    </span>
  );
}

/** The whole pack, laid out as its weight ladder — tap any cue to hear it. */
export function WebHapticsGrid() {
  return (
    <div className="flex flex-col gap-3.5">
      {TIERS.map((tier) => {
        const items = SOUND_PACK.filter((s) => s.weight === tier);
        return (
          <div key={tier}>
            <div className="mb-1.5 flex items-center gap-3 px-0.5">
              <span className="shrink-0 text-[11.5px] font-medium text-muted-foreground">{tier}</span>
              <span className="h-px flex-1 bg-border/70" />
              <WeightDots level={TIER_LEVEL[tier]} />
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {items.map((s) => (
                <HapticCell key={s.name} name={s.name} label={s.label} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const NUBS = 18; // a strip of feather nubs to sweep a cursor across

/** Hovering-nub preview: sweep a pointer across the strip and each nub answers
 *  with the feather hover cue. The throttle turns a fast pass into a soft patter
 *  rather than a stacked drone — the same one the island gives when the cursor
 *  grazes its buttons. Each nub lifts under the pointer so you see the cue land
 *  exactly as you hear it. */
export function WebHapticsHoverNubs() {
  const [lit, setLit] = useState<number | null>(null);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-[14px] text-foreground">Hover</span>
        <span className="text-[12px] text-muted-foreground">Sweep across</span>
      </div>
      <div className="flex items-end justify-between gap-[3px] py-2" aria-hidden onPointerLeave={() => setLit(null)}>
        {Array.from({ length: NUBS }, (_, i) => (
          <span
            key={i}
            onPointerEnter={() => {
              playSound("hover");
              setLit(i);
            }}
            className={cn(
              "h-8 flex-1 cursor-pointer rounded-[5px] transition-[transform,background-color] duration-200",
              EASE,
              lit === i
                ? "-translate-y-1.5 bg-foreground"
                : "bg-muted [@media(hover:hover)]:hover:bg-foreground/40",
            )}
          />
        ))}
      </div>
    </div>
  );
}

/** Live UI to feel the pack in context: a toggle, a smooth slider, a confirm, a notify. */
export function WebHapticsPlayground() {
  const [on, setOn] = useState(false);
  const [val, setVal] = useState(0.5); // 0..1, continuous — no detents, the fill tracks the pointer
  const lastTick = useRef(0.5);

  // Smooth, continuous drag: the fill follows the pointer exactly. A soft tick
  // fires only once the value has travelled a little, so a slow drag whispers a
  // patter and a fast drag doesn't stack the cue into a buzz.
  const toVal = (e: React.PointerEvent, capture?: boolean) => {
    const el = e.currentTarget as HTMLDivElement;
    if (capture) el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    const raw = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setVal(raw);
    if (Math.abs(raw - lastTick.current) >= 0.045) {
      lastTick.current = raw;
      playSound("haptic");
    }
  };

  const pct = val * 100;

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
      {/* Toggle — on/off cue */}
      <div className="flex items-center justify-between">
        <span className="text-[14px] text-foreground">Toggle</span>
        <button
          type="button"
          onClick={() => {
            const n = !on;
            playSound(n ? "on" : "off");
            setOn(n);
          }}
          aria-pressed={on}
          aria-label="Toggle"
          className={cn("relative h-6 w-11 rounded-[8px] outline-none transition-[background-color,transform] duration-200 active:scale-[0.97]", EASE, on ? "bg-foreground" : "bg-muted")}
        >
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-[6px] bg-background shadow-sm transition-transform duration-200", EASE, on ? "translate-x-[22px]" : "translate-x-0.5")} />
        </button>
      </div>

      {/* Slider — smooth and continuous, no detents */}
      <div className="flex items-center gap-4">
        <span className="shrink-0 text-[14px] text-foreground">Slider</span>
        <div
          onPointerDown={(e) => toVal(e, true)}
          onPointerMove={(e) => e.buttons === 1 && toVal(e)}
          aria-label="Slider"
          className="relative h-4 flex-1 cursor-pointer touch-none rounded-md bg-muted"
        >
          <div className="absolute inset-y-0 left-0 rounded-md bg-foreground" style={{ width: `${pct}%` }} />
          <span
            className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[5px] border-2 border-background bg-foreground shadow-[0_1px_4px_rgba(0,0,0,0.35)]"
            style={{ left: `${pct}%` }}
          />
        </div>
      </div>

      {/* Actions: success + the notification bell */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => playSound("success")}
          className={cn("flex-1 rounded-xl bg-foreground py-2.5 text-[14px] font-medium text-background outline-none transition-transform duration-150 active:scale-[0.97]", EASE)}
        >
          Confirm
        </button>
        <button
          type="button"
          onClick={() => {
            playSound("ding");
            notify.system("Web Haptics", "That is the notification bell from the pack.", { duration: 2600 });
          }}
          className={cn("flex-1 rounded-xl border border-border py-2.5 text-[14px] font-medium text-foreground outline-none transition-[transform,background-color] duration-150 active:scale-[0.97] [@media(hover:hover)]:hover:bg-muted/50", EASE)}
        >
          Notify me
        </button>
      </div>
    </div>
  );
}
