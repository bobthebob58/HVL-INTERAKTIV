/**
 * silentWav — makes a sound file of a chosen size in memory: silence as uncompressed samples (PCM) in a WAV file.
 *
 * Why: a test of how a large media file is served needs one that a browser really plays, and whose length in seconds
 *      follows from its size in bytes, so the test knows which byte belongs to which moment. The WAV format gives
 *      both with a short header, so no large file lies in the repository and no encoder is needed.
 * Spec: H5P-004
 * Invariants:
 *   - Every second of sound is `WAV_BYTES_PER_SECOND` bytes, so a place in the file is a moment of the sound.
 *   - Two channels of 16-bit samples, 192,000 per second: a high rate, which keeps a large file short in time.
 * Collaborators: none; `wav` is one of the types in CONTENT_WHITELIST (../../src/h5p/H5pConfigFactory.ts), and the
 *   file address sends it as `audio/wav` (../../src/security/ContentFileHeaders.ts).
 * Tests: used by apps/server/test/http/pausedMedia.browser.int.test.ts
 */

const CHANNELS = 2;
const SAMPLES_PER_SECOND = 192_000;
const BYTES_PER_SAMPLE = 2;
const HEADER_BYTES = 44;
/** The WAV format's number for samples that are not compressed. */
const PCM = 1;

/** How many bytes one second of the sound takes. */
export const WAV_BYTES_PER_SECOND = CHANNELS * SAMPLES_PER_SECOND * BYTES_PER_SAMPLE;

/**
 * Makes a WAV file of silence.
 * @param seconds - How long it plays, in whole seconds.
 * @returns The file's bytes: the header, then `seconds` times `WAV_BYTES_PER_SECOND` bytes of samples.
 */
export function silentWav(seconds: number): Buffer {
  const samples = seconds * WAV_BYTES_PER_SECOND;
  const file = Buffer.alloc(HEADER_BYTES + samples);
  const blockBytes = CHANNELS * BYTES_PER_SAMPLE;
  file.write('RIFF', 0, 'latin1');
  file.writeUInt32LE(file.length - 8, 4);
  file.write('WAVEfmt ', 8, 'latin1');
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(PCM, 20);
  file.writeUInt16LE(CHANNELS, 22);
  file.writeUInt32LE(SAMPLES_PER_SECOND, 24);
  file.writeUInt32LE(WAV_BYTES_PER_SECOND, 28);
  file.writeUInt16LE(blockBytes, 32);
  file.writeUInt16LE(BYTES_PER_SAMPLE * 8, 34);
  file.write('data', 36, 'latin1');
  file.writeUInt32LE(samples, 40);
  return file;
}
