"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import styles from "./cat-journal.module.css";

const MEDIA = "/writing/chi-chi";
// Width and height reflect how the original files display after EXIF orientation.
const photos = [
  { file: "woto-woto-window.jpg", alt: "Woto-woto resting in front of the window while Chi-chi sits on the windowsill behind her", width: 3464, height: 4618 },
  { file: "woto-woto-face.jpg", alt: "Woto-woto looking directly at the camera", width: 3024, height: 4032 },
  { file: "chi-chi-sunbeam.jpg", alt: "Chi-chi stretched out in a patch of sunlight", width: 2520, height: 2828 },
  { file: "chi-chi-bed.jpg", alt: "Chi-chi resting on a bed", width: 4032, height: 3024 },
  { file: "chi-chi-rooftop.jpg", alt: "Chi-chi silhouetted against the evening rooftops", width: 3024, height: 4032 },
  { file: "chi-chi-window.jpg", alt: "Chi-chi sitting by a window at sunset", width: 3024, height: 4032 },
  { file: "chi-chi-cat-tree.jpg", alt: "Chi-chi peeking from a cat tree", width: 4032, height: 3024 },
  { file: "woto-woto-bed.jpg", alt: "Woto-woto sitting on a bed", width: 3024, height: 4032 },
  { file: "woto-woto-lap.jpg", alt: "Woto-woto resting on a lap", width: 2315, height: 2315 },
];
const readingOrder = [0, 1, 3, 6, 4, 5, 2, 7, 8];

function Clip({ name, alt, caption, video = false }: { name: string; alt: string; caption?: string; video?: boolean }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className={styles.clip}>
      {video ? (
        <video controls playsInline preload="none" poster={`${MEDIA}/${name}-poster.jpg`} width={320} height={569} aria-label={alt}>
          <source src={`${MEDIA}/${name}.mp4`} type="video/mp4" />
          <a href={`${MEDIA}/${name}.mp4`}>Watch the clip</a>
        </video>
      ) : (
        <div className={styles.clipFrame}>
          {/* Source-derived stills keep motion an explicit reader choice. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${MEDIA}/${name}${playing ? ".gif" : "-poster.jpg"}`} alt={alt} width={480} height={270} loading="lazy" decoding="async" />
          <button type="button" className={styles.clipControl} onClick={() => setPlaying(!playing)} aria-pressed={playing} aria-label={`${playing ? "Stop" : "Play"} ${alt.toLowerCase()}`}>
            <span aria-hidden="true">{playing ? "■" : "▶"}</span> {playing ? "Stop" : "Play"}
          </button>
        </div>
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function ILoveMyCats() {
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const isOpen = selected !== null;

  useEffect(() => {
    if (!isOpen) return;
    const scroller = root.current?.closest<HTMLElement>('[data-overlay="close"]') ?? document.documentElement;
    const overflow = scroller.style.overflow;
    scroller.style.overflow = "hidden";
    return () => { scroller.style.overflow = overflow; };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && portalHost && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [isOpen, portalHost]);

  useEffect(() => () => { portalHost?.remove(); }, [portalHost]);

  const openPhoto = (index: number, event: MouseEvent<HTMLButtonElement>) => {
    opener.current = event.currentTarget;
    if (!portalHost) {
      const host = document.createElement("div");
      host.dataset.catPhotoPortal = "";
      document.documentElement.appendChild(host);
      setPortalHost(host);
    }
    setSelected(index);
  };
  const closePhoto = () => dialog.current?.close();
  const changePhoto = (direction: number) => setSelected((current) => current === null ? null : readingOrder[(readingOrder.indexOf(current) + direction + readingOrder.length) % readingOrder.length]);
  const photo = (index: number, priority = false) => {
    const image = photos[index];
    return (
      <figure className={styles.photo}>
        <button type="button" onClick={(event) => openPhoto(index, event)} aria-label={`View photo: ${image.alt}`}>
          <Image src={`${MEDIA}/${image.file}`} alt={image.alt} width={image.width} height={image.height} sizes="(max-width: 600px) 90vw, (max-width: 900px) 50vw, 420px" priority={priority} />
          <span className={styles.expand} aria-hidden="true">↗</span>
        </button>
      </figure>
    );
  };

  return (
    <div ref={root} className={styles.journal} data-cat-journal>
      <header className={styles.header}>
        <h1>Chi-chi &amp; Woto</h1>
        <div className={styles.byline}><span>Samuel Charles</span><span aria-hidden="true">·</span><time dateTime="2026-07-12">July 12, 2026</time></div>
      </header>

      <div className={styles.opening}>
        <p>I got chichi three years ago and Woto-woto two years ago. They are very different cats, and this is them.</p>
        {photo(0, true)}
      </div>

      <p className={styles.prose}>this photo is from when chichi moved in with me to my first apartment outside of the school dorms... surreal moment in life. the other photo of woto looking out the window is when i moved into transitional housing after losing that apartment i moved into with chichi.</p>

      <div className={styles.portraits}>
        {photo(1)}
        {photo(3)}
      </div>
      <div className={styles.quietMoment}>
        {photo(6)}
        <Clip name="chi-chi-video" alt="Chi-chi looking toward the camera" video />
      </div>
      <div className={styles.windows}>
        {photo(4)}
        {photo(5)}
      </div>

      <div className={styles.smallMoment}>
        <Clip name="chi-chi-video-2" alt="Chi-chi asking for more food" caption="this is a video of chichi politely asking for seconds. i sadly had to reject, as shes getting a bit chonky lol." />
      </div>

      <p className={styles.prose}>the picture of chichi in the sunbeam is chichi as a kitten, when she used to be owned by my friend, Paige before I won custody haha.</p>
      <div className={styles.kittenMoment}>{photo(2)}</div>

      <div className={styles.home}>
        <Clip name="woto-woto-video" alt="Woto-woto making an entrance" />
        {photo(7)}
      </div>
      <div className={styles.lastPhoto}>{photo(8)}</div>
      <p className={`${styles.prose} ${styles.ending}`}>this is woto woto in my temporary room i rented in between battling homelessness. these cats have been with me through thick and thin</p>

      {portalHost && createPortal(<dialog ref={dialog} className={styles.viewer} aria-label="Photo viewer" onCancel={(event) => { event.preventDefault(); closePhoto(); }} onClose={() => { setSelected(null); opener.current?.focus({ preventScroll: true }); }} onClick={(event) => { if (event.target === event.currentTarget) closePhoto(); }} onKeyDownCapture={(event) => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closePhoto(); }
        if (event.key === "ArrowLeft") { event.preventDefault(); event.stopPropagation(); changePhoto(-1); }
        if (event.key === "ArrowRight") { event.preventDefault(); event.stopPropagation(); changePhoto(1); }
      }}>
        <div className={styles.viewerBar}>
          <span role="status" aria-live="polite">{selected === null ? "" : `${readingOrder.indexOf(selected) + 1} / ${photos.length}`}</span>
          <button type="button" onClick={closePhoto} aria-label="Close photo viewer">Close <span aria-hidden="true">×</span></button>
        </div>
        {selected !== null && (
          <div className={styles.viewerImage}>
            {/* The original uncropped photograph is loaded on demand. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${MEDIA}/${photos[selected].file}`} alt={photos[selected].alt} />
          </div>
        )}
        <div className={styles.viewerNavigation}>
          <button type="button" onClick={() => changePhoto(-1)} aria-label="Previous photograph"><span aria-hidden="true">←</span> Previous</button>
          <button type="button" onClick={() => changePhoto(1)} aria-label="Next photograph">Next <span aria-hidden="true">→</span></button>
        </div>
      </dialog>, portalHost)}
    </div>
  );
}
