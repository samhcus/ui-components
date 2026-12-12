import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

// Apply only in a disposable preview build, never to the downloadable snapshot.
// UI code, styles, media and route behavior remain the original Git bytes.
const root = process.argv[2];
if (!root) throw new Error("Usage: node prepare-site-preview.mjs /disposable/snapshot-copy");
const file = resolve(root, "next.config.ts");
const source = readFileSync(file, "utf8");
const original = '{ key: "X-Frame-Options", value: "DENY" }';
if (!source.includes(original)) throw new Error("Original framing policy changed; review the preview adapter");
writeFileSync(file, source.replace(original, '{ key: "Content-Security-Policy", value: "frame-ancestors https://ui.samhc.us http://localhost:* http://127.0.0.1:*" }, { key: "Access-Control-Allow-Origin", value: "*" }'));
console.log("Preview adapter: permit only the library/local preview ancestors and cross-origin preview health checks.");

// Local verification may adapt the already-built copy. Production Docker runs
// the same header adapter before build; no application module is changed.
const routes = resolve(root, ".next/routes-manifest.json");
if (existsSync(routes)) {
  const manifest = JSON.parse(readFileSync(routes, "utf8"));
  for (const route of manifest.headers ?? []) route.headers = route.headers.flatMap(header => header.key === "X-Frame-Options" ? [{ key: "Content-Security-Policy", value: "frame-ancestors https://ui.samhc.us http://localhost:* http://127.0.0.1:*" }, { key: "Access-Control-Allow-Origin", value: "*" }] : [header]);
  writeFileSync(routes, JSON.stringify(manifest));
}
