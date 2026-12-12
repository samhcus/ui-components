import "server-only";
import { createHash } from "node:crypto";
import { readFile, realpath, lstat } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { createZip } from "@/scripts/site-template-zip.mjs";
import type { SiteFile, SiteFileContent, SiteManifest } from "@/lib/site-template-types";
export type { SiteComponent, SiteFile, SiteFileContent, SiteManifest } from "@/lib/site-template-types";

const snapshotRoot = resolve(process.cwd(), "templates/personal-site");
const manifestPath = resolve(process.cwd(), "templates/personal-site-manifest.json");
let manifestPromise: Promise<SiteManifest> | undefined;
export async function getSiteManifest(): Promise<SiteManifest> {
  manifestPromise ??= readFile(manifestPath, "utf8").then(text => JSON.parse(text) as SiteManifest);
  return manifestPromise;
}

// Exact manifest membership is required before filesystem access. Inspect every
// path segment as well, so replacing a directory with a symlink cannot escape.
async function allowedPath(path: string, root = snapshotRoot): Promise<string> {
  const parts = path.split("/");
  if (!path || path.includes("\\") || parts.some(part => !part || part === "." || part === ".." || part.startsWith(".env"))) throw new Error("Invalid snapshot path");
  if ((await realpath(root)) !== root) throw new Error("Snapshot root must not be a symlink");
  let current = root;
  for (const part of parts) {
    current = join(current, part);
    if ((await lstat(current)).isSymbolicLink()) throw new Error("Snapshot symlinks are forbidden");
  }
  return current;
}
function digest(bytes: Buffer) { return createHash("sha256").update(bytes).digest("hex"); }
export async function getSiteFileBytes(path: string): Promise<{ file: SiteFile; content: Buffer } | null> {
  const manifest = await getSiteManifest();
  const file = manifest.files.find(file => file.path === path);
  if (!file) return null;
  const content = await readFile(await allowedPath(file.path));
  if (content.length !== file.bytes || digest(content) !== file.sha256) throw new Error(`Snapshot integrity check failed: ${file.path}`);
  return { file, content };
}
export async function getSiteFile(path: string): Promise<SiteFileContent | null> {
  const result = await getSiteFileBytes(path);
  if (!result) return null;
  const { file, content } = result;
  return { path: file.path, type: file.type, bytes: file.bytes, ...(file.type === "text" ? { content: new TextDecoder("utf-8", { fatal: true }).decode(content) } : {}) };
}
export async function getSiteArchivePath(): Promise<string> {
  const manifest = await getSiteManifest();
  if (manifest.archive.path !== "/r/personal-site.zip") throw new Error("Unexpected archive path");
  return allowedPath("r/personal-site.zip", resolve(process.cwd(), "public"));
}
export async function getSiteDownload(componentId?: string): Promise<{ filename: string; bytes: Buffer } | null> {
  const manifest = await getSiteManifest();
  if (componentId === undefined) {
    const bytes = await readFile(await getSiteArchivePath());
    if (bytes.length !== manifest.archive.bytes || digest(bytes) !== manifest.archive.sha256) throw new Error("Archive integrity check failed");
    return { filename: "personal-site.zip", bytes };
  }
  const component = manifest.components.find(component => component.id === componentId);
  if (!component) return null;
  const entries: Array<[string, Buffer]> = [];
  for (const path of component.files) {
    const result = await getSiteFileBytes(path);
    if (!result) throw new Error(`Component dependency missing from manifest: ${path}`);
    entries.push([`personal-site/${path}`, result.content]);
  }
  entries.push(["personal-site/COMPONENT.md", Buffer.from(`# ${component.name} source package\n\nEntry: ${component.path}\nExports: ${component.exports.join(", ") || "internal module"}\nOriginal commit: ${manifest.source.commit}\n\nThis is a source package that needs the original Next.js app context, not a standalone runnable example. It includes transitive local dependencies, global CSS, configuration, dependencies and lockfile, type declarations, and selected original public assets. The original layout and providers are required integration context and are available in the full-site archive or source browser.\n\nUse the full-site download for a directly runnable project. To integrate this source elsewhere, preserve or adapt the @/* alias, client boundaries, original providers, layout DOM roots, theme and font variables, routes, and global CSS. Asset selection: ${component.assetSelection.mode}.\n${component.assetSelection.reasons.join("\n")}\n\nConsult TEMPLATE.md and NOTICE.md.\n`)]);
  return { filename: `personal-site-${component.id}.zip`, bytes: createZip(entries) };
}
export function siteFileMime(file: SiteFile): string {
  if (file.type === "text") return "text/plain; charset=utf-8";
  const extension = basename(file.path).split(".").pop()?.toLowerCase();
  return ({ png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", svg: "image/svg+xml", ico: "image/x-icon", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" } as Record<string, string>)[extension ?? ""] ?? "application/octet-stream";
}
