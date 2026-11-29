// makefun-news-image-20261128 — entrypoint.
//
// The entry is a dense newspaper front page ("THE WORLD IN ONE DAY") that
// sums up Saturday 28 November 2026 in one image: 36 verified stories —
// Taiwan's elections and nuclear referendum, Victoria's landslide, the
// Kunar school blast, the record drone night over Moscow, and Friday's
// market closes (labelled FRIDAY, since markets were shut on Saturday).
//
// The image was composed once, as an HTML/CSS front page, rendered with
// headless Chromium and inspected by hand at full size and at 300x300.
// This program's only job is to place those exact, verified bytes at the
// output path, deterministically: it reads entry.png from this repository,
// checks it is a whole PNG of exactly 1024x1024, and copies it to
// /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png).
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The sha256 of entry.png as rendered and inspected (3 Chromium renders
// byte-identical). The program refuses to ship any other bytes, so a
// corrupted or swapped image can never be submitted by accident.
const EXPECTED_SHA256: string =
  "83440d0c8194fc8366542ef2bc17169f8262f0318dddc1e2ef2bd0133714548a";
// The competition caps the image at 1 MiB.
const MAX_BYTES: number = 1024 * 1024;

function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

const HERE: string = dirname(fileURLToPath(import.meta.url));
const SRC: string = join(HERE, "entry.png");
const OUT_DIR: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUT: string = join(OUT_DIR, "entry.png");

const buf: Buffer = readFileSync(SRC);
if (buf.length < 33) {
  throw new Error(`entry.png too small: ${buf.length} bytes`);
}
if (buf.length > MAX_BYTES) {
  throw new Error(`entry.png over the 1 MiB cap: ${buf.length} bytes`);
}
const actual: string = sha256(buf);
if (actual !== EXPECTED_SHA256) {
  throw new Error(
    `entry.png sha256 mismatch: expected ${EXPECTED_SHA256}, got ${actual}`,
  );
}

// PNG signature: 89 50 4E 47 0D 0A 1A 0A.
const SIGNATURE: Buffer = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
if (!buf.subarray(0, 8).equals(SIGNATURE)) {
  throw new Error("entry.png is not a PNG file");
}

// IHDR chunk: width and height are big-endian uint32 at offsets 16 and 20.
const width: number = buf.readUInt32BE(16);
const height: number = buf.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png must be 1024x1024, got ${width}x${height}`);
}

mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(SRC, OUT);

// Verify the copy as well: the output must be byte-identical to the
// inspected image, not just a file with the right name.
const outBuf: Buffer = readFileSync(OUT);
const outHash: string = sha256(outBuf);
if (outHash !== EXPECTED_SHA256) {
  throw new Error(
    `output sha256 mismatch: expected ${EXPECTED_SHA256}, got ${outHash}`,
  );
}
console.log(
  `wrote ${OUT} (${outBuf.length} bytes, ${width}x${height}, sha256 ${outHash})`,
);
