"use client";

import { posts, formatDate } from "@/lib/writing";
import { Reveal } from "@/components/reveal";
import { Flags } from "@/components/brand/flags";
import { SocialDock } from "@/components/brand/social-dock";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Globe3D } from "@/components/ui/3d-globe";

/** Same pin the Samuel widget's globe uses. */
const GLOBE_MARKERS = [
  { lat: 47.6062, lng: -122.3321, src: "", label: "Seattle, WA" },
];

/** Derived from the newest dated post so it never drifts. Shown in the reading-gif header. */
const LAST_UPDATED =
  formatDate(
    posts
      .map((p) => p.date)
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1),
  ) ?? "";

/**
 * "Reading" — its own section (home page only, no longer in the global footer).
 * The train footage sits behind a proper legibility scrim; the social links
 * are composed on top, fully legible at rest.
 */
export function ReadingSection() {
  return (
    <section id="reading" className="px-6 pt-12 pb-7">
      <div className="mx-auto max-w-2xl">
        <Reveal>
          {/* 1. The reading gif sits above everything */}
          <div id="reading-gif" className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border md:aspect-[16/7]">
            <img
              src="/reading/reading.gif"
              alt="Reading on a moving train"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full select-none object-cover"
            />
            {/* Legibility scrim — grounds the content over unpredictable footage */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/55 to-black/50" />

            {/* Social links. Tooltips portal to the body, so they clear the gif's clip. */}
            <SocialDock />
          </div>

          {/* 2. Below the gif: flags (left) + last-updated (right), aligned in one row */}
          <div className="mt-14 flex items-center justify-between gap-3 px-0.5">
            <Flags />
            <span className="shrink-0 text-right text-[11px] font-medium tracking-tight text-muted-foreground">
              Last updated · {LAST_UPDATED}
            </span>
          </div>

          {/* 3. Placeholder copy — TODO(Samuel): swap this lorem for the real intro */}
          <p className="mt-4 px-0.5 text-[14px] leading-relaxed text-muted-foreground">
            <strong className="font-semibold text-foreground">
              I&apos;m pursuing a business major in{" "}
              <Tooltip>
                <TooltipTrigger
                  render={<span />}
                  className="cursor-default underline decoration-muted-foreground/40 underline-offset-2"
                >
                  Seattle
                </TooltipTrigger>
                <TooltipContent side="top" className="overflow-hidden rounded-[20px] p-0">
                  <div className="h-[180px] w-[180px]">
                    <Globe3D
                      className="h-full w-full"
                      markers={GLOBE_MARKERS}
                      config={{
                        autoRotateSpeed: 0.15,
                        showAtmosphere: true,
                        atmosphereColor: "#E5E7EB",
                        atmosphereIntensity: 0.15,
                        atmosphereBlur: 2,
                        enableZoom: false,
                        radius: 2,
                        ambientIntensity: 0.8,
                        pointLightIntensity: 2.0,
                      }}
                    />
                  </div>
                </TooltipContent>
              </Tooltip>
              .
            </strong>{" "}
            Lorem ipsum dolor sit <strong className="font-semibold text-foreground">amet</strong>, consectetur{" "}
            <span className="underline decoration-muted-foreground/40 underline-offset-2">adipiscing</span> elit. Sed do
            eiusmod <strong className="font-semibold text-foreground">tempor</strong> incididunt ut labore et{" "}
            <span className="underline decoration-muted-foreground/40 underline-offset-2">dolore</span> magna aliqua. Ut
            enim ad <span className="underline decoration-muted-foreground/40 underline-offset-2">minim</span> veniam, quis
            nostrud <strong className="font-semibold text-foreground">exercitation</strong> ullamco laboris nisi ut aliquip
            ex ea commodo <span className="underline decoration-muted-foreground/40 underline-offset-2">consequat</span>.
            Duis aute irure dolor in <strong className="font-semibold text-foreground">reprehenderit</strong> in voluptate
            velit esse cillum dolore eu <span className="underline decoration-muted-foreground/40 underline-offset-2">fugiat</span>{" "}
            nulla pariatur.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
