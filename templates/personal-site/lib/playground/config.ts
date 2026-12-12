import { encode } from "qss";

/** Fill treatment applied to the band (lanyard) or foil edge (ticket). */
export type BadgePattern = "solid" | "stripes" | "dots" | "chevron";
export type PlaygroundKind = "lanyard" | "ticket";

export type BadgeConfig = {
  /** Big line on the badge/ticket. */
  name: string;
  /** Small line under the name. */
  role: string;
  /** Hex accent — drives band color, foil tint, focus. */
  accent: string;
  pattern: BadgePattern;
  /**
   * Data URL of an uploaded image. Stays in the browser — never serialized to
   * the share URL or sent anywhere.
   */
  photo: string | null;
};

export const DEFAULT_CONFIG: Record<PlaygroundKind, BadgeConfig> = {
  lanyard: {
    name: "Samuel",
    role: "builds in the open",
    accent: "#111111",
    pattern: "stripes",
    photo: null,
  },
  ticket: {
    name: "Admit One",
    role: "samhc.us · front row",
    accent: "#E5E7EB",
    pattern: "chevron",
    photo: null,
  },
};

/** Curated swatches — a monochrome core plus warm accents. No site-brand blue. */
export const ACCENTS = [
  "#111111",
  "#6B7280",
  "#E5E7EB",
  "#F03728",
  "#F97316",
  "#F5B301",
  "#10B981",
  "#EC4899",
];

export const PATTERNS: { value: BadgePattern; label: string }[] = [
  { value: "solid", label: "Solid" },
  { value: "stripes", label: "Stripes" },
  { value: "dots", label: "Dots" },
  { value: "chevron", label: "Chevron" },
];

const MAX_LEN = 40;
const clamp = (s: string, n = MAX_LEN) => s.slice(0, n);

function isPattern(v: string): v is BadgePattern {
  return PATTERNS.some((p) => p.value === v);
}

/** Serialize the sharable part of a config to a query string (photo excluded). */
export function encodeConfig(config: BadgeConfig): string {
  return encode({
    name: config.name,
    role: config.role,
    accent: config.accent,
    pattern: config.pattern,
  });
}

/**
 * Rebuild a config from a URL search string, falling back to the kind's
 * defaults for anything missing or malformed. Never throws.
 */
export function decodeConfig(
  kind: PlaygroundKind,
  search: string
): BadgeConfig {
  const base = DEFAULT_CONFIG[kind];
  if (!search) return { ...base };

  // URLSearchParams preserves text such as "123" and "true", decodes + as a
  // space, and tolerates malformed escapes in links pasted from elsewhere.
  const params = new URLSearchParams(search);
  const raw = Object.fromEntries(
    ["name", "role", "accent", "pattern"].map((key) => [key, params.get(key)])
  );
  const accent =
    typeof raw.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.accent)
      ? raw.accent
      : base.accent;

  return {
    name: typeof raw.name === "string" && raw.name ? clamp(raw.name) : base.name,
    role: typeof raw.role === "string" ? clamp(raw.role) : base.role,
    accent,
    pattern: typeof raw.pattern === "string" && isPattern(raw.pattern) ? raw.pattern : base.pattern,
    photo: null,
  };
}
