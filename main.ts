// Entry program for make.fun's "Sum up 4 December's world news in one image"
// (competition news-image-20261204). Node 22+, standard library only.
//
// The entry is a finished image, entry.png, that sits beside this file. The
// program's only job is to place a byte-for-byte copy of it where the grader
// looks: $MAKEFUN_OUTPUT_DIR/entry.png (or /output when the variable is
// unset). Copying bytes is deterministic, so repeated runs produce identical
// output. Before copying, it reads the PNG header and warns on stderr if the
// image would fail the competition gate (over 1 MiB, or over 1024x1024 px);
// the copy still happens, so a local run surfaces the problem instead of
// hiding it.
//
// Run it locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1048576; // 1 MiB, the competition gate's size cap
const MAX_SIDE = 1024; // the gate's pixel cap, width and height

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const here: string = dirname(fileURLToPath(import.meta.url));
const sourcePath: string = join(here, 'entry.png');
const outputDir: string = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const targetPath: string = join(outputDir, 'entry.png');

const image: Buffer = readFileSync(sourcePath);

for (const warning of gateWarnings(image)) {
  console.error(warning);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, targetPath);

// Returns one stderr line per gate limit the image breaks, or [] when the
// image is inside every limit. Only the size and the pixel dimensions are
// checked here; the gate also verifies the whole PNG, so passing this check
// is necessary but not sufficient.
function gateWarnings(png: Buffer): string[] {
  const warnings: string[] = [];
  if (png.length > MAX_BYTES) {
    warnings.push(
      `warning: entry.png is ${png.length.toLocaleString('en-US')} bytes, over the 1 MiB gate limit (${MAX_BYTES.toLocaleString('en-US')} bytes)`,
    );
  }
  const size = pngDimensions(png);
  if (size === null) {
    warnings.push('warning: entry.png is not a PNG file (bad signature or missing IHDR)');
  } else if (size.width > MAX_SIDE || size.height > MAX_SIDE) {
    warnings.push(
      `warning: entry.png is ${size.width}x${size.height} px, over the 1024x1024 gate limit`,
    );
  }
  return warnings;
}

// Width and height from a PNG's IHDR chunk, or null when the bytes are not
// a PNG at all. The IHDR chunk always starts at byte 8: 4 bytes of length,
// the 4-byte "IHDR" tag, then width and height as big-endian uint32s.
function pngDimensions(png: Buffer): { width: number; height: number } | null {
  if (png.length < 24) return null;
  if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
  if (png.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}
