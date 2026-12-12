"use client";

import { CrisisGovernance } from "@/components/writing/crisis-governance";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CaretRight } from "@phosphor-icons/react";
import { Reveal } from "@/components/reveal";
import { WritingWordmark } from "@/components/brand/writing-wordmark";
import readingStyles from "@/components/writing/reading-surface.module.css";
import { PostAssets, POST_THUMBS } from "@/components/writing/post-assets";
import { ILoveMyCats } from "@/components/writing/i-love-my-cats";
import { HumanInTheLoop } from "@/components/writing/human-in-the-loop";
import { posts, formatDate } from "@/lib/writing";
import { useHoverFocus } from "@/hooks/useHoverFocus";
import { PostOverlayShell } from "@/components/post-overlay-shell";
import { cn } from "@/lib/utils";

const EASE = [0.23, 1, 0.32, 1] as const;

/** Rich post bodies, wired by slug, shown in the in-place overlay. */
const BODY: Record<string, React.ComponentType> = {
  "crisis-governance-necropolitics": CrisisGovernance,
  "chi-chi-woto": ILoveMyCats,
  "human-in-the-loop": HumanInTheLoop,
};

export function WritingSection() {
  const latest = posts.slice(0, 3);
  // The "More" row previews what's hidden behind it: the first three thumbnails
  // from the posts past the latest three. Empty → a dashed placeholder frame.
  const moreThumbs = posts
    .slice(3)
    .flatMap((p) => POST_THUMBS[p.slug] ?? [])
    .slice(0, 3);
  // Hovering a post focuses it: the rest of the site blurs behind an overlay and
  // every other element in this section softens, so attention lands on one row.
  // useHoverFocus keeps this from latching (touch never focuses; the scrim clears
  // on container-leave, scroll, or blur), so no blur can get stuck on screen.
  const { focused, focus, clear } = useHoverFocus();
  const reduce = useReducedMotion();
  // "More" lifts the whole feed into a full-page view; clicking a post lifts that
  // single post into a full-page view. Both are in place, no route change.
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

  // The full-page Writing views are in-place overlays (no route change), so the
  // tab title has to be driven by hand: "Writing" for the feed, the post's own
  // title for a single post. Restores the previous title when they close.
  useEffect(() => {
    if (!expanded && !openPost) return;
    const prev = document.title;
    document.title = openPost
      ? posts.find((p) => p.slug === openPost)?.title ?? "Writing"
      : "Writing";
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

  // One row of the feed. A plain click lifts the post into the overlay (no route
  // change); cmd/ctrl/middle click still opens the real /writing/<slug> page.
  const postRow = (post: (typeof posts)[number], i: number) => {
    const soft = dim && focused !== post.slug;
    return (
      <Reveal key={post.slug} index={Math.min(i, 4)}>
        <Link
          href={`/writing/${post.slug}`}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
            e.preventDefault();
            clear();
            setOpenPost(post.slug);
          }}
          onMouseEnter={() => focus(post.slug)}
          className={cn(
            "group/post group relative isolate flex min-w-0 items-center justify-between gap-4 py-4 transition-[filter,opacity,transform] duration-200 max-md:gap-2",
            soft && "opacity-40 blur-[1px]",
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <PostAssets slug={post.slug} />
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
        </Link>
      </Reveal>
    );
  };

  const active = openPost ? posts.find((p) => p.slug === openPost) : null;
  const ActiveBody = active ? BODY[active.slug] : null;
  // A post opens on its first asset (the same photo the feed row stacks), then the
  // title below it — no kicker/date on top.
  // The cat diary already renders its combined photo as the first full content
  // image. Do not also lift that same file into the overlay hero.
  const activeHero = active && !ActiveBody
    ? (POST_THUMBS[active.slug]?.[0] ?? active.cover)
    : undefined;
  const activeHeroSrc = activeHero
    ? activeHero.startsWith("http")
      ? `${activeHero}?auto=format&fit=crop&w=1200&q=72`
      : activeHero
    : undefined;

  return (
    <>
      {/* Site-wide focus scrim — blurs everything painted beneath the raised
          section while a post is hovered. */}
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

      <section id="writing" className={cn("relative px-6 py-7", dim && "z-40")}>
        <div className="mx-auto max-w-2xl">
          <Reveal>
            <div
              className={cn(
                "flex items-center justify-between gap-3 transition-[filter,opacity] duration-200",
                dim && "opacity-45 blur-[1px]",
              )}
            >
              <h2>
                <WritingWordmark className="text-[24px] md:text-[27px]" />
              </h2>
            </div>
          </Reveal>

          <div className="mt-6 flex flex-col divide-y divide-border/60" onMouseLeave={clear}>
            {latest.map((post, i) => postRow(post, i))}

            {/* "More" reads as its own writing, but instead of navigating it
                lifts the whole section into a full-page view. */}
            <Reveal index={Math.min(latest.length, 4)}>
              <button
                type="button"
                onClick={() => { clear(); setExpanded(true); }}
                onMouseEnter={() => focus("more")}
                className={cn(
                  "group/post group relative isolate flex w-full items-center justify-between gap-4 border-b border-border/60 py-4 text-left transition-[filter,opacity,transform] duration-200",
                  dim && focused !== "more" && "opacity-40 blur-[1px]",
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <PostAssets thumbs={moreThumbs} showEmpty />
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

      {/* Full-page view: the whole writing feed as the only thing on screen. */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            // Open: the backdrop fades the rest out first, THEN the section content
            // slides up to the top. Close mirrors it: content slides back down, then
            // the backdrop fades away (symmetric path — Apple spatial consistency).
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: reduce ? 0 : 0.28, ease: EASE } }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.25, delay: reduce ? 0 : 0.2, ease: EASE } }}
            data-overlay="back"
            className={cn("fixed inset-0 z-[120] overflow-y-auto", readingStyles.surface)}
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
                    <WritingWordmark className="text-[24px] md:text-[27px]" />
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

      {/* Single-post view: the clicked writing lifts into its own full-page
          overlay, content and all, without a route change. */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            data-overlay="close"
            className={cn("fixed inset-0 z-[130] overflow-y-auto", readingStyles.surface)}
          >
            <motion.article
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.18, ease: EASE }}
              className="px-6 pb-24 pt-4 max-md:pb-16"
            >
              <PostOverlayShell>
                {activeHeroSrc && (
                  // The post opens by zooming INTO its first asset, then the content
                  // below spawns in just after. eslint: remote Unsplash figure.
                  // eslint-disable-next-line @next/next/no-img-element
                  <motion.img
                    src={activeHeroSrc}
                    alt=""
                    loading="eager"
                    decoding="async"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.68 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.82 }}
                    transition={{ type: "spring", bounce: reduce ? 0 : 0.16, duration: reduce ? 0.2 : 0.55 }}
                    className={cn("aspect-[4/3] w-full rounded-xl border-2 border-border", active.slug === "chi-chi-woto" ? "object-contain" : "object-cover")}
                  />
                )}
                <motion.div
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
                  transition={{ delay: reduce ? 0 : 0.24, type: "spring", bounce: 0, duration: 0.45 }}
                >
                  {!ActiveBody && <>
                    <h1 className={cn("text-3xl font-semibold tracking-tight text-foreground", activeHeroSrc && "mt-6")}>
                      {active.title}
                    </h1>
                    <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted-foreground">{active.summary}</p>
                  </>}
                  {ActiveBody && (
                    <div className="prose-mad mt-8">
                      <ActiveBody />
                    </div>
                  )}
                </motion.div>
              </PostOverlayShell>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
