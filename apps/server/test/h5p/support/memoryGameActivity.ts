/**
 * memoryGameActivity — a published «Kolonne» that holds one «Minnespel» (H5P.MemoryGame 1.3) with two pairs, saved
 * through the editor's own save as a teacher's would be, and filled with the libraries' Nynorsk defaults.
 *
 * Why: D-204 offers Memory Game inside a «Kolonne». The browser test and the accessibility file play the same game,
 *      so both read it from here. Saving through the editor also shows that the save accepts the piece.
 * Spec: H5P-002
 * Invariants:
 *   - Memory Game comes from the «Kolonne» seed package (the register's seed addition, D-204), so nothing here
 *     installs it.
 *   - The two pictures differ in colour only and are written here, so the repository holds no new binary file.
 *   - The piece has a UUID as its sub-content ID, as the editor gives it.
 * Collaborators: tools/h5p-libraries/semanticDefaults.mjs, ../../support/sniffFixtures.ts (`pngChunk`).
 * Tests: apps/server/test/h5p/memoryGame.browser.int.test.ts, apps/server/a11y/memoryGame.a11y.test.ts
 */
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { deflateSync } from 'node:zlib';
import type { IContentMetadata, IUser } from '@lumieducation/h5p-server';
import type { H5pRuntime } from '../../../src/h5p/createH5pRuntime.js';
import type { Database } from '../../../src/infra/prismaClient.js';
import { REAL_PACKAGES_DIR } from '../../support/realPackages.js';
import { pngChunk } from '../../support/sniffFixtures.js';

const LIBRARIES_DIR = resolve(REAL_PACKAGES_DIR, '..', 'libraries');
const DEFAULTS_MODULE = new URL('../../../../../tools/h5p-libraries/semanticDefaults.mjs', import.meta.url);
const COLUMN = 'H5P.Column 1.22';
const SIDE = 240;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** The game's title, as the «Kolonne» and the piece carry it. */
export const MEMORY_GAME_TITLE = 'Finn para';

/** The cards' pictures: file name, colour and the text a screen reader reads for it. */
const PICTURES = [
  { file: 'images/blaa.png', rgb: [0, 67, 87], alt: 'Blå firkant' },
  { file: 'images/groen.png', rgb: [0, 112, 60], alt: 'Grøn firkant' },
] as const;

/** A square PNG of one colour, `SIDE` px wide. */
function squarePng(rgb: readonly [number, number, number]): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIDE, 0);
  header.writeUInt32BE(SIDE, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(SIDE * 3).fill(Buffer.from(rgb))]);
  const pixels = deflateSync(Buffer.concat(Array.from({ length: SIDE }, () => row)));
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', header),
    pngChunk('IDAT', pixels),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/** The testbed parts the activity needs; both the HTTP and the app testbed have them. */
export interface ActivityTestbed {
  readonly runtime: H5pRuntime;
  readonly db: Database;
}

/**
 * Saves and publishes the «Kolonne» with its «Minnespel», as `user`.
 * @param tb - The testbed of the running server.
 * @param user - The teacher who owns the activity.
 * @returns The activity's ID.
 */
export async function memoryGameActivity(tb: ActivityTestbed, user: IUser): Promise<string> {
  const { libraryDefaults, withDefaults } = (await import(DEFAULTS_MODULE.href)) as {
    libraryDefaults: (dir: string) => object;
    withDefaults: (params: object, defaults: (library: string) => object, library: string) => object;
  };
  const defaults = (name: string) => libraryDefaults(join(LIBRARIES_DIR, name.replace(' ', '-')));
  const cards = PICTURES.map(({ file, alt }) => ({
    image: { path: file, mime: 'image/png', width: SIDE, height: SIDE },
    imageAlt: alt,
  }));
  const piece = {
    library: 'H5P.MemoryGame 1.3',
    subContentId: randomUUID(),
    metadata: { title: MEMORY_GAME_TITLE, license: 'U' },
    params: { cards },
  };
  const params = withDefaults({ content: [{ content: piece }] }, defaults, COLUMN);
  const metadata = { title: MEMORY_GAME_TITLE, license: 'U', defaultLanguage: 'nn' } as IContentMetadata;
  const { editor } = tb.runtime;
  // WHY: the pictures are files of the activity, so the activity exists before they are stored and used.
  const id = await editor.saveOrUpdateContent(undefined, { content: [] }, metadata, COLUMN, user);
  for (const { file, rgb } of PICTURES)
    await editor.contentStorage.addFile(id, file, Readable.from([squarePng(rgb)]), user);
  await editor.saveOrUpdateContent(id, params, metadata, COLUMN, user);
  await tb.db.h5PContent.update({ where: { id }, data: { status: 'published', visibility: 'organisation' } });
  return id;
}
