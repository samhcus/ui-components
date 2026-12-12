"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { GlobeHemisphereWest, ToggleRight, CursorClick, TextT, Cube, Sparkle, DiscordLogo } from "@phosphor-icons/react";
import { projects, type Project } from "@/lib/projects";
import { DISCORD_INVITE } from "@/lib/socials";
import { Reveal } from "@/components/reveal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WokLogo } from "@/components/brand/wok-logo";
import { AgentRosterFace } from "@/components/agent-roster";
import { PixelWordmark, PIXEL_PALS_COLORS } from "@/components/brand/pixel-wordmark";
import { SandboxWordmark } from "@/components/brand/sandbox-wordmark";
import { ComponentsWordmark } from "@/components/brand/components-wordmark";
import { ChopsticksWordmark } from "@/components/brand/chopsticks-wordmark";
import { FreeTag } from "@/components/free-tag";
import { ProjectsWordmark } from "@/components/brand/projects-wordmark";
import { ClainLogo, ClainWordmark } from "@/components/brand/clain-wordmark";
import { MadhousePanel } from "@/components/madhouse-panel";
import { QpDitherPanel } from "@/components/qp-dither-panel";
import { WitgamPanel } from "@/components/witgam-panel";
import { DiscontinuedStamp } from "@/components/discontinued-stamp";
import { ComponentsEditorCard, DEFAULT_PANEL, type PanelState } from "@/components/components-panel-editor";

import {
  MorphingDialog,
  MorphingDialogTrigger,
  MorphingDialogContainer,
  MorphingDialogContent,
  MorphingDialogTitle,
  MorphingDialogSubtitle,
  MorphingDialogDescription,
} from "@/components/motion-primitives/morphing-dialog";

/* ─── Rich faces ───────────────────────────────────────────────────────
   Shown at rest ONLY for signature tiles (sandbox, pixel pals). For every
   other project the rich face lives in the expanded dialog — the grid stays
   calm, and each project's color arrives on hover + expand. Faces never
   render the project name; the label row owns that (one source of truth). */

function OrinadusFace() {
  return (
    <div className="relative h-full overflow-hidden bg-[#07130F]">
      <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 0%, rgba(16,185,129,0.20) 0%, transparent 55%)" }} />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(16,185,129,0.4), transparent)" }} />
      <div className="relative flex h-full items-center justify-center">
        <span aria-hidden className="h-9 w-9 rounded-[4px] border border-[#10B981]/40" style={{ boxShadow: "inset 0 0 12px rgba(16,185,129,0.35), 0 0 20px rgba(16,185,129,0.15)" }} />
      </div>
    </div>
  );
}

function ComponentsFace() {
  return (
    <div className="relative h-full overflow-hidden bg-[#0C0C10]">
      <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(95% 75% at 50% 0%, rgba(255,255,255,0.10) 0%, transparent 60%)" }} />
      <div className="relative flex h-full flex-col justify-center gap-2 px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 items-center rounded-lg border border-white/15 bg-white/10 px-2.5 text-[9.5px] font-medium text-white/85">Button</span>
          <span className="flex h-5 w-9 items-center rounded-full bg-white px-0.5 shadow-[0_0_12px_rgba(255,255,255,0.35)]">
            <span className="h-4 w-4 translate-x-3.5 rounded-full bg-[#0C0C10]" />
          </span>
        </div>
        <span className="flex h-6 items-center rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-[9.5px] text-white/40">input…</span>
      </div>
    </div>
  );
}

function ClainFace() {
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden bg-transparent px-5 py-3">
      <div className="flex items-center gap-3.5">
        <ClainLogo className="h-14 w-14" />
        <ClainWordmark className="text-[31px]" />
      </div>
    </div>
  );
}

function ChopsticksFace() {
  return (
    <div className="relative h-full overflow-hidden bg-[#2B2D31] font-[family-name:var(--font-nunito)]">
      <div className="flex h-full flex-col justify-center gap-2 px-5">
        <div className="flex gap-3">
          <Image src="/brand/chopsticks.png" alt="" width={38} height={38} className="h-[38px] w-[38px] shrink-0 rounded-[3px]" />
          <div className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="text-[13px] font-bold text-[#7EC8F2]">Chopsticks</span>
              <span className="rounded-[4px] bg-[#5865F2] px-1 py-px text-[8.5px] font-bold leading-[1.4] text-white">bot</span>
            </span>
            <p className="text-[12.5px] leading-snug text-[#DBDEE1]">Self-hosted. Open source. Yours.</p>
          </div>
        </div>
        <div className="ml-[50px] flex items-center gap-2 rounded-lg bg-[#383A40] px-3 py-1.5 text-[11px] text-[#B5BAC1]">
          <span className="font-semibold text-[#7EC8F2]">/serve</span>
          <span className="h-3 w-px bg-[#4E5058]" />
          <span>pick up your server</span>
        </div>
      </div>
    </div>
  );
}

function WokFace() {
  return (
    <div className="relative h-full overflow-hidden bg-[#0B0B0B] px-4 pt-3.5">
      <div aria-hidden className="absolute -top-16 left-1/2 h-[200px] w-[380px] -translate-x-1/2" style={{ background: "radial-gradient(ellipse, rgba(249,115,22,0.20) 0%, transparent 70%)" }} />
      <div className="relative flex items-center gap-2">
        <span className="mh-steam inline-block animate-[mh-steam_3.2s_ease-in-out_infinite] text-[#F97316]"><WokLogo size={20} /></span>
        <span className="text-[13.5px] font-semibold tracking-tight text-[#F0EDE8]">Wok Specialists</span>
      </div>
      <div className="relative mt-3 rounded-xl border border-[#242424] bg-[#141414] shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
        <div className="flex items-center gap-2 border-b border-[#202020] px-3 py-1.5">
          <span className="h-3 w-3 rounded-[3px] border-2 border-[#3A3A3A]" />
          <span className="flex-1 truncate rounded-md bg-[#0F0F0F] px-2 py-0.5 text-[10px] text-[#8A8A8A]">samuel.wokspec.org</span>
        </div>
        <div className="flex items-center gap-1 px-3 py-2.5">
          {[{ label: "Kitchen", color: "#F97316" }, { label: "Fridge", color: "#22C55E" }, { label: "Shelf", color: "#3B82F6" }].map((tab) => (
            <span key={tab.label} className="inline-flex items-center gap-1 rounded-md border border-[#242424] bg-[#1A1A1A] px-2 py-1 text-[9.5px] font-medium text-[#F0EDE8]/85">
              <span className="h-1.5 w-1.5 rounded-[3px]" style={{ background: tab.color }} />
              {tab.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function LiquidUIFace() {
  const tiles = ["#67E8F9", "#A5F3FC", "#22D3EE", "#0EA5E9"];
  return (
    <div className="relative h-full overflow-hidden" style={{ background: "linear-gradient(150deg, #0B3A47 0%, #0E7490 100%)" }}>
      <div className="relative flex h-full items-center justify-center">
        <div className="relative flex items-end gap-2 overflow-hidden rounded-2xl border border-white/25 bg-white/10 px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.25)] backdrop-blur-md">
          {tiles.map((c, i) => (
            <span key={i} className="h-7 w-7 rounded-xl border border-white/30" style={{ background: `linear-gradient(160deg, ${c}, transparent)`, boxShadow: "inset 0 1px 2px rgba(255,255,255,0.5)" }} />
          ))}
          <span aria-hidden className="mh-glass-sheen pointer-events-none absolute inset-y-0 w-12 bg-white/30 blur-md animate-[mh-glass-sheen_3.6s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}

/** Components rest face — a colorful "set" of component glyphs that previews the
 *  the standalone UI Components catalog (Essentials · Interactive · Experiments).
 *  An array of
 *  vibrant hues (no single brand color); the tiles lift in a soft stagger on
 *  hover, echoing the playful character of the Sandbox tile. Carries a "Free" tag. */
const COMPONENT_TILES = [
  { Icon: ToggleRight, color: "#22C55E", label: "toggles" },
  { Icon: CursorClick, color: "#3B82F6", label: "buttons" },
  { Icon: TextT, color: "#F59E0B", label: "type" },
  { Icon: Cube, color: "#EC4899", label: "experiments" },
  { Icon: Sparkle, color: "#14B8A6", label: "motion" },
];

function ComponentsRestFace() {
  return (
    <div className="relative h-full px-4 pt-4">
      <div className="flex flex-wrap gap-2">
        {COMPONENT_TILES.map(({ Icon, color, label }, i) => (
          <span
            key={label}
            aria-hidden
            className="flex h-9 w-9 items-center justify-center rounded-[11px] text-white shadow-[0_3px_10px_rgba(0,0,0,0.12)] transition-transform duration-200 [transition-timing-function:var(--ease-out)] [@media(hover:hover)]:group-hover:-translate-y-1"
            style={{ background: color, transitionDelay: `${i * 35}ms` }}
          >
            <Icon size={18} weight="bold" />
          </span>
        ))}
      </div>
      {/* A dangling, tuggable "Free" hang-tag punched into the top-right corner. */}
      <FreeTag />
    </div>
  );
}

/** Chopsticks rest face — a Discord-style user profile card. The real bot avatar
 *  (circular, online-dot notched in) sits beside the Chopsticks wordmark inside a
 *  bordered Discord-dark card with a blurple accent and a Discord tag. */
function ChopsticksAvatarFace() {
  return (
    <div className="site-effect-locked relative flex h-full w-full items-center">
      {/* Slanted at rest; on hover it springs upright with a soft overshoot. */}
      <div className="relative flex h-full w-full -rotate-[5deg] items-center gap-3 overflow-hidden rounded-2xl border border-[#3F4147] bg-[rgba(23,30,52,0.76)] px-3.5 py-3 font-[family-name:var(--font-nunito)] shadow-[0_14px_34px_rgba(0,0,0,0.28)] backdrop-blur-lg backdrop-brightness-50 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] [@media(hover:hover)]:group-hover:rotate-0">
        {/* Discord-style accent rail down the left edge */}
        <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#5865F2] to-[#7EC8F2]" />
        <div className="relative shrink-0">
          <Image
            src="/brand/chopsticks.png"
            alt=""
            width={112}
            height={112}
            className="h-14 w-14 rounded-full object-cover shadow-[0_4px_14px_rgba(0,0,0,0.35)] ring-2 ring-[#1E1F22] transition-transform duration-200 [transition-timing-function:var(--ease-out)] [@media(hover:hover)]:group-hover:scale-[1.04]"
          />
          {/* online-status dot, ringed by the card colour like a real Discord avatar */}
          <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#2B2D31] p-[3px]">
            <span className="block h-full w-full rounded-full bg-[#23A55A]" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <ChopsticksWordmark className="text-[18px] max-md:text-[16px]" />
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#5865F2] px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
              <DiscordLogo size={11} weight="fill" />
              Discord
            </span>
          </div>
          <p className="mt-1 truncate text-[11.5px] text-[#B5BAC1]">Self-hosted. Open source. Yours.</p>
        </div>
      </div>
    </div>
  );
}

/** Discord's community-server marker — a little white badge with a house glyph,
 *  shown in front of the server name, exactly like Discord tags a community. */
function CommunityBadge({ size = 15 }: { size?: number }) {
  // Discord's community-server marker: a white scalloped seal (spiky-rounded
  // bumps) with the house punched through it as a cutout, so the dark card
  // shows through the house.
  const gradientId = `community-badge-${useId().replace(/:/g, "")}`;
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
    >
      <defs>
        <linearGradient id={gradientId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f28bdc" />
          <stop offset="0.52" stopColor="#c35bd9" />
          <stop offset="1" stopColor="#7558e8" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradientId})`}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M20.08 14.63Q20.9 18.47 17 18.88Q15.4 22.46 12 20.5Q8.6 22.46 7 18.88Q3.1 18.47 3.92 14.63Q1 12 3.92 9.37Q3.1 5.53 7 5.12Q8.6 1.54 12 3.5Q15.4 1.54 17 5.12Q20.9 5.53 20.08 9.37Q23 12 20.08 14.63ZM12 6.9 17 11.1V16.7H13.5V13.5H10.5V16.7H7V11.1L12 6.9Z"
      />
    </svg>
  );
}

/** The Chopsticks bot as a floating Discord user card. Compact so it stacks snug
 *  with the server card below; clicking morphs open the project detail. */
function ChopsticksCard({ project }: { project: Project }) {
  return (
    <a
      href={project.href ?? "#"}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${project.name}`}
      className="group relative flex h-full min-h-0 basis-0 flex-1 w-full overflow-visible text-left"
    >
      <ChopsticksAvatarFace />
    </a>
  );
}

/** Samuel's own server — the twin of the Chopsticks card: the memoji as the
 *  server avatar, the community house badge in front of @samhcus, a Server tag.
 *  Clicking morphs open a small join panel with the real invite. */
function DiscordServerCard() {
  return (
    <MorphingDialog transition={{ type: "spring", bounce: 0.05, duration: 0.28 }}>
      <MorphingDialogTrigger className="group relative flex h-full min-h-0 basis-0 flex-1 w-full overflow-visible text-left">
        {/* Slanted at rest; on hover it springs upright with a soft overshoot. */}
        <div className="site-effect-locked relative flex h-full w-full -rotate-[5deg] items-center gap-3 overflow-hidden rounded-2xl border border-[#3F4147] bg-[rgba(23,30,52,0.76)] px-3.5 py-3 font-[family-name:var(--font-nunito)] shadow-[0_14px_34px_rgba(0,0,0,0.28)] backdrop-blur-lg backdrop-brightness-50 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] [@media(hover:hover)]:group-hover:rotate-0">
          <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#5865F2] to-[#7EC8F2]" />
          <div className="relative shrink-0">
            <Image src="/brand/samuel-memoji.png" alt="" width={112} height={112} className="h-14 w-14 rounded-full object-cover object-top shadow-[0_4px_14px_rgba(0,0,0,0.35)] ring-2 ring-[#1E1F22] transition-transform duration-200 [transition-timing-function:var(--ease-out)] [@media(hover:hover)]:group-hover:scale-[1.04]" />
            <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#2B2D31] p-[3px]">
              <span className="block h-full w-full rounded-full bg-[#23A55A]" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <MorphingDialogTitle className="flex min-w-0 items-center gap-1.5">
                <CommunityBadge />
                <span className="truncate text-[18px] font-bold tracking-tight text-[#F2F3F5] max-md:text-[16px]">@samhcus</span>
              </MorphingDialogTitle>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#5865F2] px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
                <DiscordLogo size={11} weight="fill" />
                Server
              </span>
            </div>
            <MorphingDialogSubtitle className="mt-1 truncate text-[11.5px] text-[#B5BAC1]">
              Community Discord Server
            </MorphingDialogSubtitle>
          </div>
        </div>
      </MorphingDialogTrigger>

      <MorphingDialogContainer>
        <MorphingDialogContent
          style={{ borderRadius: "16px" }}
          className="pointer-events-auto relative flex w-full flex-col overflow-hidden border border-[#3F4147] bg-[rgba(23,30,52,0.82)] font-[family-name:var(--font-nunito)] shadow-[0_32px_80px_rgba(0,0,0,0.4)] backdrop-blur-xl backdrop-brightness-50 md:w-[420px]"
        >
          <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#5865F2] to-[#7EC8F2]" />
          <div className="flex items-center gap-3.5 p-5">
            <div className="relative shrink-0">
              <Image src="/brand/samuel-memoji.png" alt="" width={128} height={128} className="h-16 w-16 rounded-full object-cover object-top ring-2 ring-[#1E1F22]" />
              <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-[#2B2D31] p-[3.5px]">
                <span className="block h-full w-full rounded-full bg-[#23A55A]" />
              </span>
            </div>
            <div className="min-w-0">
              <MorphingDialogTitle className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#F2F3F5]">
                <CommunityBadge size={18} />
                @samhcus
              </MorphingDialogTitle>
              <MorphingDialogSubtitle className="mt-0.5 text-[12px] text-[#B5BAC1]">
                Community Discord Server
              </MorphingDialogSubtitle>
            </div>
          </div>

          <div className="site-effect-locked px-5 pb-5">
            <MorphingDialogDescription disableLayoutAnimation variants={DESC_VARIANTS}>
              <p className="text-[13.5px] leading-relaxed text-[#DBDEE1]">
                Join my Discord server!
              </p>
              <a
                href={DISCORD_INVITE}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#5865F2] px-4 text-[13px] font-semibold text-white transition-[background-color,transform] duration-150 [transition-timing-function:var(--ease-out)] [@media(hover:hover)]:hover:bg-[#4752C4] active:scale-[0.98]"
              >
                <DiscordLogo size={16} weight="fill" /> Join server
              </a>
            </MorphingDialogDescription>
          </div>
        </MorphingDialogContent>
      </MorphingDialogContainer>
    </MorphingDialog>
  );
}

/** The Chopsticks bot and the @samhcus server, stacked snug in one grid cell. */
function ChopsticksDiscordStack({ project }: { project: Project }) {
  return (
    <div className="flex h-full min-h-0 flex-col justify-center gap-2.5">
      <ChopsticksCard project={project} />
      <DiscordServerCard />
    </div>
  );
}

function SandboxFace({ showStamp = true }: { showStamp?: boolean } = {}) {
  return (
    <div className="relative h-full">
      {/* Title sits above (larger, in the card). The asset is oversized and bleeds
          past the panel's left/right/bottom edges, so the panel reads as if it's
          emerging FROM the sandbox rather than containing it. */}
      <Image src="/brand/sandbox.png" alt="Samdbox" width={1536} height={1024} priority className="pointer-events-none absolute -bottom-[46px] left-1/2 w-[131%] max-w-none -translate-x-1/2 saturate-[0.35] max-md:w-[70%] max-md:bottom-0" />
      {showStamp && <DiscontinuedStamp />}
    </div>
  );
}

const FACES: Record<string, () => React.JSX.Element> = {
  orinadus: OrinadusFace,
  clain: ClainFace,
  components: ComponentsFace,
  chopsticks: ChopsticksFace,
  "wok-specialists": WokFace,
  "liquid-ui": LiquidUIFace,
  "agent-roster": AgentRosterFace,
  sandbox: SandboxFace,
};

/* Signature tiles show their rich face at rest; everyone else stays calm. */
const SIGNATURE = new Set(["sandbox", "agent-roster", "clain"]);

/* ─── Calm rest face (the system) ─────────────────────────────────────
   A quiet monochrome anchor that blooms the project's accent on hover.
   Used at rest by every non-signature project. */

function CalmFace({ project }: { project: Project }) {
  return (
    <div className="relative h-full px-3 pt-3">
      {/* soft accent wash — invisible at rest, blooms from the mark on hover */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 [transition-timing-function:var(--ease-out)] group-hover:opacity-100"
        style={{ background: `radial-gradient(90% 90% at 0% 0%, ${project.soft} 0%, transparent 70%)` }}
      />
      {/* accent mark, anchored top-left with the label — soft tint → fills on hover */}
      <span className="relative flex h-11 w-11 overflow-hidden rounded-[13px] border border-border">
        <span
          aria-hidden
          className="absolute inset-0 opacity-30 transition-opacity duration-200 [transition-timing-function:var(--ease-out)] group-hover:opacity-100"
          style={{ background: project.accent }}
        />
      </span>
    </div>
  );
}

/* Component libraries Samuel rates — shown inside the expanded Components dialog
   so his registry sits in real, named company on the web. */
const COMPONENT_LIBRARIES = [
  { name: "shadcn/ui", href: "https://ui.shadcn.com", note: "the standard" },
  { name: "Aceternity UI", href: "https://ui.aceternity.com", note: "motion-heavy" },
  { name: "Magic UI", href: "https://magicui.design", note: "landing bling" },
  { name: "Kokonut UI", href: "https://kokonutui.com", note: "bold & fresh" },
  { name: "Motion Primitives", href: "https://motion-primitives.com", note: "spring-first" },
];

function ComponentLibraryList() {
  return (
    <div className="mt-5 border-t border-border pt-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground/50">
        In good company
      </p>
      <ul className="mt-2.5 flex flex-col gap-1.5">
        {COMPONENT_LIBRARIES.map((lib) => (
          <li key={lib.name}>
            <a
              href={lib.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group/lib flex items-baseline justify-between gap-3 rounded-md py-0.5 text-[13px] transition-colors duration-150 [transition-timing-function:var(--ease-out)] hover:text-foreground"
            >
              <span className="font-medium text-foreground/85 group-hover/lib:text-foreground">{lib.name}</span>
              <span className="text-[11.5px] text-muted-foreground/50">{lib.note}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─── Card ─────────────────────────────────────────────────────────────── */

const DESC_VARIANTS = {
  initial: { opacity: 0, y: 10, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 10, scale: 0.97 },
};

/** Keep each project title in its own identity system when one exists. */
function ProjectTitle({ slug, name, className }: { slug: string; name: string; className?: string }) {
  if (slug === "clain") return <ClainWordmark className={className} />;
  if (slug === "agent-roster") return <PixelWordmark text="Pixel Pals" colors={PIXEL_PALS_COLORS} className={className} />;
  if (slug === "sandbox") return <SandboxWordmark className={cn(className, "saturate-[0.35]")} />;
  if (slug === "components") return <ComponentsWordmark className={className} />;
  if (slug === "chopsticks") return <ChopsticksWordmark className={className} />;
  return <span className={className}>{name}</span>;
}

function StatusDot({ status }: { status: Project["status"] }) {
  return status === "live" ? (
    <span aria-label="live" className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 transition-colors duration-200 [transition-timing-function:var(--ease-out)] group-hover:bg-[var(--accent)]" />
  ) : (
    <span aria-label="building" className="h-1.5 w-1.5 rounded-full border border-muted-foreground/50 transition-colors duration-200 [transition-timing-function:var(--ease-out)] group-hover:border-[var(--accent)]" />
  );
}

function ProjectCard({ project }: { project: Project }) {
  const Face = FACES[project.slug];
  const signature = SIGNATURE.has(project.slug);
  // Sandbox inverts the layout: title on TOP, asset snug to the bottom.
  const titleOnTop = project.slug === "sandbox";
  // These panels let content spill past their edges (sandbox asset, dangling tag).
  const bleed = project.slug === "sandbox" || project.slug === "components";

  // The closed stamp belongs to the grid, above the Discord stacking host.
  // Expanded Sandbox keeps its own stamp inside the dialog.
  const restFace = titleOnTop ? (
    <SandboxFace showStamp={false} />
  ) : signature ? (
    Face && <Face />
  ) : project.slug === "chopsticks" ? (
    <ChopsticksAvatarFace />
  ) : project.slug === "components" ? (
    <ComponentsRestFace />
  ) : (
    <CalmFace project={project} />
  );
  const face = (
    <div className={cn("relative min-h-0 flex-1", titleOnTop ? "overflow-visible" : bleed ? "overflow-visible max-md:overflow-hidden" : "overflow-hidden")}>
      {restFace}
    </div>
  );

  // Pixel Pals is a live, self-interactive tile (belt controls, hover-to-play) — it
  // has no expanded view. Every other tile keeps its morphing-dialog expansion.
  const expandable = !["agent-roster"].includes(project.slug);
  const Title = expandable ? MorphingDialogTitle : "div";
  const Subtitle = expandable ? MorphingDialogSubtitle : "div";

  const label = (
    <div className={cn("relative z-20 flex shrink-0 items-end gap-2 px-3", titleOnTop ? "pb-1 pt-2" : project.slug === "agent-roster" ? "justify-between pb-0.5 pt-1.5" : "justify-between py-2.5")}>
      <div className={cn("min-w-0", titleOnTop && "ml-0.5")}>
        <Title className="text-[13px] font-semibold leading-tight text-foreground">
          <ProjectTitle
            slug={project.slug}
            name={project.name}
            className={titleOnTop ? "text-[28px] max-md:text-[22px]" : project.slug === "agent-roster" ? "text-[30px] max-md:text-[24px]" : "text-[20px]"}
          />
        </Title>
        {project.type && (
          <Subtitle className="mt-1 flex items-center gap-1.5 text-[10.5px] text-muted-foreground/55">
            <StatusDot status={project.status} />
            <span className="truncate">{project.type}</span>
          </Subtitle>
        )}
      </div>
    </div>
  );

  // Chopsticks carries its name inside the profile-card face, so it skips the
  // shared bottom label (which would duplicate the wordmark).
  const showLabel = !["chopsticks", "clain"].includes(project.slug);
  const cardBody = titleOnTop ? (
    <>
      {label}
      {face}
    </>
  ) : (
    <>
      {face}
      {showLabel && label}
    </>
  );

  const cardStyle: React.CSSProperties = {
    borderRadius: "16px",
    ["--accent" as string]: project.accent,
  };

  if (!expandable) {
    const closedCard = (
      <div
        style={cardStyle}
        className={cn(
          "group relative flex h-full w-full flex-col border border-border/60 bg-card/50 text-left backdrop-blur-[3px]",
          bleed ? "z-10 overflow-visible max-md:overflow-hidden" : "overflow-hidden"
        )}
      >
        {cardBody}
      </div>
    );
    return closedCard;
  }

  return (
    <MorphingDialog transition={{ type: "spring", bounce: 0.05, duration: 0.28 }}>
      <MorphingDialogTrigger
        style={cardStyle}
        aria-label={`Open ${project.name} project details${titleOnTop ? " (Discontinued)" : ""}`}
        className={cn(
          "group relative flex h-full w-full flex-col border border-border/60 bg-card/50 text-left backdrop-blur-[3px] transition-colors duration-200 [transition-timing-function:var(--ease-out)] hover:border-foreground/20",
          titleOnTop ? "z-10 overflow-visible" : bleed ? "z-10 overflow-visible max-md:overflow-hidden" : "overflow-hidden",
          // Chopsticks drops the tile panel entirely — the Discord user card IS
          // the graphic, floating on the page with no surface behind it.
          project.slug === "chopsticks" && "overflow-visible border-transparent bg-transparent shadow-none hover:border-transparent"
        )}
      >
        {cardBody}
      </MorphingDialogTrigger>

      <MorphingDialogContainer>
        <MorphingDialogContent
          style={{ borderRadius: "16px" }}
          className={cn(
            "pointer-events-auto relative flex w-full flex-col border border-border bg-background/82 shadow-[0_32px_80px_rgba(0,0,0,0.22)] backdrop-blur-xl md:w-[440px]",
            project.slug === "sandbox" ? "overflow-visible" : "overflow-hidden"
          )}
        >
          <div className={cn("h-44", project.slug === "sandbox" ? "overflow-visible" : "overflow-hidden")}>
            {Face && <Face />}
          </div>
          <div className="p-6">
            <MorphingDialogTitle className="text-xl font-semibold tracking-tight text-foreground">
              <ProjectTitle slug={project.slug} name={project.name} className="text-[26px]" />
            </MorphingDialogTitle>
            {project.type && (
              <MorphingDialogSubtitle className="mt-0.5 text-[12px] text-muted-foreground/60">{project.type}</MorphingDialogSubtitle>
            )}
            <MorphingDialogDescription disableLayoutAnimation variants={DESC_VARIANTS}>
              <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">{project.oneLiner}</p>
              {project.href ? (
                project.external ? (
                  <a href={project.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "sm" }), "mt-5")}>
                    <GlobeHemisphereWest size={14} weight="fill" /> Visit
                  </a>
                ) : (
                  <Link href={project.href} className={cn(buttonVariants({ size: "sm" }), "mt-5")}>
                    <GlobeHemisphereWest size={14} weight="fill" /> Open the library
                  </Link>
                )
              ) : null}
              {project.slug === "components" && <ComponentLibraryList />}
            </MorphingDialogDescription>
          </div>
        </MorphingDialogContent>
      </MorphingDialogContainer>
    </MorphingDialog>
  );
}

/* ─── Section ──────────────────────────────────────────────────────────── */

// Keep one project order on desktop and mobile. Swap now acts inside Components.
const PROJECT_SLUGS = ["components", "agent-roster", "sandbox", "clain", "chopsticks"];

export function ProjectsGrid() {
  const router = useRouter();

  // The "UI Components" tile is live-editable via its on-tile editor.
  const [panel, setPanel] = useState<PanelState>(DEFAULT_PANEL);
  // While the panel is being free-dragged it must float above every other
  // section, so lift its grid cell out of the z-20 cap up to the top.
  const [panelDragging, setPanelDragging] = useState(false);

  // Legacy deep link: /?play=lanyard&… now lives at /sandbox — forward it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const kind = params.get("play");
    if (kind === "lanyard" || kind === "ticket") {
      params.delete("play");
      const qs = params.toString();
      router.replace(`/sandbox/${kind}${qs ? `?${qs}` : ""}`);
    }
  }, [router]);

  const ordered = PROJECT_SLUGS.map((s) => projects.find((p) => p.slug === s)).filter(Boolean) as Project[];

  return (
    <section id="projects" className="relative px-6 py-7 pb-16">
      <div className="mx-auto max-w-2xl">
        <Reveal>
          <div className="flex min-h-[24px] items-center gap-2.5">
            <h2 className="flex h-[24px] items-center leading-none">
              <ProjectsWordmark className="text-[18px] leading-none" />
            </h2>
          </div>
        </Reveal>

        {/* Equal panels fill the max-w-2xl column and stay in their project slots. */}
        <div className="mt-6 grid auto-rows-[210px] grid-cols-1 gap-3 md:grid-cols-2 max-md:auto-rows-auto max-md:grid-cols-1 max-md:gap-2.5">
          {ordered.map((project) => {
            const isComponents = project.slug === "components";
            return (
              <div
                key={project.slug}
                data-project-slot={project.slug}
                className={cn(
                  "relative max-md:h-[210px]",
                  isComponents && (panelDragging ? "z-50" : "z-20"),
                  project.slug === "chopsticks" && "z-20"
                )}
              >
                {isComponents ? (
                  <ComponentsEditorCard
                    panel={panel}
                    onChange={setPanel}
                    onDraggingChange={setPanelDragging}
                  />
                ) : project.slug === "chopsticks" ? (
                  <ChopsticksDiscordStack project={project} />
                ) : (
                  <ProjectCard project={project} />
                )}
                {/* Keep this cell at z-auto: the stamp must escape the panel's
                    backdrop/motion context and paint above the Discord host. */}
                {project.slug === "sandbox" && <DiscontinuedStamp />}
              </div>
            );
          })}
          <MadhousePanel />
          <QpDitherPanel />
          <WitgamPanel />
        </div>
      </div>
    </section>
  );
}
