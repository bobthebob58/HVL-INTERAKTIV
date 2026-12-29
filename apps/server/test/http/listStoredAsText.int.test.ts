/**
 * Integration test of a stored activity in which a list is stored as text. No save writes that shape (it is refused
 * with 400 `hvl:invalid-params`, ./contentInput.int.test.ts), so the row is written directly. It pins which requests
 * the installed Lumi refuses itself, beside the ones the service's own walk refuses: such a row can be neither opened,
 * played nor downloaded, nor saved over.
 *
 * Spec: H5P-004, SEC-008
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import { MULTI_CHOICE } from '../support/tenTypeLibraries.js';

describeWithServices('[SEC-008] a list stored as text', () => {
  let tb: HttpTestbed;
  let author: TestActor;
  beforeAll(async () => {
    tb = await openHttpTestbed([MULTI_CHOICE]);
    author = await tb.actor('author');
  }, 60_000);
  afterAll(() => tb?.close());

  it('[SEC-008][H5P-004] upstream pin: opened, played, downloaded and saved over, the activity is a 400, and the row stays', async () => {
    // Arrange
    const id = await tb.activity(author, { published: true });
    const params = { question: 'Kva?', answers: 'Ja' };
    await tb.db.h5PContent.update({ where: { id }, data: { params } });
    const corrected = {
      library: 'H5P.MultiChoice 1.16',
      params: { params: { question: 'Kva?', answers: ['Ja'] }, metadata: { title: 'Retta', license: 'U' } },
    };
    // Act
    const answers = {
      opened: await requestAs(tb.app, author, 'get', `/h5p/params/${id}`),
      played: await requestAs(tb.app, author, 'get', `/h5p/play/${id}`),
      downloaded: await requestAs(tb.app, author, 'get', `/h5p/download/${id}`),
      saved: await requestAs(tb.app, author, 'put', `/h5p/content/${id}`).send(corrected),
    };
    // Assert
    // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.23/packages/h5p-server/src/ContentScanner.ts
    // refuses a list that is no list, also in the stored version, which a save reads to find the files it drops.
    // Rewrite this test when the installed Lumi answers differently.
    const told = Object.entries(answers).map(([what, { status, body }]) => [
      what,
      status,
      (body as { errorCode?: string }).errorCode,
    ]);
    expect(told).toEqual([
      ['opened', 400, 'hvl:invalid-params'],
      ['played', 400, 'hvl:invalid-params'],
      ['downloaded', 400, 'invalid-content-list'],
      ['saved', 400, 'invalid-content-list'],
    ]);
    const row = await tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
    expect(row.params).toEqual(params);
  });
});
