/**
 * Integration tests for the per-person limits on what an author sends (D-120): file uploads and package imports;
 * and for the size limit on an upload's text fields (D-143).
 *
 * Spec: SEC-005
 */
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { IMPORTS_PER_TEN_MINUTES, UPLOADS_PER_TEN_MINUTES } from '../../src/http/h5pRouteLimits.js';
import { MAX_UPLOAD_FIELD_BYTES } from '../../src/http/multipartUpload.js';
import { buildH5pPackage, removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import { MULTI_CHOICE } from '../support/tenTypeLibraries.js';
import { PNG_1X1, uploadEditorFile } from '../support/uploadFixtures.js';

const uploadFolders = () => readdirSync(tmpdir()).filter((name) => name.startsWith('hvli-upload-')).length;
/** The number of upload folders once the last request's own clean-up, which follows its answer, has run. */
const settledUploadFolders = async (expected: number): Promise<number> => {
  for (let tries = 0; tries < 100 && uploadFolders() !== expected; tries += 1) await delay(20);
  return uploadFolders();
};

describeWithServices('[SEC-005] per-person limits on uploads and imports', () => {
  let tb: HttpTestbed;
  beforeAll(async () => {
    tb = await openHttpTestbed();
  }, 60_000);
  afterAll(async () => {
    removeBuiltPackages();
    await tb.close();
  });

  it('[SEC-005] file uploads past an author’s limit are 429 with Retry-After and leave no folder; others go on', async () => {
    // Arrange
    const [author, colleague] = [await tb.actor('author'), await tb.actor('author')];
    const folders = uploadFolders();
    // Act
    const statuses = new Set<number>();
    for (let n = 0; n < UPLOADS_PER_TEN_MINUTES; n += 1) {
      statuses.add((await uploadEditorFile(tb.app, author, `bilde-${n}.png`, PNG_1X1)).status);
    }
    const past = await uploadEditorFile(tb.app, author, 'ein-for-mykje.png', PNG_1X1);
    const other = await uploadEditorFile(tb.app, colleague, 'bilde.png', PNG_1X1);
    // Assert
    expect(statuses).toEqual(new Set([200]));
    expect(past.status).toBe(429);
    expect(Number(past.headers['retry-after'])).toBeGreaterThan(0);
    expect(past.body).toMatchObject({ errorCode: 'hvl:rate-limited' });
    expect(other.status).toBe(200);
    expect(await settledUploadFolders(folders)).toBe(folders);
  }, 120_000);

  it('[SEC-005] an upload with a text field past the size limit is 400; the editor’s own upload is stored', async () => {
    // Arrange
    const author = await tb.actor('author');
    const upload = (field: object) =>
      request(tb.app)
        .post('/h5p/ajax?action=files')
        .set(...author.header)
        .field('field', JSON.stringify(field))
        .field('contentId', '0')
        .attach('file', PNG_1X1, 'bilde.png');
    // Act
    const stored = await upload({ name: 'media', type: 'image' });
    const refused = await upload({ name: 'media', type: 'image', label: 'x'.repeat(MAX_UPLOAD_FIELD_BYTES) });
    // Assert
    expect([stored.status, stored.body]).toMatchObject([200, { mime: 'image/png' }]);
    expect([refused.status, refused.body]).toMatchObject([400, { errorCode: 'error.badRequest' }]);
  });

  it('[SEC-005] package imports past an author’s limit are 429 with Retry-After; others go on', async () => {
    // Arrange
    const [author, colleague] = [await tb.actor('author'), await tb.actor('author')];
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params: { question: 'Kva?', answers: ['Ja'] } });
    const importAs = (who: TestActor) =>
      requestAs(tb.app, who, 'post', '/h5p/ajax?action=library-upload').attach('h5p', path);
    // Act
    const statuses = new Set<number>();
    for (let n = 0; n < IMPORTS_PER_TEN_MINUTES; n += 1) statuses.add((await importAs(author)).status);
    const past = await importAs(author);
    const other = await importAs(colleague);
    // Assert
    expect(statuses).toEqual(new Set([200]));
    expect(past.status).toBe(429);
    expect(Number(past.headers['retry-after'])).toBeGreaterThan(0);
    expect(other.status).toBe(200);
  }, 120_000);
});
