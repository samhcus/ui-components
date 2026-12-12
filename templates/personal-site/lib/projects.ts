export type Project = {
  slug: string;
  name: string;
  oneLiner: string;
  /** Short label shown in the meta row: studio, open source, startup… */
  type: string;
  status: "live" | "building";
  /** Where the whole panel links; null = the panel itself is the interaction. */
  href: string | null;
  external: boolean;
  /** Project accent for spotlight dots, list pills, focus rings. */
  accent: string;
  /** Soft tint of the accent for hover washes and pill backgrounds. */
  soft: string;
};

/**
 * The list, in order. Every project keeps its own brand color —
 * the site indigo never bleeds into them.
 */
export const projects: Project[] = [
  {
    slug: "orinadus",
    name: "Orinadus",
    oneLiner: "Research Project",
    type: "research",
    status: "live",
    href: "https://orinadus.com",
    external: true,
    accent: "#10B981",
    soft: "rgba(16, 185, 129, 0.08)",
  },
  {
    slug: "clain",
    name: "Clain",
    oneLiner: "Understand your software estate.",
    type: "",
    status: "building",
    href: "https://github.com/samhcus/clain",
    external: true,
    accent: "#5EEA89",
    soft: "rgba(94, 234, 137, 0.08)",
  },
  {
    slug: "pixelpaper",
    name: "PixelPaper",
    oneLiner: "An open-source pixel art studio for sprites, scenes, and tiny worlds.",
    type: "open-source pixel art studio",
    status: "live",
    href: "https://pixelpaper.samhc.us",
    external: true,
    accent: "#E05A3F",
    soft: "rgba(224, 90, 63, 0.08)",
  },
  {
    slug: "components",
    name: "Samuel's UI Components",
    oneLiner:
      "An open registry of the components I build: copy-paste or self-host, all yours. Home to Liquid UI and more.",
    type: "",
    status: "live",
    href: "https://ui.samhc.us",
    external: false,
    accent: "#8B5CF6",
    soft: "rgba(139, 92, 246, 0.08)",
  },
  {
    slug: "chopsticks",
    name: "Chopsticks Bot",
    oneLiner: "Open Source Discord Bot",
    type: "",
    status: "live",
    href: "https://chopsticks.wokspec.org",
    external: true,
    accent: "#2B8FD6",
    soft: "rgba(43, 143, 214, 0.08)",
  },
  {
    slug: "wok-specialists",
    name: "Wok Specialists",
    oneLiner: "Link-in-bio meets affiliates meets storefront, for food creators.",
    type: "startup",
    status: "building",
    href: "https://wokspec.org",
    external: true,
    accent: "#F97316",
    soft: "rgba(249, 115, 22, 0.08)",
  },
  {
    slug: "liquid-ui",
    name: "Liquid UI",
    oneLiner: "Dock runtime toolkit with a liquid glass theme.",
    type: "lives in my component library",
    status: "building",
    href: "https://github.com/madebymadhouse/liquibar",
    external: true,
    accent: "#0891B2",
    soft: "rgba(8, 145, 178, 0.07)",
  },
  {
    slug: "urchin",
    name: "Urchin",
    oneLiner: "Local data ingestion layer.",
    type: "tool",
    status: "building",
    href: "https://github.com/samhcus/urchin",
    external: true,
    accent: "#7C3AED",
    soft: "rgba(124, 58, 237, 0.07)",
  },
  {
    slug: "agent-roster",
    name: "Pixel Pals",
    oneLiner: "The pixel crew that ships alongside me. Hover one to meet them.",
    type: "",
    status: "live",
    href: null,
    external: false,
    accent: "#FFD700",
    soft: "rgba(255, 215, 0, 0.06)",
  },
  {
    slug: "sandbox",
    name: "Samdbox",
    oneLiner: "A little arcade of 3D toys: a physics lanyard, a holographic ticket, more coming. Make one yours with your name, photo and colors, then export it as an image, a 3D model, embed code, or a shareable link.",
    type: "",
    status: "live",
    href: "/sandbox",
    external: false,
    accent: "#4655D6",
    soft: "rgba(70, 85, 214, 0.06)",
  },
];
