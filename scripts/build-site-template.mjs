import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSourceIndex, classify, sha256, assertPublicFile } from './site-template-core.mjs';
import { createZip } from './site-template-zip.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const snapshot = resolve(root, 'templates/personal-site');
const source = JSON.parse(readFileSync(resolve(root, 'templates/personal-site-source.json'), 'utf8'));
if (!source.originalHashes || source.originalFiles.length !== Object.keys(source.originalHashes).length) throw new Error('Snapshot provenance hashes are required; refresh from the pinned Git commit.');
for (const path of source.originalFiles) {
  if (sha256(readFileSync(resolve(snapshot, path))) !== source.originalHashes[path]) throw new Error(`Frozen original source changed: ${path}. Refresh the snapshot from an explicit Git commit.`);
}
const index = buildSourceIndex(snapshot);
const entries = index.paths.map(path => [path, readFileSync(resolve(snapshot, path))]);
for (const [path, content] of entries) assertPublicFile(path, content);
const files = entries.map(([path, content]) => ({ path, sha256: sha256(content), bytes: content.length, ...classify(path, content) }));
const archive = createZip(entries.map(([path, content]) => [`personal-site/${path}`, content]));
mkdirSync(resolve(root, 'public/r'), { recursive: true });
writeFileSync(resolve(root, 'public/r/personal-site.zip'), archive);
const manifest = {
  name: 'personal-site', title: "Samuel's complete personal site",
  source: { repository: source.repository, commit: source.commit, capturedAt: source.capturedAt },
  fileCount: files.length, componentCount: index.components.length, files, components: index.components,
  archive: { path: '/r/personal-site.zip', sha256: sha256(archive), bytes: archive.length },
  runtime: { node: '24', pnpm: '11.26.0' },
};
writeFileSync(resolve(root, 'templates/personal-site-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Built personal site: ${files.length} files, ${index.components.length} components, ${archive.length} archive bytes`);
