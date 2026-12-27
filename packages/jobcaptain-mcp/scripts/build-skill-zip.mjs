import { createWriteStream, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const CRC_TABLE = new Uint32Array(256);
for (let index = 0; index < 256; index += 1) {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  CRC_TABLE[index] = crc >>> 0;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localSkill = path.join(root, 'skills', 'jobcaptain');
const repoSkill = path.resolve(root, '..', '..', 'skills', 'jobcaptain');
const source = existsSkill(localSkill) ? localSkill : repoSkill;
const output = path.join(root, 'dist', 'jobcaptain-skill.zip');

function existsSkill(dir) {
  try {
    readFileSync(path.join(dir, 'SKILL.md'));
    return true;
  } catch {
    return false;
  }
}

const required = [
  'SKILL.md',
  'JOBCAPTAIN-PROMPT.md',
  'references/compatibility.md',
  'references/scoring-rubric.md',
  'references/email-template.md',
  'references/answer-bank-rules.md',
  'references/compliance-policy.md',
];
for (const name of required) {
  const file = path.join(source, ...name.split('/'));
  try {
    readFileSync(file);
  } catch {
    console.error(`Missing skill file: ${name}`);
    process.exit(1);
  }
}

const files = listFiles(source).map((file) => ({
  name: `jobcaptain/${path.relative(source, file).split(path.sep).join('/')}`,
  data: readFileSync(file),
}));

mkdirSync(path.dirname(output), { recursive: true });
await writeZip(output, files);
console.log(`Wrote ${output} (${files.length} files)`);

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out.sort();
}

async function writeZip(file, entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const compressed = deflateRawSync(entry.data);
    const crc = crc32(entry.data);
    const local = Buffer.concat([
      header(0x04034b50, [
        u16(20),
        u16(0x0800),
        u16(8),
        u16(0),
        u16(0),
        u32(crc),
        u32(compressed.length),
        u32(entry.data.length),
        u16(name.length),
        u16(0),
      ]),
      name,
      compressed,
    ]);
    const central = Buffer.concat([
      header(0x02014b50, [
        u16(20),
        u16(20),
        u16(0x0800),
        u16(8),
        u16(0),
        u16(0),
        u32(crc),
        u32(compressed.length),
        u32(entry.data.length),
        u16(name.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
      ]),
      name,
    ]);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralDir = Buffer.concat(centrals);
  const eocd = Buffer.concat([
    header(0x06054b50, [
      u16(0),
      u16(0),
      u16(entries.length),
      u16(entries.length),
      u32(centralDir.length),
      u32(offset),
      u16(0),
    ]),
  ]);
  await new Promise((resolve, reject) => {
    const stream = createWriteStream(file);
    stream.on('error', reject);
    stream.on('finish', resolve);
    for (const chunk of [...locals, centralDir, eocd]) stream.write(chunk);
    stream.end();
  });
}

function header(signature, parts) {
  return Buffer.concat([u32(signature), ...parts]);
}

function u16(value) {
  const buf = Buffer.alloc(2);
  buf.writeUInt16LE(value);
  return buf;
}

function u32(value) {
  const buf = Buffer.alloc(4);
  buf.writeUInt32LE(value >>> 0);
  return buf;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
