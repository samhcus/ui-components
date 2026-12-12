"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Colored, Fancy, Tip } from "@/components/writing/prose-kit";
import { WebHapticsGrid, WebHapticsHoverNubs, WebHapticsPlayground } from "@/components/design/web-haptics-demo";
import { SamuelUIWordmark } from "@/components/brand/samuel-ui-wordmark";
import { LoaderDemo } from "@/components/writing/loader-demo";
import { DynamicToolbarDemo } from "@/components/design/dynamic-toolbar-demo";

/**
 * Rich design-post bodies, wired by slug. Same job as the writing BODY map: lets a
 * design write-up carry inline micro-typography (a tooltip on a jargon term, one
 * colored or hand-set word) that a plain `body: string[]` cannot. Restraint rules
 * from the personal-site-prose-styling skill: ~1 touch per paragraph, varied.
 * Text is otherwise verbatim from the post's original body.
 */

function Qp() {
  return [
    <p key="qp-1">
        Lorem ipsum dolor sit amet, qp consectetur adipiscing elit. The qp mark is a{" "}
        <Tip tip="A dense, angular gothic typeface, the style of old printed bibles.">blackletter</Tip>{" "}
        lockup pulled apart into a Bayer 4x4 dither, sed do eiusmod tempor. Every dot in the qp
        field carries its own phase and frequency, so the surface breathes instead of blinking in
        sync.
      </p>,
      <p key="qp-2">
        Ut enim ad minim veniam, the qp dots converge from a radial scatter, center outward, quis
        nostrud exercitation. Edge dots swing wide; interior dots barely stir. Duis aute irure qp
        dolor in reprehenderit, the cursor pushes a soft field through the grain and it eases back
        like it has <em>weight</em>.
      </p>,
      <p key="qp-3">
        Excepteur sint occaecat cupidatat non proident, qp sunt in culpa. The whole thing is one{" "}
        <Tip tip="Writes pixels straight into the canvas buffer in one shot, skipping per-shape draw calls.">
          putImageData
        </Tip>{" "}
        buffer per frame, no fillRect, no DOM churn, so the qp mark holds sixty frames per second
        while it assembles, breathes, and repels.
      </p>,
  ];
}

function MadHouse() {
  return [
    <p key="mad-house-1">
        Lorem ipsum dolor sit amet, Mad House consectetur adipiscing elit. The Mad House mark is a
        squared-off <Colored color="#E11D48">red house</Colored> with a scowl and a full set of
        gritted teeth, sed do eiusmod tempor. It reads the same at app-icon scale as it does
        pressed into enamel on a keychain.
      </p>,
      <p key="mad-house-2">
        Ut enim ad minim veniam, the Mad House palette is exactly{" "}
        <strong>two colors, a hot red and a hard black</strong>, quis nostrud exercitation. Duis
        aute irure Mad House dolor in reprehenderit, the thick black outline and the rounded bevels
        keep it angry without tipping into cute.
      </p>,
      <p key="mad-house-3">
        Excepteur sint occaecat cupidatat non proident, Mad House sunt in culpa. Whether it sits on
        black, on its own red field, or dangling off a ring, the Mad House glare holds, one furious
        little house that <em>means it</em>.
      </p>,
  ];
}

function WitgamFox() {
  return [
    <p key="witgam-fox-1">
        Lorem ipsum dolor sit amet, Witgam Fox consectetur adipiscing elit. The Witgam Fox is built
        as one rounded shape language, sed do eiusmod tempor: soft bevels, a warm{" "}
        <Colored color="#EA580C">orange</Colored> ramp, and a cream belly that carries the whole
        silhouette at any size.
      </p>,
      <p key="witgam-fox-2">
        Ut enim ad minim veniam, the Witgam Fox{" "}
        <strong>scales down by shedding parts rather than shrinking</strong>, quis nostrud
        exercitation ullamco. Duis aute irure Witgam Fox dolor in reprehenderit, the full sit-down
        pose becomes an app icon, then just a head beside the wordmark once the space runs out.
      </p>,
      <p key="witgam-fox-3">
        Excepteur sint occaecat cupidatat non proident, Witgam Fox sunt in culpa. The scenes put the
        same fox to work, at a desk and on a stack of books, and the rainbow lockup proves the mark
        holds its own next to <em>colour it does not control</em>.
      </p>,
  ];
}

function DynamicToolbar(): ReactNode[] {
  return [
    <>
      <p key="open">
        Every page on this site carries a small control bar pinned to the bottom of the screen, one
        rounded rectangle that never leaves. It&rsquo;s live down there right now, under this post.
        Here it is again, opened up and embedded so you can poke at every panel without losing your
        place.
      </p>
      <DynamicToolbarDemo key="demo" />
      <p key="why">
        Most sites do this job with a settings modal or a hamburger menu, something that covers the
        page or sends you off it. This one does neither.{" "}
        <strong>One container grows and shrinks in place</strong>; nothing underneath it ever moves
        or disappears.
      </p>
      <p key="idea">
        At rest it&rsquo;s a single rounded rectangle, not a pill and not a stack of floating
        popovers. Tap a tool and it springs open to show exactly one thing at a time: draw, colour,
        font, or effects. Tap another and the first closes on its way out. There&rsquo;s a dice in
        there too, that rolls a random font, colour, and effect all at once.
      </p>
    </>,
    <p key="font">
      The hardest part is the font switcher. It swaps the whole site between 14 typefaces, Inter
      plus 13 alternates, and it is not allowed to move a single line of text while it does. The
      site is authored around two fixed widths, 1152 pixels on desktop and 390 on mobile; medium
      windows keep the desktop composition while using the available width. Every face has
      different letter widths, so a plain swap would re-wrap paragraphs and shove every section
      below them down the page. The fix is a CSS setting called font-size-adjust, given a{" "}
      <Tip tip="Scales each font so its characters take the same horizontal space as Inter's, which holds every line break exactly in place.">ch-width</Tip>{" "}
      value measured by hand for every font until nothing on the page drifts. Most faces land near
      0.64. <Fancy font="serif">Instrument Serif</Fancy> runs narrow, so it needs 0.58. The three
      monospaced faces are the widest, so they get squeezed hardest at 0.48, which is why they read
      a touch smaller. That is the price of never moving the layout.
    </p>,
    <p key="color">
      The colour picker has to invent its own text colour. Drag the background to some saturated
      colour and a small routine steps the text from light to dark until the{" "}
      <Colored color="#0EA5E9">contrast</Colored> against that background clears 4.5 to 1, the point
      the WCAG accessibility rules call readable for body text. Flipping between light and dark mode
      replaces every colour on the page at once, which would normally wipe your custom colour, so
      the toolbar watches for that flip and re-paints your colour the instant it happens.
    </p>,
    <p key="ink">
      The pen has a similar problem. Draw a soft, half-see-through stroke straight onto a canvas and
      it turns dark everywhere it crosses itself, because each overlap stacks its{" "}
      <Tip tip="How transparent a colour is: 0 is invisible, 1 is solid.">transparency</Tip> onto
      the last into an ugly bead. So the pen keeps two hidden canvases: one holding every finished
      stroke, one for the stroke you are drawing right now at full strength. Only when you lift the
      pen does the new stroke blend onto the rest, once, at its real transparency. Cross your own
      line and it stays one smooth wash.
    </p>,
    <p key="dim">
      The bar even handles its own comings and goings in two steps. Leave a panel and it collapses
      first, then the whole bar fades back about a third of a second later, so nothing snaps shut in
      your face. Come back and the bar brightens as the panel slides out.
      Small sounds back all of it, a soft set of clicks and ticks built from scratch instead of
      audio files. They default to silent under reduced motion; the sound button lets you choose.
    </p>,
    <p key="close">
      All of it is running under this post right now, at the bottom of your screen. Don&rsquo;t take
      my word for it: reach down and open it.
    </p>,
  ];
}

function LoaderAnimation(): ReactNode[] {
  return [
    <div key="intro">
      <p className="mb-6">
        Every time you land on the home page, the site introduces itself in a short sequence: it
        greets you, says {'"my name is"'}, then the name itself flips through every typeface the
        site owns before it settles. It is not one animation, it is seven small decisions stacked
        in a row. Play the whole thing here, then read what each part is doing.
      </p>
      <LoaderDemo />
    </div>,
    <p key="lines">
      <strong>The two lines.</strong> First {'"Welcome to my website"'} rises a word at a time,
      each word on its own slightly uneven delay so it reads like a person set it, not a loop. Then{" "}
      {'"my name is"'} types itself out one character at a time with a blinking caret, the way you
      would say it aloud before the name arrives.
    </p>,
    <p key="stamp">
      <strong>The stamp.</strong> The name shows up in plain Inter and slams into place: it starts
      a little too big and slightly blurred, then snaps down to size with a small{" "}
      <Tip tip="The mark passes its final size by a hair and eases back, so it reads as landing rather than just stopping.">
        overshoot
      </Tip>{" "}
      and holds for a beat. You see the real, clean name first, before anything starts changing.
    </p>,
    <p key="glitch">
      <strong>The glitch.</strong> Now it flips through the site&rsquo;s other faces, each in one
      flat color picked for its character: the rounded one burnt orange, the moody serif grape, the
      technical one a flat <Colored color="#4263EB">indigo</Colored>. Color lives only on the
      wordmark, never on anything around it, so there is exactly one thing to watch.
    </p>,
    <p key="brake">
      <strong>The brake.</strong> The swaps do not run at a steady speed, they slow down. The gap
      between them grows from 12 milliseconds to 320, so it opens as a near-unreadable smear and
      brakes hard into the last one. That is what makes it feel <Fancy font="serif">expensive</Fancy>:
      it has to arrive, not just stop.
    </p>,
    <p key="bar">
      <strong>The bar.</strong> A thin monochrome line under the name fills the entire time, on its
      own even clock, not tied to the glitch&rsquo;s speed. It is timed so it reaches full at the
      exact moment the name settles to black and white, so the two land together.
    </p>,
    <div key="wipe">
      <p className="mb-6">
        <strong>The wipe.</strong> Then the whole panel slides up and off like a sheet being
        lifted, revealing the site underneath, rather than cutting or fading out. A soft shadow on
        its leading edge sells the depth. Replay it now that you know what each beat is doing.
      </p>
      <LoaderDemo />
    </div>,
  ];
}

function WebHaptics(): ReactNode[] {
  return [
    <p key="0">
      Every control here can make a small sound. Not a beep, a{" "}
      <Tip tip="Touch feedback. A sound standing in for the little buzz a phone gives a finger.">haptic</Tip>,
      sized to what it does: a hover barely <Fancy font="hand">nudges</Fancy>, a slider hums as it
      slides, a notification rings a soft bell. Tap any cue below to <em>feel</em> one.
    </p>,
    <WebHapticsGrid key="grid" />,
    <p key="1">
      <strong>Feather to firm</strong>, the whole pack is one weight ladder. Every cue is a single
      oscillator bent through a{" "}
      <Tip tip="Shaves the harsh top off the tone so it reads warm and round, not a thin digital beep.">lowpass</Tip>{" "}
      filter, so it stays warm rather than thin, and it tops out on a bright{" "}
      <Colored color="#16A34A">success</Colored>.
    </p>,
    <p key="hoverintro">
      The lightest one is the <Fancy font="hand">hover</Fancy>. Sweep across the nubs and each answers
      with it: a throttle turns a fast pass into a soft <em>patter</em> instead of a stacked drone.
    </p>,
    <WebHapticsHoverNubs key="hover" />,
    <WebHapticsPlayground key="play" />,
    <p key="2">
      These same cues run the{" "}
      <Tip tip="The floating cluster of controls pinned to the bottom of every page.">dynamic toolbar</Tip>:
      opening panels, flipping the theme, switching effects. They fall <u>silent</u> under reduced
      motion, and they <strong>never</strong> replace what you can already see.
    </p>,
    <Link
      key="lib"
      href="https://ui.samhc.us"
      aria-label="Open Samuel's UI Components library"
      className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 no-underline outline-none transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.99] [@media(hover:hover)]:hover:border-foreground/25 [@media(hover:hover)]:hover:bg-muted/50"
    >
      <SamuelUIWordmark className="text-[19px]" />
      <span className="shrink-0 text-[13px] font-medium text-muted-foreground transition-colors group-hover:text-foreground">
        Open the library
      </span>
    </Link>,
  ];
}

/** Slug -> rich body, returned as an ARRAY of content chunks so the opened post
 *  can interleave the post's assets between them (asset, content, asset, content).
 *  A design post with an entry here renders it instead of the plain `body: string[]`. */
export const DESIGN_BODIES: Record<string, () => ReactNode[]> = {
  qp: Qp,
  "mad-house": MadHouse,
  "witgam-fox": WitgamFox,
  "web-haptics": WebHaptics,
  "loader-animation": LoaderAnimation,
  "dynamic-toolbar": DynamicToolbar,
};
