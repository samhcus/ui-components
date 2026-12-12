/** Must remain a DIFFERENT origin from the library. The full site needs its own
 * storage/canvas/RSC context; browser same-origin policy isolates its parent.
 * The original in-library toolbar example retains its opaque sandbox. */
export const SITE_PREVIEW_ORIGIN = process.env.NEXT_PUBLIC_SITE_PREVIEW_URL ?? "https://gwnh8q3mtdvwt32qdi355nev.2.24.29.238.sslip.io";
