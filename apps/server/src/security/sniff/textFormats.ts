/**
 * textFormats — content checks for the text extensions (json, vtt, webvtt, txt, csv).
 *
 * Why: text files have no magic bytes, so SEC-002 checks their structure instead. A text file must never be
 *      something a browser would sniff as HTML or XML (WHATWG MIME Sniffing, "identify unknown MIME type"),
 *      and must not be a binary file in disguise. SVG is not a text type here: it is not accepted at all
 *      (SEC-001, D-155), so SVG text under one of these extensions is refused like any other markup.
 * Spec: SEC-002, SEC-001
 * Invariants:
 *   - UTF-16 and UTF-32 byte-order marks are refused (we serve text as UTF-8, and a BOM overrides the charset).
 *   - No NUL byte in the first 8 KB; file-type may only report the listed textual types.
 *   - The first byte after an optional UTF-8 BOM and any whitespace or control bytes is not "<", and lies within
 *     the first 64 KB. This is stricter than the WHATWG table and also covers `<?xml`, `<svg` and comments.
 *   - json: valid UTF-8 that JSON.parse accepts, checked in portions without parsing it into memory
 *     (./jsonFileCheck.ts, D-143). vtt/webvtt: optional BOM, then "WEBVTT" and a separator.
 * Collaborators: ../FileTypeSniffer.ts, ./jsonFileCheck.ts.
 * Tests: apps/server/test/security/FileTypeSniffer.test.ts, apps/server/test/security/FileTypeSniffer.bypass.test.ts
 */
import { open } from 'node:fs/promises';
import type { FileTypeResult } from 'file-type';
import { isJsonFile } from './jsonFileCheck.js';

const HEAD = 64 * 1024;
const NUL_WINDOW = 8 * 1024;

/** For each text extension, the file-type detections that are still plain text. */
const TEXTUAL_DETECTIONS: Readonly<Record<string, readonly string[]>> = {
  json: [],
  vtt: ['vtt'],
  webvtt: ['vtt'],
  txt: ['vtt', 'vcf', 'ics'],
  csv: ['vtt', 'vcf', 'ics'],
};

/**
 * Tells whether an extension is checked as text.
 * @param extension - Lower-cased extension without the dot.
 * @returns True for json, vtt, webvtt, txt and csv.
 */
export const isTextExtension = (extension: string): boolean => Object.hasOwn(TEXTUAL_DETECTIONS, extension);

const startsWithBytes = (head: Buffer, bytes: number[]): boolean => bytes.every((b, i) => head[i] === b);

/** True for a UTF-16 or UTF-32 byte-order mark. */
const hasWideBom = (head: Buffer): boolean =>
  startsWithBytes(head, [0xfe, 0xff]) ||
  startsWithBytes(head, [0xff, 0xfe]) ||
  startsWithBytes(head, [0x00, 0x00, 0xfe, 0xff]);

/** Index of the first byte after any UTF-8 BOMs and bytes up to 0x20 (space and control characters). */
function contentStart(head: Buffer): number {
  let i = 0;
  while (i < head.length) {
    if (head[i] === 0xef && head[i + 1] === 0xbb && head[i + 2] === 0xbf) i += 3;
    else if ((head[i] ?? 0xff) <= 0x20) i += 1;
    else break;
  }
  return i;
}

/** True when a caption file starts with an optional BOM, then "WEBVTT" and a space, tab, line break or the end. */
function isWebVtt(head: Buffer): boolean {
  const from = startsWithBytes(head, [0xef, 0xbb, 0xbf]) ? 3 : 0;
  return /^WEBVTT(?:[ \t\r\n]|$)/.test(head.toString('latin1', from, from + 7));
}

/** Reads the first `HEAD` bytes of a file. */
async function readHead(path: string): Promise<Buffer> {
  const handle = await open(path, 'r');
  try {
    const buffer = Buffer.alloc(HEAD);
    const { bytesRead } = await handle.read(buffer, 0, HEAD, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

/**
 * Checks a file whose extension is a text format.
 * @param path - Path of the uploaded file.
 * @param extension - Lower-cased extension without the dot (json, vtt, webvtt, txt or csv).
 * @param detected - file-type's result for the file; undefined when it recognised nothing.
 * @returns True when the content fits the extension and cannot be sniffed as HTML.
 */
export async function matchesTextFormat(
  path: string,
  extension: string,
  detected: FileTypeResult | undefined,
): Promise<boolean> {
  const textual = TEXTUAL_DETECTIONS[extension];
  if (!textual || (detected && !textual.includes(detected.ext))) return false;
  const head = await readHead(path);
  if (hasWideBom(head) || head.subarray(0, NUL_WINDOW).includes(0)) return false;
  // SECURITY: no text file may begin with markup; browsers sniff "<" starts as HTML or XML (WHATWG table).
  // A head that is only whitespace hides the first real byte, so a full head of it is refused as well.
  const start = contentStart(head);
  if (head[start] === 0x3c || (start === head.length && head.length === HEAD)) return false;
  if (extension === 'json') return isJsonFile(path);
  if (extension === 'vtt' || extension === 'webvtt') return isWebVtt(head);
  return true;
}
