import type * as THREE from "three";
import { encodeConfig, type BadgeConfig, type PlaygroundKind } from "./config";

function triggerDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Grab the current WebGL frame as a PNG. Canvas must be preserveDrawingBuffer. */
export function exportPNG(canvas: HTMLCanvasElement, kind: PlaygroundKind) {
  const url = canvas.toDataURL("image/png");
  triggerDownload(url, `${kind}.png`);
}

/** Export the badge/ticket object graph as a binary glTF (.glb) model. */
export async function exportGLB(object: THREE.Object3D, kind: PlaygroundKind) {
  const { GLTFExporter } = await import(
    "three/examples/jsm/exporters/GLTFExporter.js"
  );
  const exporter = new GLTFExporter();
  const glb = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      object,
      (result) => resolve(result as ArrayBuffer),
      (err) => reject(err),
      { binary: true }
    );
  });
  const blob = new Blob([glb], { type: "model/gltf-binary" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, `${kind}.glb`);
  URL.revokeObjectURL(url);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * A self-contained HTML+CSS holographic card that reproduces the configured
 * badge/ticket anywhere — no three.js, no build step. The 3D scene isn't
 * portable, so the embed is an honest flat holo card that tilts on hover.
 */
export function buildEmbedCode(kind: PlaygroundKind, config: BadgeConfig): string {
  const name = escapeHtml(config.name || (kind === "ticket" ? "Admit One" : "Samuel"));
  const role = escapeHtml(config.role);
  const label = kind === "ticket" ? "Holographic Ticket" : "Lanyard Badge";

  return `<!-- ${label} · samhc.us -->
<div class="holo-card" style="--accent:${config.accent}">
  <div class="holo-card__foil"></div>
  <div class="holo-card__body">
    <span class="holo-card__bar"></span>
    <strong class="holo-card__name">${name}</strong>
    <span class="holo-card__role">${role}</span>
  </div>
</div>
<style>
  .holo-card{position:relative;width:220px;border-radius:16px;padding:20px;
    background:#111114;color:#fff;overflow:hidden;font-family:ui-sans-serif,system-ui,sans-serif;
    box-shadow:0 20px 50px rgba(0,0,0,.4);transition:transform .2s ease}
  .holo-card:hover{transform:perspective(700px) rotateX(6deg) rotateY(-8deg)}
  .holo-card__foil{position:absolute;inset:0;opacity:.6;mix-blend-mode:screen;
    background:linear-gradient(115deg,transparent 20%,var(--accent),#67e8f9,#f0abfc,transparent 80%);
    background-size:200% 200%;animation:holo 4s linear infinite}
  @keyframes holo{to{background-position:200% 0}}
  .holo-card__body{position:relative}
  .holo-card__bar{display:block;height:5px;width:60%;border-radius:99px;background:var(--accent)}
  .holo-card__name{display:block;margin-top:14px;font-size:20px;font-weight:600;letter-spacing:-.01em}
  .holo-card__role{display:block;margin-top:2px;font-size:12px;opacity:.55}
</style>`;
}

/** Full shareable URL that reopens this exact config (photo not included). */
export function buildShareURL(kind: PlaygroundKind, config: BadgeConfig): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://samhc.us";
  return `${origin}/sandbox/${kind}?${encodeConfig(config)}`;
}
