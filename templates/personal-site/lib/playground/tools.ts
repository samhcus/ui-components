import { DEFAULT_CONFIG, type BadgeConfig, type PlaygroundKind } from "./config";

/**
 * The sandbox registry — the single source of truth for every toy.
 *
 * To add a new toy:
 *   1. add its id to `ToolId` (and, for a 3D toy, `PlaygroundKind` in config.ts)
 *   2. build its experience:
 *        - 3D toy → a scene in components/playground/scenes.ts (drives <Playground>)
 *        - 2D toy → its own experience component, dispatched in the [tool] route
 *   3. add one entry here
 * It then shows up on /sandbox, gets a page at /sandbox/<id>, and drives the picker.
 *
 * Metadata ONLY (no three.js imports) so the landing page, projects grid, and
 * route metadata can read it without pulling the 3D bundle.
 */
export type ToolId = PlaygroundKind | "gradient";

export type SandboxTool = {
  id: ToolId;
  /** Display name, e.g. "3D Lanyard". */
  name: string;
  /** One line for the entry card. */
  tagline: string;
  /** Hint shown over the live stage. */
  hint: string;
  /** Which rendering surface the toy uses — drives what the route renders. */
  surface: "3d" | "2d";
  /** 3D toys only: the camera the stage opens with. */
  camera?: { position: [number, number, number]; fov: number };
  /** 3D toys only: the starting configuration. */
  defaultConfig?: BadgeConfig;
};

export const SANDBOX_TOOLS: SandboxTool[] = [
  {
    id: "lanyard",
    name: "3D Lanyard",
    tagline: "A real physics badge you can grab and swing.",
    hint: "Grab the badge and let it swing.",
    surface: "3d",
    camera: { position: [0, 0, 18], fov: 20 },
    defaultConfig: DEFAULT_CONFIG.lanyard,
  },
  {
    id: "ticket",
    name: "Holographic Ticket",
    tagline: "A 3D ticket with iridescent foil that shifts as you move.",
    hint: "Move your cursor to catch the foil.",
    surface: "3d",
    camera: { position: [0, 0, 7.5], fov: 28 },
    defaultConfig: DEFAULT_CONFIG.ticket,
  },
  {
    id: "gradient",
    name: "Gradient Studio",
    tagline: "Design a gradient, then take the CSS, an image, or a link.",
    hint: "Drag the stops. Copy the CSS.",
    surface: "2d",
  },
];

const TOOL_IDS = SANDBOX_TOOLS.map((t) => t.id);

export function getTool(id: string): SandboxTool | undefined {
  return SANDBOX_TOOLS.find((t) => t.id === id);
}

export function isToolId(id: string | null): id is ToolId {
  return !!id && TOOL_IDS.includes(id as ToolId);
}

/** Narrows to a 3D toy id (lanyard/ticket), which drive <Playground>. */
export function is3DTool(id: string): id is PlaygroundKind {
  return getTool(id)?.surface === "3d";
}
