import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, lstatSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { inflateRawSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { buildSourceIndex, listFiles, assertPublicFile } from './site-template-core.mjs';
import { createZip } from './site-template-zip.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const snapshot = resolve(root, 'templates/personal-site');
const manifest = JSON.parse(readFileSync(resolve(root, 'templates/personal-site-manifest.json'), 'utf8'));
const provenance = JSON.parse(readFileSync(resolve(root, 'templates/personal-site-source.json'), 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');
const index = buildSourceIndex(snapshot);
assert.equal(manifest.fileCount, manifest.files.length);
assert.equal(manifest.componentCount, manifest.components.length);
assert.deepEqual(manifest.files.map(file => file.path), listFiles(snapshot));
assert.equal(manifest.components.length, index.paths.filter(path => /^components\/.*\.tsx$/.test(path)).length);
const byPath = new Map(manifest.files.map(file => [file.path, file]));
for (const file of manifest.files) {
  assert(!file.path.split('/').some(part => part.startsWith('.env') || ['.git', '.agents', '.claude', 'node_modules', '.next'].includes(part)), `Private/build path: ${file.path}`);
  const bytes = readFileSync(resolve(snapshot, file.path));
  assertPublicFile(file.path, bytes);
  assert(lstatSync(resolve(snapshot, file.path)).isFile());
  assert.equal(bytes.length, file.bytes, file.path);
  assert.equal(hash(bytes), file.sha256, file.path);
  if (file.type === 'text') assert.equal(Buffer.from(new TextDecoder('utf-8', { fatal: true }).decode(bytes)).compare(bytes), 0, `UTF-8 roundtrip ${file.path}`);
}
for (const component of manifest.components) {
  assert(byPath.has(component.path));
  const closure = new Set(component.files);
  for (const dependency of index.closure([component.path, 'app/globals.css'])) assert(closure.has(dependency), `Missing dependency ${component.id}: ${dependency}`);
  const expectedComponent = index.components.find(item => item.id === component.id);
  assert.deepEqual(component.files, expectedComponent.files, `Incorrect asset closure: ${component.id}`);
  assert.equal(component.packageFileCount, component.files.length + 1);
  if (component.assetSelection.mode === 'all') for (const path of index.paths.filter(path => path.startsWith('public/'))) assert(closure.has(path), `Missing fallback asset ${component.id}: ${path}`);
  for (const path of component.files) assert(byPath.has(path), `Unknown component path: ${path}`);
  assert.deepEqual(component.exports, index.components.find(item => item.path === component.path).exports);
}
// Regression coverage for assets assembled from prefixes and CSS-in-JS URLs.
const componentFiles = id => new Set(manifest.components.find(component => component.id === id).files);
assert(componentFiles('toolbar').has('public/oneko.png'), 'CSS-in-JS cat sprite missing');
assert(componentFiles('ui--3d-globe').has('public/globe/earth-topology.png'), 'Globe texture missing');
for (const path of index.paths.filter(path => path.startsWith('public/writing/chi-chi/'))) assert(componentFiles('writing--i-love-my-cats').has(path), `Dynamic cat media missing: ${path}`);
assert(!componentFiles('ui--button').has('public/writing/chi-chi/woto-woto-video.mov'), 'Simple button package includes unrelated videos');
const archive = readFileSync(resolve(root, 'public', manifest.archive.path.slice(1)));
assert.equal(archive.length, manifest.archive.bytes);
assert.equal(hash(archive), manifest.archive.sha256);
const eocd = archive.length - 22;
assert.equal(archive.readUInt32LE(eocd), 0x06054b50);
assert.equal(archive.readUInt16LE(eocd + 10), manifest.fileCount);
const extraction = mkdtempSync(join(tmpdir(), 'personal-site-archive-'));
// Separate extraction/parser path validates central-directory offsets, entry CRC,
// bytes and SHA256 instead of trusting the ZIP writer or UTF-8 conversions.
try {
  let cursor = archive.readUInt32LE(eocd + 16);
  const extracted = new Set();
  function independentCRC(data) {
    let crc = -1;
    for (const byte of data) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); }
    return (crc ^ -1) >>> 0;
  }
  for (let n = 0; n < manifest.fileCount; n++) {
    assert.equal(archive.readUInt32LE(cursor), 0x02014b50);
    const nameLength = archive.readUInt16LE(cursor + 28), extra = archive.readUInt16LE(cursor + 30), comment = archive.readUInt16LE(cursor + 32);
    const name = archive.subarray(cursor + 46, cursor + 46 + nameLength).toString('utf8');
    assert(name.startsWith('personal-site/'));
    assert(!name.split('/').some(part => !part || part === '.' || part === '..'));
    assert(!name.includes('\\'));
    const path = name.slice('personal-site/'.length);
    assert(!extracted.has(path)); extracted.add(path);
    const expected = byPath.get(path); assert(expected, name);
    const localOffset = archive.readUInt32LE(cursor + 42);
    assert.equal(archive.readUInt32LE(localOffset), 0x04034b50);
    const localName = archive.readUInt16LE(localOffset + 26), localExtra = archive.readUInt16LE(localOffset + 28);
    assert.equal(archive.subarray(localOffset + 30, localOffset + 30 + localName).toString('utf8'), name);
    const dataStart = localOffset + 30 + localName + localExtra;
    const packed = archive.subarray(dataStart, dataStart + archive.readUInt32LE(cursor + 20));
    const method = archive.readUInt16LE(cursor + 10); assert([0, 8].includes(method));
    const bytes = method === 8 ? inflateRawSync(packed) : packed;
    assert.equal(bytes.length, expected.bytes, name);
    assert.equal(independentCRC(bytes), archive.readUInt32LE(cursor + 16), name);
    assert.equal(hash(bytes), expected.sha256, name);
    const target = resolve(extraction, name); mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, bytes);
    assert.equal(readFileSync(target).compare(readFileSync(resolve(snapshot, path))), 0, `Extracted file differs: ${path}`);
    cursor += 46 + nameLength + extra + comment;
  }
  assert.equal(extracted.size, manifest.fileCount);
  assert.equal(cursor, eocd);
} finally { rmSync(extraction, { recursive: true, force: true }); }
// Small independent fixture checks the selector's important failure cases.
const fixture = mkdtempSync(join(tmpdir(), 'site-template-selector-'));
try {
  const fixtures = {
    'app/page.tsx': 'export default function Page() { return null; }',
    'app/layout.tsx': 'export default function Layout() { return null; }',
    'app/writing/[slug]/page.tsx': 'export default function Post() { return null; }',
    'app/sandbox/page.tsx': 'export default function Sandbox() { return null; }',
    'app/sandbox/[tool]/page.tsx': 'export default function Tool() { return null; }',
    'app/globals.css': '',
    'components/prefix.tsx': 'const ROOT="/nested"; export const Prefix = () => <img src={`${ROOT}/${name}`} style={{backgroundImage:"url(/sprite.png)"}} />;',
    'components/unknown.tsx': 'export const Unknown = () => <img src={`/${name}`} />;',
    'public/nested/a.png': 'image-a', 'public/nested/b.png': 'image-b', 'public/sprite.png': 'sprite', 'public/unrelated.mov': 'video',
  };
  for (const [path, content] of Object.entries(fixtures)) { const target = resolve(fixture, path); mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, content); }
  const indexed = buildSourceIndex(fixture);
  const prefix = indexed.components.find(component => component.id === 'prefix');
  assert(prefix.files.includes('public/nested/a.png') && prefix.files.includes('public/nested/b.png'));
  assert(prefix.files.includes('public/sprite.png'));
  assert(!prefix.files.includes('public/unrelated.mov'));
  const unknown = indexed.components.find(component => component.id === 'unknown');
  assert.equal(unknown.assetSelection.mode, 'all');
  assert(unknown.assetSelection.reasons.some(reason => reason.includes('Unknown root dynamic')));
  assert(unknown.files.includes('public/unrelated.mov'));
} finally { rmSync(fixture, { recursive: true, force: true }); }
assert.throws(() => assertPublicFile('.env.local', Buffer.from('placeholder')), /Private/);
assert.throws(() => assertPublicFile('source.ts', Buffer.from('-----BEGIN ' + 'PRIVATE KEY-----')), /Credential/);
assert.throws(() => createZip([['../escape', Buffer.alloc(0)]]));
assert.throws(() => createZip([['safe', Buffer.alloc(0)], ['safe', Buffer.alloc(0)]]));
assert.throws(() => createZip([['x\\escape', Buffer.alloc(0)]]));
const rebuilt = createZip(manifest.files.map(file => [`personal-site/${file.path}`, readFileSync(resolve(snapshot, file.path))]));
assert.equal(hash(rebuilt), manifest.archive.sha256, 'ZIP is not reproducible');
const donor = process.argv[2];
if (donor) {
  for (const path of provenance.originalFiles) {
    const original = execFileSync('git', ['-C', resolve(donor), 'show', `${manifest.source.commit}:${path}`], { maxBuffer: 128 * 1024 * 1024 });
    assert.equal(hash(original), byPath.get(path).sha256, `Original changed: ${path}`);
  }
  const originalPublic = execFileSync('git', ['-C', resolve(donor), 'ls-tree', '-rz', '--name-only', manifest.source.commit, '--', 'public'], { encoding: 'utf8' }).split('\0').filter(Boolean).sort();
  assert.deepEqual(manifest.files.filter(file => file.path.startsWith('public/')).map(file => file.path), originalPublic, 'Original public assets missing or invented');
}
console.log(`Verified ${manifest.fileCount} file hashes, ${manifest.componentCount} component closures, binary-safe ZIP CRCs/extraction, deterministic rebuild${donor ? ` and ${provenance.originalFiles.length} original Git blob comparisons` : ''}.`);
