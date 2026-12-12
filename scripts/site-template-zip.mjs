// Deterministic ZIP32 writer. Binary data is never decoded as text.
import { deflateRawSync } from 'node:zlib';
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n >>> 0;
});
export function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) crc = (crc >>> 8) ^ table[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}
export function createZip(entries) {
  if (entries.length > 65535) throw new Error('ZIP32 entry limit exceeded');
  const local = [], directory = [], names = new Set();
  let offset = 0;
  for (const [path, content] of [...entries].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    if (!path || path.startsWith('/') || path.includes('\\') || path.split('/').some(p => !p || p === '.' || p === '..') || names.has(path)) throw new Error(`Unsafe ZIP path: ${path}`);
    names.add(path);
    if (!Buffer.isBuffer(content)) throw new Error(`Expected bytes: ${path}`);
    const name = Buffer.from(path), crc = crc32(content);
    const compressed = deflateRawSync(content, { level: 9 });
    const data = compressed.length < content.length ? compressed : content;
    const method = data === content ? 0 : 8;
    if (offset + data.length > 0xffffffff || name.length > 65535) throw new Error('ZIP32 size limit exceeded');
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50); header.writeUInt16LE(20, 4); header.writeUInt16LE(0x800, 6); header.writeUInt16LE(method, 8);
    header.writeUInt16LE(33, 12); // 1980-01-01, independent of machine timezone/time.
    header.writeUInt32LE(crc, 14); header.writeUInt32LE(data.length, 18); header.writeUInt32LE(content.length, 22); header.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(method, 10);
    central.writeUInt16LE(33, 14); central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(content.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    local.push(header, name, data); directory.push(central, name); offset += header.length + name.length + data.length;
  }
  const central = Buffer.concat(directory), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(central.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, central, end]);
}
