/**
 * Design — the visual work. A post is one entry in the `posts` array below,
 * mirroring lib/writing.ts: a title, a date, a short blurb, a small stack of
 * assets, and a lorem body (each post's copy is sprinkled with its own name).
 *
 * Assets render two ways: an overlapping thumbnail stack in the feed row, and a
 * larger vertical stack in the opened post. `fit` controls the crop — "cover"
 * for full-bleed art, "contain" for logos/marks that sit on the paper.
 *
 * To post: copy an entry, give it a unique `slug`, drop assets in
 * public/design/<slug>/, done. Feed order = array order (top is newest).
 */
export type DesignAsset = {
  src: string;
  alt: string;
  fit?: "cover" | "contain";
  /** Cover-crop to fill the opened-post frame (no letterbox) — for full-bleed
   *  art whose edges are safe to trim, e.g. a mark centred on a solid field. */
  crop?: boolean;
  /** Skip next/image's lossy re-encode — for crisp flat-color/text captures
   *  (e.g. a UI screenshot) that get visibly softened by the optimizer. */
  unoptimized?: boolean;
};

export type DesignPost = {
  slug: string;
  title: string;
  /** ISO date (yyyy-mm-dd). Optional — shown when present. */
  date?: string;
  /** Feed blurb. */
  summary: string;
  /** Image assets — the stacked thumbnails and the opened-post gallery. */
  assets: DesignAsset[];
  /** Neutral paper behind "contain" assets so transparent marks stay legible. */
  paper?: boolean;
  /** Renders the animated qp dither field as the hero of the opened post. */
  hero?: "qp-dither";
  /** Keep out of the collapsed home feed; still shown in the expanded "More" view. */
  hidden?: boolean;
  /** Lorem body paragraphs, each threaded with the post's own name. */
  body: string[];
};

export const posts: DesignPost[] = [];

export function getPost(slug: string): DesignPost | undefined {
  return posts.find((p) => p.slug === slug);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "2026-06-26" -> "Jun 26, 2026". Parsed by hand from the ISO parts so the day
 * never shifts with the server/build timezone (which `new Date(iso)` would do).
 */
export function formatDate(iso?: string): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
