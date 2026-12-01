// One Pack, One Seriously Upgraded Bowl — entry writer.
// Reads entry.txt next to this file, validates it against the bounty gate
// (1-1000 Unicode code points, valid UTF-8, no leading/trailing whitespace,
// no whitespace-only content, no control characters), then writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const entryPath = join(here, "entry.txt");
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

const raw = readFileSync(entryPath);

// Reject a UTF-8 BOM explicitly: TextDecoder strips it silently, so a
// BOM-prefixed entry would pass validation yet be written back without
// the BOM bytes, making output differ from input.
if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
  console.error("error: entry.txt must not start with a UTF-8 BOM");
  process.exit(1);
}

// Validate UTF-8 (fatal decode rejects invalid sequences).
let text: string;
try {
  text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
} catch {
  console.error("error: entry.txt is not valid UTF-8");
  process.exit(1);
}

// Length in Unicode code points (not bytes, not UTF-16 code units).
const length = [...text].length;

if (length < 1 || length > 1000) {
  console.error(`error: entry must be 1-1000 characters, got ${length}`);
  process.exit(1);
}

if (text.trim().length === 0) {
  console.error("error: entry must not be only whitespace");
  process.exit(1);
}

if (text !== text.trim()) {
  console.error("error: entry must not have leading or trailing whitespace");
  process.exit(1);
}

// Control characters other than newline and tab are not allowed.
for (const ch of text) {
  const code = ch.codePointAt(0) as number;
  const isControl =
    (code < 0x20 && ch !== "\n" && ch !== "\t") ||
    (code >= 0x7f && code <= 0x9f);
  if (isControl) {
    console.error(
      `error: entry contains a control character U+${code
        .toString(16)
        .toUpperCase()
        .padStart(4, "0")}`,
    );
    process.exit(1);
  }
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "entry.txt"), text, "utf-8");
console.log(`wrote ${length} characters to ${join(outputDir, "entry.txt")}`);
