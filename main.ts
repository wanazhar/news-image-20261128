// Validate the bundled PNG and verify that the output preserves every byte.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_FILE_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const IHDR_TYPE = Buffer.from('IHDR');
const IHDR_DATA_BYTES = 13;
const MIN_HEADER_BYTES = 33;

function validatePng(bytes: Buffer): void {
  if (bytes.length > MAX_FILE_BYTES) {
    throw new Error(`entry.png is ${bytes.length} bytes and exceeds the ${MAX_FILE_BYTES}-byte limit`);
  }

  if (!bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error('entry.png has an invalid PNG signature');
  }

  if (bytes.length < MIN_HEADER_BYTES) {
    throw new Error('entry.png ends before the PNG IHDR chunk is complete');
  }

  const headerLength = bytes.readUInt32BE(8);
  if (headerLength !== IHDR_DATA_BYTES) {
    throw new Error(`entry.png has a PNG IHDR length of ${headerLength} bytes; expected ${IHDR_DATA_BYTES}`);
  }

  if (!bytes.subarray(12, 16).equals(IHDR_TYPE)) {
    throw new Error('entry.png must have IHDR as its first PNG chunk');
  }

  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width < 1 || width > MAX_DIMENSION) {
    throw new Error(`entry.png width is ${width} pixels; expected 1 to ${MAX_DIMENSION}`);
  }
  if (height < 1 || height > MAX_DIMENSION) {
    throw new Error(`entry.png height is ${height} pixels; expected 1 to ${MAX_DIMENSION}`);
  }
}

const source = new URL('./entry.png', import.meta.url);
const bytes = readFileSync(source);
validatePng(bytes);

const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const outputFile = join(outputDirectory, 'entry.png');
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(outputFile, bytes);

const writtenBytes = readFileSync(outputFile);
if (!writtenBytes.equals(bytes)) {
  throw new Error(`Byte verification failed for ${outputFile}: output differs from entry.png`);
}
