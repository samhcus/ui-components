"use client";

import { useEffect, useId, useRef, type RefObject } from "react";
import styles from "./human-in-the-loop.module.css";

type Box = { x: number; y: number; width: number; height: number; bottom: number; right: number };
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** A continuous thread with passage-led reveals. No idle animation or scroll interception. */
export function HumanInk({ article }: { article: RefObject<HTMLDivElement | null> }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const root = article.current;
    const svg = svgRef.current;
    if (!root || !svg) return;
    const paths = [...svg.querySelectorAll<SVGPathElement>("[data-ink-segment]")];
    const shields = svg.querySelector<SVGGElement>("[data-ink-shields]")!;
    const host = root.closest<HTMLElement>('[data-overlay="close"]');
    const scrollHost = host ?? window;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let alive = true;
    let scale = 1;
    let segments: { start: number; end: number; length: number }[] = [];

    const paint = () => {
      frame = 0;
      if (!alive) return;
      const bounds = root.getBoundingClientRect();
      const viewport = host?.getBoundingClientRect();
      const readingY = ((viewport?.top ?? 0) + (viewport?.height ?? innerHeight) * 0.78 - bounds.top) / scale;
      const bottom = host ? host.scrollHeight - host.scrollTop - host.clientHeight < 3 : document.documentElement.scrollHeight - scrollY - innerHeight < 3;
      segments.forEach(({ start, end, length }, index) => {
        const progress = reduced.matches || bottom ? 1 : clamp((readingY - start) / (end - start));
        paths[index].style.strokeDashoffset = String(length * (1 - progress));
        paths[index].dataset.progress = progress.toFixed(4);
      });
      svg.dataset.motion = reduced.matches ? "static" : "scroll";
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const measure = () => {
      if (!alive || !root.offsetWidth) return;
      const bounds = root.getBoundingClientRect();
      const width = root.offsetWidth;
      const height = root.offsetHeight;
      scale = bounds.width / width;
      const mobile = width < 600;
      const gutter = mobile ? 18 : 54;
      const left = gutter - (mobile ? 10 : 30);
      const right = gutter + width + (mobile ? 9 : 28);
      const box = (rect: DOMRect): Box => {
        const x = (rect.left - bounds.left) / scale + gutter;
        const y = (rect.top - bounds.top) / scale;
        const w = rect.width / scale;
        const h = rect.height / scale;
        return { x, y, width: w, height: h, bottom: y + h, right: x + w };
      };
      const rect = (selector: string) => box(root.querySelector(selector)!.getBoundingClientRect());
      const lastLine = (selector: string) => {
        const range = document.createRange();
        range.selectNodeContents(root.querySelector(selector)!);
        const lines = [...range.getClientRects()].filter(r => r.width > 1);
        return box(lines[lines.length - 1]);
      };
      const loop = rect('[data-ink-anchor="loop"]');
      const header = rect("header");
      const choice = rect('[data-ink-anchor="choice"]');
      const choiceLine = lastLine('[data-ink-anchor="choice"] > strong');
      const question = rect("blockquote");
      const answer = rect('[data-ink-anchor="answer"]');
      const scratch = lastLine('[data-ink-anchor="scratch"]');
      const ending = rect('[data-ink-anchor="ending"]');
      const h = loop.height;
      const endY = ending.bottom + 54;
      const loopRight = Math.min(right - 2, loop.right + (mobile ? 12 : 28));
      const titleEnd = { x: loopRight + (mobile ? 14 : 40), y: loop.bottom + 40 };
      const choiceEnd = { x: choiceLine.right + 6, y: choiceLine.bottom + 5 };
      const questionEnd = { x: (mobile ? 8 : question.x - 24) + 15, y: question.bottom + 13 };
      const scratchEnd = { x: scratch.right + 5, y: scratch.bottom + 5 };
      const bodyMid = (titleEnd.y + choice.y) / 2;
      const voiceMid = (choiceEnd.y + question.y) / 2;
      const bracketX = mobile ? 8 : question.x - 24;
      const d = [
        [
          `M ${loop.x - 13} ${loop.y + h * .76}`,
          `C ${loop.x - 30} ${loop.y - 10}, ${loopRight - 12} ${loop.y - 21}, ${loopRight} ${loop.y + h * .37}`,
          `C ${loopRight + 14} ${loop.bottom + 12}, ${loop.x - 12} ${loop.bottom + 18}, ${loop.x - 16} ${loop.y + h * .66}`,
          `C ${loop.x - 20} ${loop.y + h * .15}, ${loop.x + loop.width * .55} ${loop.y - 14}, ${loop.x + loop.width * .78} ${loop.y - 4}`,
          `C ${loopRight + 30} ${loop.bottom + 5}, ${titleEnd.x - 5} ${titleEnd.y - 15}, ${titleEnd.x} ${titleEnd.y}`,
        ].join(" "),
        `M ${titleEnd.x} ${titleEnd.y} C ${titleEnd.x + 30} ${titleEnd.y + 90}, ${right - 6} ${bodyMid - 80}, ${gutter + width * .58} ${bodyMid} S ${left - 4} ${choice.y - 130}, ${left + 5} ${choice.y - 18} C ${left - 12} ${choiceLine.bottom + 30}, ${choiceLine.x + 2} ${choiceLine.bottom + 4}, ${choiceLine.x + 28} ${choiceLine.bottom + 7} S ${choiceLine.right - 46} ${choiceLine.bottom + 13}, ${choiceLine.right + 6} ${choiceLine.bottom + 5}`,
        `M ${choiceEnd.x} ${choiceEnd.y} C ${right - 2} ${choiceEnd.y - 10}, ${right + 8} ${voiceMid - 60}, ${gutter + width * .55} ${voiceMid} S ${bracketX + 32} ${question.y - 90}, ${bracketX + 12} ${question.y - 10} C ${bracketX - 10} ${question.y - 21}, ${bracketX - 9} ${question.y + 32}, ${bracketX - 6} ${question.y + question.height * .5} S ${bracketX - 9} ${question.bottom + 24}, ${bracketX + 15} ${question.bottom + 13}`,
        `M ${questionEnd.x} ${questionEnd.y} C ${questionEnd.x + 50} ${questionEnd.y - 20}, ${right + 18} ${answer.y + answer.height * .45}, ${right - 2} ${answer.y + answer.height * .6} S ${scratch.x - 28} ${scratch.bottom + 11}, ${scratch.x - 4} ${scratch.bottom + 7} C ${scratch.x + scratch.width * .25} ${scratch.bottom + 1}, ${scratch.x + scratch.width * .7} ${scratch.bottom + 14}, ${scratch.right + 5} ${scratch.bottom + 5}`,
        `M ${scratchEnd.x} ${scratchEnd.y} C ${right + 18} ${scratchEnd.y - 3}, ${right - 4} ${ending.y + ending.height * .2}, ${gutter + width * .6} ${ending.y + ending.height * .55} S ${gutter + 10} ${ending.bottom - 15}, ${gutter + 28} ${ending.bottom + 19} C ${gutter + 3} ${endY + 3}, ${gutter + 96} ${endY + 7}, ${gutter + (mobile ? 138 : 180)} ${endY - 7}`,
      ];
      svg.setAttribute("viewBox", `0 0 ${width + gutter * 2} ${height}`);
      paths.forEach((path, index) => path.setAttribute("d", d[index]));
      const ranges = [
        [loop.y - 70, header.y + header.height * .62],
        [titleEnd.y, choiceLine.bottom + 15],
        [choiceEnd.y, question.bottom + 20],
        [questionEnd.y, scratch.bottom + 15],
        [scratchEnd.y, endY],
      ];
      segments = paths.map((path, index) => {
        const length = path.getTotalLength();
        path.style.strokeDasharray = String(length);
        return { start: ranges[index][0], end: ranges[index][1], length };
      });
      // Shield actual text lines, not entire article rectangles: ink can occupy the gaps.
      shields.replaceChildren();
      const seen = new Set<string>();
      root.querySelectorAll("h1, ." + styles.byline + ", p, blockquote").forEach(element => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let text = walker.nextNode(); text; text = walker.nextNode()) {
          if (!text.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(text);
          for (const line of range.getClientRects()) {
            if (line.width < 1 || line.height < 1) continue;
            const r = box(line);
            const key = [r.x, r.y, r.width, r.height].map(v => Math.round(v)).join(",");
            if (seen.has(key)) continue;
            seen.add(key);
            const shield = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            for (const [key, value] of Object.entries({ x: r.x - 2, y: r.y - 1, width: r.width + 4, height: r.height + 2 })) shield.setAttribute(key, String(value));
            shield.setAttribute("fill", "black");
            shield.setAttribute("opacity", ".92");
            shields.append(shield);
          }
        }
      });
      cancelAnimationFrame(frame);
      frame = 0;
      paint();
      svg.dataset.ready = "true";
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    scrollHost.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    reduced.addEventListener("change", schedule);
    document.fonts.ready.then(() => { if (alive) measure(); });
    measure();
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scrollHost.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      reduced.removeEventListener("change", schedule);
    };
  }, [article]);

  return <svg ref={svgRef} className={styles.inkCanvas} aria-hidden="true" focusable="false" data-human-ink>
    <defs><mask id={id} maskUnits="userSpaceOnUse" x="-200" y="-200" width="2000" height="24000">
      <rect x="-200" y="-200" width="2000" height="24000" fill="white" />
      <g data-ink-shields />
    </mask></defs>
    <g mask={`url(#${id})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {[0, 1, 2, 3, 4].map(index => <path key={index} data-ink-segment={index} vectorEffect="non-scaling-stroke" />)}
    </g>
  </svg>;
}
