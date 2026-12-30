/**
 * Integration tests of titles on the player page, through the real routes: what the page carries for a title with
 * a quote, an ampersand, a less-than sign and an apostrophe, in the activity's own metadata and in a piece's; that
 * the stored row stays as it is; and that the editor gets the stored title.
 *
 * Spec: SEC-008, H5P-004
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { integrationFromPage } from '../support/playerIntegration.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';

/** A title as an author means it. */
const MEANT = `Kart & "by" < 5 på 'øya'`;
/** What a save stores of it: plain text, with `&` and `<` escaped. */
const STORED = `Kart &amp; "by" &lt; 5 på 'øya'`;
/** What the player gets of the stored form. */
const SHOWN = `Kart & ”by” &lt; 5 på 'øya'`;
/** The question is no title, so its quotes stay. */
const QUESTION = 'Kva tyder "by" og &quot;øy&quot;?';

interface Titled {
  readonly metadata: { title: string; a11yTitle: string };
}
type Questions = { questions: (Titled & { params: { question: string } })[] };

describeWithServices('[SEC-008] titles on the player page', () => {
  let tb: HttpTestbed;
  let author: TestActor;
  let learner: TestActor;
  beforeAll(async () => {
    tb = await openHttpTestbed();
    author = await tb.actor('author');
    learner = await tb.actor('learner');
  }, 60_000);
  afterAll(() => tb.close());

  const titled = (title: string) => ({ title, a11yTitle: title, license: 'U' });
  const paramsWith = (title: string) => ({
    questions: [
      {
        library: 'H5P.MultiChoice 1.16',
        params: { question: QUESTION, answers: ['"by"'] },
        subContentId: randomUUID(),
        metadata: { ...titled(title), contentType: 'Multiple Choice' },
      },
    ],
  });
  const row = (id: string) => tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
  const played = async (id: string) => {
    const res = await requestAs(tb.app, learner, 'get', `/h5p/play/${id}`);
    expect(res.status, res.text).toBe(200);
    const page = integrationFromPage<{ contents: Record<string, Titled & { jsonContent: string }> }>(
      res.text,
    );
    const content = page!.contents[`cid-${id}`]!;
    return { metadata: content.metadata, params: JSON.parse(content.jsonContent) as Questions };
  };
  const saved = (title: string) =>
    tb.activity(author, {
      published: true,
      library: 'H5P.QuestionSet 1.21',
      metadata: titled(title),
      params: paramsWith(title),
    });

  it('[SEC-008] a saved title: the quote is typographic, `&` is a plain sign, and the others are as they are stored', async () => {
    // Arrange: H5P's editor sends a typed `<` as `&lt;`
    const id = await saved(MEANT.replaceAll('<', '&lt;'));
    const before = await row(id);
    // Act
    const page = await played(id);
    // Assert
    expect(before.metadata).toMatchObject({ title: STORED, a11yTitle: STORED });
    expect((before.params as unknown as Questions).questions[0]?.metadata).toMatchObject({ title: STORED });
    expect(page.metadata).toMatchObject({ title: SHOWN, a11yTitle: SHOWN });
    expect(page.params.questions[0]?.metadata).toMatchObject({ title: SHOWN, a11yTitle: SHOWN });
    expect(await row(id)).toEqual(before);
  });

  it('[SEC-008] a title written to the row past every save: `<` is escaped too, and `&` stays bare', async () => {
    // Arrange
    const id = await saved('Tittel');
    const data = { metadata: { ...((await row(id)).metadata as object), ...titled(MEANT) } };
    await tb.db.h5PContent.update({ where: { id }, data: { ...data, params: paramsWith(MEANT) } });
    // Act
    const page = await played(id);
    // Assert
    const shown = { title: `Kart & ”by” &lt; 5 på 'øya'`, a11yTitle: `Kart & ”by” &lt; 5 på 'øya'` };
    expect(page.metadata).toMatchObject(shown);
    expect(page.params.questions[0]?.metadata).toMatchObject(shown);
  });

  it('[H5P-004] text that is no title keeps the quotes it is stored with', async () => {
    const id = await saved('Seier "ja"');
    const stored = (await row(id)).params as unknown as Questions;
    const { params } = await played(id);
    expect(stored.questions[0]?.params.question).toContain('"by"');
    expect(params.questions[0]?.params).toEqual(stored.questions[0]?.params);
  });

  it('[SEC-008] the editor gets the stored title, with a straight quote', async () => {
    // Arrange
    const id = await saved(MEANT.replaceAll('<', '&lt;'));
    // Act
    const res = await requestAs(tb.app, author, 'get', `/h5p/params/${id}`);
    // Assert: in the form H5P's editor writes a title into its fields (`"` as `&quot;`, `'` as `&#039;`)
    expect(res.status, res.text).toBe(200);
    const { metadata, params } = (res.body as { params: Titled & { params: Questions } }).params;
    const inForm = STORED.replaceAll('"', '&quot;').replaceAll("'", '&#039;');
    expect(metadata).toMatchObject({ title: inForm, a11yTitle: inForm });
    expect(params.questions[0]?.metadata).toMatchObject({ title: inForm, a11yTitle: inForm });
  });
});
