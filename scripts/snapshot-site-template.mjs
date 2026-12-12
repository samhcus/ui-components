// Explicit opt-in refresh. Builds never read from a private repository.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [donor, commit, flag] = process.argv.slice(2);
if (!donor || !/^[0-9a-f]{40}$/.test(commit ?? '') || flag !== '--replace-snapshot') throw new Error('Usage: node scripts/snapshot-site-template.mjs /path/to/donor FULL_COMMIT --replace-snapshot');
const git = (...args) => execFileSync('git', ['-C', resolve(donor), ...args], { maxBuffer: 128 * 1024 * 1024 });
const runtimeRoots = ['app/', 'components/', 'hooks/', 'lib/', 'public/', 'types/', 'utils/'];
const roots = new Set(['.dockerignore', '.gitignore', '.npmrc', 'Dockerfile', 'README.md', 'components.json', 'eslint.config.mjs', 'next.config.ts', 'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'postcss.config.mjs', 'proxy.ts', 'tsconfig.json']);
const records = git('ls-tree', '-rz', commit).toString().split('\0').filter(Boolean).map(record => {
  const [metadata, path] = record.split('\t');
  return { mode: metadata.split(' ')[0], path };
}).filter(({ path }) => roots.has(path) || runtimeRoots.some(prefix => path.startsWith(prefix)));
for (const { path, mode } of records) {
  if (mode !== '100644' && mode !== '100755') throw new Error(`Non-regular source: ${path}`);
  if (path.split('/').some(part => part.startsWith('.env') || part === '..' || /^(credentials|secrets?)(\.|$)/i.test(part))) throw new Error(`Private path blocked: ${path}`);
}
const destination = resolve(root, 'templates/personal-site');
if (existsSync(destination)) rmSync(destination, { recursive: true });
for (const { path } of records) {
  const target = resolve(destination, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, git('show', `${commit}:${path}`));
}
writeFileSync(resolve(destination, 'LICENSE'), readFileSync(resolve(root, 'LICENSE')));
writeFileSync(resolve(destination, 'NOTICE.md'), `# Attribution and original content\n\nOriginal site code by Samuel, released under the included MIT license. Original Writing text and personal photographs are included intact as part of this source backup. Third-party dependencies, fonts, icons, models, images, and other credited assets retain their own applicable licenses and attribution. The MIT license does not override third-party rights.\n\nThis is a snapshot of commit ${commit} from https://github.com/samhcus/personal-site.\n`);
writeFileSync(resolve(destination, 'TEMPLATE.md'), `# Run Samuel's complete personal site\n\nThis archive contains the original runtime files and public assets, byte for byte, from commit ${commit}. The package name and private flag are preserved; private prevents accidental npm publication and does not restrict this MIT source release.\n\nUse Node.js 24 with npm and pnpm 11.26.0. The commands below invoke the pinned pnpm version without a global install or Corepack. From the personal-site directory:\n\n\x60\x60\x60sh\nnpx --yes pnpm@11.26.0 install --frozen-lockfile\nnpx --yes pnpm@11.26.0 dev\n\x60\x60\x60\n\nOpen http://localhost:3000. For production, run \x60npx --yes pnpm@11.26.0 build\x60 then \x60npx --yes pnpm@11.26.0 start\x60, or build the original Dockerfile. No secrets or environment files are needed. Optional NEXT_PUBLIC_SITE_URL changes the metadata origin. The original layout uses Google-hosted fonts, so building requires network access to retrieve them.\n\nAll original Writing entries and public media are preserved. This snapshot does not manufacture missing original source documents. A link to an unavailable PDF remains as in the original site. Replace personal content and credited assets deliberately before publishing your own version; see NOTICE.md.\n\nComponent downloads are source packages, not isolated runnable apps. They include a transitive local dependency closure, referenced public assets (including dynamic directory prefixes), original dependencies and lockfile, original global styles, and integration documentation. If a root dynamic asset prefix cannot be narrowed, all public assets are included conservatively. The original layout and providers remain required integration context; retrieve them from the full-site archive or source browser. Merge them into the complete site or adapt the original providers, aliases, layout, DOM roots and CSS in your Next.js app. Download the full site for a directly runnable project.\n`);
writeFileSync(resolve(root, 'templates/personal-site-source.json'), JSON.stringify({ repository: 'https://github.com/samhcus/personal-site', commit, capturedAt: git('show', '-s', '--format=%cI', commit).toString().trim(), originalFiles: records.map(({ path }) => path).sort(), originalHashes: Object.fromEntries(records.map(({ path }) => [path, createHash('sha256').update(git('show', `${commit}:${path}`)).digest('hex')])) }, null, 2) + '\n');
console.log(`Captured ${records.length} original files from ${commit}`);
