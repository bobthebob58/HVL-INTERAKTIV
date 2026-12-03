/**
 * Integration tests of the request H5P's editor sends after a package upload (`ajax?action=filter`): the uploaded
 * content comes back as multipart form data to be fitted to the installed type, and the form opens only when that
 * request is answered (D-195). The answer is the fitted content in the editor's form (D-124); content past the
 * limits for one activity, content of the wrong shape, a second field, a file or another field name is refused;
 * a learner is refused. What the answer holds is tested in ../h5p/uploadedContentFit.test.ts.
 *
 * Spec: SEC-003, SEC-005, SEC-008, H5P-006
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CONTENT_LIMITS } from '../../src/h5p/semantics/contentBudget.js';
import { buildH5pPackage, removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import { MULTI_CHOICE } from '../support/tenTypeLibraries.js';

const LIBRARY = 'H5P.MultiChoice 1.16';
const PARAMS = { question: 'Importert?', answers: ['Ja'] };
const metadata = { title: 'Celler', license: 'U' };
const FILTER = '/h5p/ajax?action=filter';

describeWithServices('[SEC-003] the editor’s request to fit an uploaded package’s content', () => {
  let tb: HttpTestbed;
  let author: TestActor;
  beforeAll(async () => {
    tb = await openHttpTestbed();
    author = await tb.actor('author');
  }, 60_000);
  afterAll(async () => {
    removeBuiltPackages();
    await tb.close();
  });

  /** The request as h5peditor-selector-hub.js `filterParameters` sends it: one form-data field holding JSON. */
  const fit = (who: TestActor, params: object) =>
    requestAs(tb.app, who, 'post', FILTER).field(
      'libraryParameters',
      JSON.stringify({ library: LIBRARY, params, metadata }),
    );

  it('[SEC-003] what an upload answered is fitted when the editor sends it back as form data, so the form can open', async () => {
    // Arrange: the editor's first request, the upload itself
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params: PARAMS });
    const upload = await requestAs(tb.app, author, 'post', '/h5p/ajax?action=library-upload').attach(
      'h5p',
      path,
    );
    const uploaded = (upload.body as { data: { content: object } }).data.content;
    // Act: its second request, with a setting the installed type does not know
    const res = await fit(author, { ...uploaded, unknown: 'x' });
    // Assert
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { library: LIBRARY, params: PARAMS } });
    expect((res.body as { data: { params: object } }).data.params).not.toHaveProperty('unknown');
  });

  it('[SEC-008] the answer is in the editor’s form, like the upload’s own: a quotation mark in a text field stays escaped', async () => {
    // Arrange: a package whose text holds quotation marks and markup
    const params = { question: 'Kva er "ei celle"? <img src=x onerror=alert(1)>', answers: ["Det er 'ho'"] };
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params });
    const upload = await requestAs(tb.app, author, 'post', '/h5p/ajax?action=library-upload').attach(
      'h5p',
      path,
    );
    const uploaded = (upload.body as { data: { content: typeof params; h5p: object } }).data;
    // Act: the editor sends back what it was handed
    const res = await requestAs(tb.app, author, 'post', FILTER).field(
      'libraryParameters',
      JSON.stringify({ library: LIBRARY, params: uploaded.content, metadata: uploaded.h5p }),
    );
    // Assert: unchanged, so the form writes the whole text into its field (D-124)
    const fitted = (res.body as { data: { params: typeof params; metadata: object } }).data;
    expect(uploaded.content.question).toContain('&quot;ei celle&quot;');
    expect(uploaded.content.question).not.toContain('<img');
    expect(fitted.params).toEqual(uploaded.content);
    expect(fitted.metadata).toEqual(uploaded.h5p);
  });

  it('[SEC-005] content past a limit for one activity is refused, in form data too', async () => {
    const tooLong = 'a'.repeat(CONTENT_LIMITS.textLength + 1);
    const res = await fit(author, { question: tooLong });
    expect(res.body).toMatchObject({ errorCode: 'hvl:content-too-large', httpStatusCode: 400 });
  });

  it('[SEC-005] content of the wrong shape is 400, not a server fault: wrong JSON types, no JSON, a list for the content', async () => {
    // Arrange
    const send = (libraryParameters: string) =>
      requestAs(tb.app, author, 'post', FILTER).field('libraryParameters', libraryParameters);
    // Act
    const wrongTypes = await fit(author, { answers: {} });
    const shapes = [
      await send('{"library":'),
      await send(JSON.stringify({ library: LIBRARY, params: [], metadata })),
      await send(JSON.stringify({ library: LIBRARY, params: PARAMS })),
      await send(JSON.stringify({ library: 7, params: PARAMS, metadata })),
    ];
    // Assert
    expect(wrongTypes.body).toMatchObject({ errorCode: 'hvl:invalid-params', httpStatusCode: 400 });
    expect(shapes.map((res) => res.status)).toEqual([400, 400, 400, 400]);
  });

  it('[SEC-005] the request carries the one field and nothing else: a second field, a file or another name is 400', async () => {
    // Arrange
    const field = JSON.stringify({ library: LIBRARY, params: PARAMS, metadata });
    const post = () => requestAs(tb.app, author, 'post', FILTER);
    // Act
    const refused = [
      await post().field('libraryParameters', field).field('more', 'x'),
      await post().field('libraryParameters', field).attach('file', Buffer.from('x'), 'a.txt'),
      await post().field('other', field),
      await post().field('more', 'x').field('libraryParameters', field),
    ];
    // Assert
    expect(refused.map((res) => res.status)).toEqual([400, 400, 400, 400]);
  });

  it('[H5P-006] a learner’s request is refused', async () => {
    const learner = await tb.actor('learner');
    expect((await fit(learner, PARAMS)).status).toBe(403);
  });
});
