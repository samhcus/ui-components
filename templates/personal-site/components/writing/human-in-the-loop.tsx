"use client";

import { useRef } from "react";
import { HumanInk } from "./human-ink";
import content from "@/lib/writing/human-in-the-loop.json";
import styles from "./human-in-the-loop.module.css";

const readingMinutes = Math.ceil(content.map(block => block.text).join(" ").split(/\s+/).length / 230);
const choice = "So I made a choice to try and stay grounded.";
const conviction = "I prefer to write everything from scratch.";

function Paragraph({ index }: { index: number }) {
  const text = content[index].text;
  if (index === 7) return <p className={styles.choice} data-ink-anchor="choice"><strong>{choice}</strong>{" "}{text.slice(choice.length).trimStart()}</p>;
  if (index === 11) return <p>{text.slice(0, -conviction.length)}<strong className={styles.conviction}>{conviction.slice(0, -13)}<span data-ink-anchor="scratch">from scratch.</span></strong></p>;
  return <p>{text}</p>;
}

/** The argument sets the rhythm; the original words remain in source order. */
export function HumanInTheLoop() {
  const article = useRef<HTMLDivElement>(null);
  return (
    <div ref={article} className={styles.post} data-human-post>
      <HumanInk article={article} />
      <header className={styles.header}>
        <div className={styles.introduction}>
          <h1>Human{" "}<br />in the <span data-ink-anchor="loop">loop</span></h1>
          <div className={styles.byline}>
            <span>Samuel Charles</span>
            <span><time dateTime="2026-07-16">July 16, 2026</time>{" · "}{readingMinutes} min read</span>
          </div>
          <div className={styles.lede} data-human-prose><Paragraph index={0} /><Paragraph index={1} /></div>
        </div>
      </header>
      <div className={styles.body} data-human-prose>
        {[2, 3, 4, 5, 6, 7, 8, 9].map(index => <Paragraph key={index} index={index} />)}
        <div className={styles.exchange} data-ink-anchor="exchange">
          <blockquote>{content[10].text}</blockquote>
          <div data-ink-anchor="answer"><Paragraph index={11} /></div>
        </div>
        <Paragraph index={12} />
        <div className={styles.ending} data-ink-anchor="ending"><Paragraph index={13} /></div>
      </div>
    </div>
  );
}
