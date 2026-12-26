/**
 * filesOriginFixtures — an activity with an image and a scripted SVG stored as they are, a fresh upload, signed URLs
 * for every kind of grant, and requests addressed to the files origin or the app origin of an app test bed.
 *
 * Why: the `SEC-004` tests need a file no upload check ever saw. An SVG is refused on both upload paths,
 *      D-155, so a crafted one in storage stands for a file stored before both upload paths refused SVGs,
 *      or one that got past the checks; it must be inert because of how it is served. The tests also need
 *      to say which origin a request is for. Node does not resolve `files.localhost`, so a request names
 *      the files host in its `Host` header (D-110).
 * Spec: SEC-004
 * Invariants:
 *   - Files are written through the content storage (`addFile`), so they are registered files of the activity, as
 *     an editor save or a package import leaves them; the SVG is stored without passing any upload check.
 *   - The SVG's inline script and its `onload` handler each write `hvli-svg-script-ran` to the console and mark the
 *     root element with `data-hvli-script-ran`, so a browser test sees if either ever runs: the mark is there or
 *     not once the document has loaded, whatever the timing of console messages.
 * Collaborators: ./appTestbed.ts, ./uploadFixtures.ts (`PNG_1X1`, `rawBody`), ../../src/config/filesOrigin.ts.
 * Tests: used by apps/server/test/http/filesOrigin.int.test.ts, apps/server/test/http/editorFiles.int.test.ts,
 *   apps/server/e2e/filesOrigin.e2e.test.ts, apps/server/e2e/support/filesOriginPages.ts and ./leavingReaders.ts.
 */
import type { ReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import type { IUser } from '@lumieducation/h5p-server';
import request from 'supertest';
import { filesOriginOf } from '../../src/config/filesOrigin.js';
import type { ContentFileGrants } from '../../src/h5p/contentFileGrants.js';
import type { AppTestbed } from './appTestbed.js';
import { PNG_1X1, rawBody } from './uploadFixtures.js';

/** What the SVG's script and handler print, if they ever run. */
export const SVG_SCRIPT_MARKER = 'hvli-svg-script-ran';

/** The attribute the SVG's script and handler set on the root element, if they ever run. */
export const SVG_SCRIPT_MARK = 'data-hvli-script-ran';

const RAN = `document.documentElement.setAttribute('${SVG_SCRIPT_MARK}','1');console.log('${SVG_SCRIPT_MARKER}')`;

/** An SVG with an inline script and an event handler, as no upload path would accept it (SEC-001). */
export const SCRIPTED_SVG = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" onload="${RAN}">` +
    `<script>${RAN}</script><rect width="40" height="40" fill="#004357"/></svg>`,
);

/** The registered file names the fixtures store. */
export const STORED = { image: 'images/bilde.png', svg: 'images/teikning.svg' } as const;

/**
 * Stores the PNG and the scripted SVG as registered files of an activity.
 * @param tb - The app test bed.
 * @param contentId - The activity.
 */
export async function storeUserFiles(tb: AppTestbed, contentId: string): Promise<void> {
  const storage = tb.runtime.editor.contentManager.contentStorage;
  await storage.addFile(contentId, STORED.image, Readable.from([PNG_1X1]));
  await storage.addFile(contentId, STORED.svg, Readable.from([SCRIPTED_SVG]));
}

/** The name the fresh upload is stored under. */
export const UPLOADED = 'images/fersk.png';

/**
 * Stores the PNG as a fresh upload of an account, as the editor's upload route leaves one.
 * @param tb - The app test bed.
 * @param ownerId - The account that owns the upload.
 */
export async function storeUpload(tb: AppTestbed, ownerId: string): Promise<void> {
  const owner: IUser = { id: ownerId, name: '', email: '', type: 'local' };
  const keepUntil = new Date(Date.now() + 3_600_000);
  // WHY: Lumi's type asks for a file's stream; the storage reads any stream.
  const bytes = Readable.from([PNG_1X1]) as unknown as ReadStream;
  await tb.runtime.editor.temporaryStorage.saveFile(UPLOADED, bytes, owner, keepUntil);
}

/**
 * A signed file path, as a player or editor page would carry it.
 * @param grants - The grants of the kind wanted (`fileGrants`, `editorFileGrants` or `uploadGrants`).
 * @param mount - `/h5p/files` (the player's), `/h5p/editor-files` (the editor's) or `/h5p/uploads` (fresh uploads).
 * @param contentId - The activity the grant is for; for an upload, the account that owns it.
 * @param file - The file name to ask for, which may belong to another activity.
 * @param inPath - The activity (or account) named in the path; defaults to `contentId`.
 * @param at - When the grant is issued; the past gives an expired grant.
 * @returns The path, without an origin.
 */
export const signedPath = (
  grants: ContentFileGrants,
  mount: '/h5p/files' | '/h5p/editor-files' | '/h5p/uploads',
  contentId: string,
  file: string,
  inPath = contentId,
  at = new Date(),
): string => `${mount}/${grants.issueGrant(contentId, at)}/${inPath}/${file}`;

/**
 * The `Host` header of the files origin, e.g. `files.localhost:<port>`.
 * @param tb - The app test bed.
 * @returns The host and port.
 */
export const filesHost = (tb: AppTestbed): string => new URL(filesOriginOf(tb.env)).host;

/**
 * A GET to the files origin of the test bed's app, with the raw body kept.
 * @param tb - The app test bed.
 * @param path - The path.
 * @returns The supertest request, to which headers can still be added.
 */
export const onFilesOrigin = (tb: AppTestbed, path: string) =>
  request(tb.app).get(path).set('Host', filesHost(tb)).buffer(true).parse(rawBody);

/**
 * A GET to the app origin (supertest's own loopback address, never the files host), with the raw body kept.
 * @param tb - The app test bed.
 * @param path - The path.
 * @returns The supertest request.
 */
export const onAppOrigin = (tb: AppTestbed, path: string) =>
  request(tb.app).get(path).buffer(true).parse(rawBody);
