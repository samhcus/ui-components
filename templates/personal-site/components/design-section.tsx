"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CaretRight } from "@phosphor-icons/react";
import { Reveal } from "@/components/reveal";
import { DesignWordmark } from "@/components/brand/design-wordmark";
import { DesignAssets } from "@/components/design/design-assets";
import { DESIGN_BODIES } from "@/components/design/design-bodies";
import { QpDither } from "@/components/design/qp-dither";
import { PostOverlayShell } from "@/components/post-overlay-shell";
import { posts, formatDate, type DesignPost } from "@/lib/design";
import { useHoverFocus } from "@/hooks/useHoverFocus";
import { cn } from "@/lib/utils";

const EASE = [0.23, 1, 0.32, 1] as const;

/** One asset in the opened post — full art, never cropped, on a neutral card. */
function AssetCard({ post, index }: { post: DesignPost; index: number }) {
  const asset = post.assets[index];
  const contain = asset.fit === "contain";
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border-2 border-border",
        contain && post.paper ? "bg-neutral-100 dark:bg-neutral-200" : "bg-muted"
      )}
    >
      <div className="relative aspect-[4/3] w-full">
        <Image
          src={asset.src}
          alt={asset.alt}
          fill
          sizes="(max-width: 768px) 100vw, 672px"
          unoptimized={asset.unoptimized}
          // Assets sit as full art (contained) by default; `crop` cover-fills the
          // frame for full-bleed marks so no muted bars show beside them.
          className={cn(asset.crop ? "object-cover" : contain ? "object-contain p-6" : "object-contain")}
        />
      </div>
    </div>
  );
}

/** The opened post: title, date, summary, the assets (or qp dither hero), body. */
function DesignArticle({ post }: { post: DesignPost }) {
  const reduce = useReducedMotion();
  const RichBody = DESIGN_BODIES[post.slug];
  const hasQpHero = post.hero === "qp-dither";
  // The post opens on its FIRST asset, with the title directly below it — no
  // kicker/date on top. Any remaining assets follow the title.
  const rest = hasQpHero ? post.assets : post.assets.slice(1);
  const hasHero = hasQpHero || post.assets.length > 0;
  const assetIdx = (k: number) => (hasQpHero ? k : k + 1);
  const assetCard = (k: number) => (
    <div key={`a${k}`} className="mt-8">
      <AssetCard post={post} index={assetIdx(k)} />
    </div>
  );

  // Body flows as: content, asset, content, asset, … (the first asset + title sit
  // above). A monolithic rich body can't be split, so its remaining assets stack
  // after it; a paragraph body interleaves the assets between paragraph groups.
  const flow: ReactNode[] = [];
  if (RichBody) {
    // Rich body → array of prose chunks; interleave an asset after each chunk.
    const chunks = RichBody();
    chunks.forEach((chunk, ci) => {
      flow.push(<div key={`c${ci}`} className="prose-mad mt-8">{chunk}</div>);
      if (ci < rest.length) flow.push(assetCard(ci));
    });
    for (let k = chunks.length; k < rest.length; k++) flow.push(assetCard(k));
  } else {
    const paras = post.body;
    const groupCount = rest.length + 1;
    const per = Math.max(1, Math.ceil(paras.length / groupCount));
    for (let g = 0; g < groupCount; g++) {
      const grp = paras.slice(g * per, (g + 1) * per);
      if (grp.length) {
        flow.push(
          <div key={`g${g}`} className="prose-mad mt-8 flex flex-col gap-4 text-[15px] leading-relaxed text-muted-foreground">
            {grp.map((para, i) => <p key={i}>{para}</p>)}
          </div>
        );
      }
      if (g < rest.length) flow.push(assetCard(g));
    }
  }

  return (
    <div>
      {/* Open by zooming INTO the first asset… */}
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.68 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.82 }}
        transition={{ type: "spring", bounce: reduce ? 0 : 0.16, duration: reduce ? 0.2 : 0.55 }}
      >
        {hasQpHero ? (
          <div className="aspect-square w-full overflow-hidden rounded-xl border border-border bg-neutral-100 dark:bg-neutral-950">
            <QpDither />
          </div>
        ) : post.assets.length > 0 ? (
          <AssetCard post={post} index={0} />
        ) : null}
      </motion.div>

      {/* …then the title + rest of the content spawns in just after. */}
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
        transition={{ delay: reduce ? 0 : 0.24, type: "spring", bounce: 0, duration: 0.45 }}
      >
        <h1 className={cn("text-3xl font-semibold tracking-tight text-foreground", hasHero && "mt-6")}>
          {post.title}
        </h1>
        {flow}
      </motion.div>
    </div>
  );
}

export function DesignSection() {
  // The collapsed home feed shows the first three posts that aren't marked
  // hidden — a hidden post (a stub like Witgam Fox) lives only in the expanded
  // "More" view. No backfill, so hiding one leaves the featured row shorter
  // rather than pulling a later post up onto the home page.
  const featured = posts.slice(0, 3).filter((p) => !p.hidden);
  // The "More" row previews everything behind it (hidden posts + anything past
  // the featured three): its first three assets. Empty → a dashed frame.
  const behindMore = posts.filter((p) => !featured.includes(p));
  const moreAssets = behindMore.flatMap((p) => p.assets).slice(0, 3);
  const morePaper = behindMore.some((p) => p.paper);
  // Robust hover-focus: touch never latches the scrim, and it clears on
  // container-leave / scroll / blur. See useHoverFocus.
  const { focused, focus, clear } = useHoverFocus();
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const [openPost, setOpenPost] = useState<string | null>(null);
  const dim = focused !== null;

  // Escape closes whichever full-page view is on top.
  useEffect(() => {
    if (!expanded && !openPost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Escape moves no pointer, so a hovered row's focus would otherwise linger
      // and leave the site-wide scrim stuck once the overlay closes — clear it.
      clear();
      if (openPost) setOpenPost(null);
      else setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded, openPost]);

  // In-place overlays (no route change) — drive the tab title by hand.
  useEffect(() => {
    if (!expanded && !openPost) return;
    const prev = document.title;
    document.title = openPost
      ? posts.find((p) => p.slug === openPost)?.title ?? "Design"
      : "Design";
    return () => {
      document.title = prev;
    };
  }, [expanded, openPost]);

  // Mark <html> while the focus scrim is up so the site-wide cat (which sits above
  // the scrim) blurs in place with the rest of the page. Same condition as the scrim.
  useEffect(() => {
    const on = dim && !expanded && !openPost;
    const root = document.documentElement;
    root.classList.toggle("post-focus", on);
    return () => root.classList.remove("post-focus");
  }, [dim, expanded, openPost]);

  const postRow = (post: DesignPost, i: number) => {
    const soft = dim && focused !== post.slug;
    return (
      <Reveal key={post.slug} index={Math.min(i, 4)}>
        <button
          type="button"
          onClick={() => { clear(); setOpenPost(post.slug); }}
          onMouseEnter={() => focus(post.slug)}
          className={cn(
            "group/post group relative isolate flex w-full min-w-0 items-center justify-between gap-4 py-4 text-left transition-[filter,opacity,transform] duration-200 max-md:gap-2",
            soft && "opacity-40 blur-[1px]"
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <DesignAssets assets={post.assets} paper={post.paper} />
            <h3 className="mh-feed-title min-w-0 flex-1 text-[15px] font-medium text-foreground">
              {post.title}
            </h3>
          </div>
          <time
            dateTime={post.date}
            className="shrink-0 text-[13px] text-muted-foreground/70 transition-colors duration-200 group-hover:text-muted-foreground"
          >
            {formatDate(post.date)}
          </time>
        </button>
      </Reveal>
    );
  };

  const active = openPost ? posts.find((p) => p.slug === openPost) : null;

  // The visual work now lives in the project grid panels until new design posts are added.
  if (!posts.length) return null;

  return (
    <>
      {/* Site-wide focus scrim — blurs everything beneath while a post is hovered. */}
      <AnimatePresence>
        {dim && !expanded && !openPost && (
          <motion.div
            data-post-focus-scrim
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="pointer-events-none fixed inset-0 z-30 bg-background/28 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      <section id="design" className={cn("relative px-6 py-7", dim && "z-40")}>
        <div className="mx-auto max-w-2xl">
          <Reveal>
            <div
              className={cn(
                "flex items-center justify-between gap-3 transition-[filter,opacity] duration-200",
                dim && "opacity-45 blur-[1px]"
              )}
            >
              <h2>
                <DesignWordmark className="text-[19px] md:text-[21px]" />
              </h2>
            </div>
          </Reveal>

          <div className="mt-6 flex flex-col divide-y divide-border/60" onMouseLeave={clear}>
            {featured.map((post, i) => postRow(post, i))}

            {/* "More" lifts the whole section into a full-page view. */}
            <Reveal index={Math.min(featured.length, 4)}>
              <button
                type="button"
                onClick={() => { clear(); setExpanded(true); }}
                onMouseEnter={() => focus("more")}
                className={cn(
                  "group/post group relative isolate flex w-full items-center justify-between gap-4 border-b border-border/60 py-4 text-left transition-[filter,opacity,transform] duration-200",
                  dim && focused !== "more" && "opacity-40 blur-[1px]"
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <DesignAssets assets={moreAssets} paper={morePaper} />
                  <h3 className="mh-feed-title text-[15px] font-medium text-foreground">More</h3>
                </div>
                <CaretRight
                  size={14}
                  weight="bold"
                  className="shrink-0 text-muted-foreground/40 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:text-foreground"
                />
              </button>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Full-page view: the whole design feed. */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            // Open: backdrop fades the rest out, then the section slides up to the
            // top. Close mirrors it (content slides down, then backdrop fades away).
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: reduce ? 0 : 0.28, ease: EASE } }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.25, delay: reduce ? 0 : 0.2, ease: EASE } }}
            data-overlay="back"
            className="fixed inset-0 z-[120] overflow-y-auto bg-background"
          >
            <div className="flex min-h-full items-start px-6 pb-24 pt-4">
              <motion.div
                initial={{ opacity: 0, y: reduce ? 0 : 64 }}
                animate={{ opacity: 1, y: 0, transition: { delay: reduce ? 0 : 0.18, type: "spring", bounce: 0.12, duration: 0.5 } }}
                exit={{ opacity: 0, y: reduce ? 0 : 64, transition: { duration: reduce ? 0 : 0.25, ease: EASE } }}
                className="w-full"
              >
                <PostOverlayShell>
                  <h2 className={cn("transition-[filter,opacity] duration-200", dim && "opacity-45 blur-[1px]")}>
                    <DesignWordmark className="text-[19px] md:text-[21px]" />
                  </h2>
                  <div className="mt-6 flex flex-col divide-y divide-border/60" onMouseLeave={clear}>
                    {posts.map((post, i) => postRow(post, i))}
                  </div>
                </PostOverlayShell>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single-post view: the clicked design lifts into its own full-page overlay. */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            data-overlay="close"
            className="fixed inset-0 z-[130] overflow-y-auto bg-background"
          >
            <motion.article
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.18, ease: EASE }}
              className="px-6 pb-24 pt-4 max-md:pb-16"
            >
              <PostOverlayShell>
                <DesignArticle post={active} />
              </PostOverlayShell>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
