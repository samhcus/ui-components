import type * as THREE from "three";
import type { BadgeConfig, PlaygroundKind } from "@/lib/playground/config";
import { LanyardScene } from "./lanyard-scene";
import { TicketScene } from "./ticket-scene";

/**
 * Maps each toy to its three.js scene. Kept separate from lib/playground/tools.ts
 * so only the code that actually mounts a <Canvas> pulls the 3D bundle.
 *
 * Adding a toy: build its scene, then add one line here.
 */
export type SceneComponent = React.ComponentType<{
  config: BadgeConfig;
  onExportRef?: (obj: THREE.Object3D | null) => void;
}>;

export const SCENES: Record<PlaygroundKind, SceneComponent> = {
  lanyard: LanyardScene,
  ticket: TicketScene,
};
