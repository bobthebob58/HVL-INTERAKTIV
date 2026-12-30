/**
 * Unit tests of titles on their way to the player: the `&quot;` Lumi writes in a title becomes `”` and a stored `&amp;`
 * with no letter, digit, underscore or `#` after it becomes `&`, in the activity's own metadata and in every piece's,
 * and nothing else in the model changes.
 *
 * Spec: SEC-008, H5P-004
 */
import type { IPlayerModel } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { attributeSafeAlt } from '../../../src/h5p/semantics/rightsOfUse.js';
import {
  showTypographicTitleQuotes,
  withTypographicTitleQuotes,
} from '../../../src/h5p/semantics/titleQuotes.js';

const QUOTED = 'Kari sa &quot;hei&quot;';
const SHOWN = 'Kari sa ”hei”';

const modelOf = (jsonContent: unknown, metadata: unknown = { title: 'Utan teikn' }): IPlayerModel =>
  ({
    contentId: 'c1',
    integration: { url: '/h5p', contents: { 'cid-c1': { jsonContent, metadata, url: 'x' } } },
  }) as unknown as IPlayerModel;
type Content = { jsonContent: string; metadata: Record<string, unknown> };
const contentOf = (model: IPlayerModel) =>
  (model.integration.contents as unknown as Record<string, Content>)['cid-c1']!;
const shownText = (jsonContent: string) =>
  contentOf(withTypographicTitleQuotes(modelOf(jsonContent))).jsonContent;

describe('[SEC-008] the quote in a title the player gets', () => {
  it('[SEC-008] the activity’s own title and its title for screen readers get the typographic quote', () => {
    // Arrange
    const others = { authors: [{ name: '&quot;' }], source: 'https://a.no/&quot;', licenseExtras: QUOTED };
    const model = modelOf('{}', { title: QUOTED, a11yTitle: QUOTED, ...others });
    // Act
    const shown = withTypographicTitleQuotes(model);
    // Assert: the two titles only, and the model handed in is as it was
    expect(contentOf(shown).metadata).toStrictEqual({ title: SHOWN, a11yTitle: SHOWN, ...others });
    expect(shown.integration).toMatchObject({ url: '/h5p', contents: { 'cid-c1': { url: 'x' } } });
    expect(contentOf(model).metadata.title).toBe(QUOTED);
  });

  it('[SEC-008] every piece’s title gets it at any depth, and no other text does', () => {
    // Arrange: `title` outside a metadata object is a field of the content type, such as a question's heading
    const activity = (title: string) => ({
      title: QUOTED,
      question: '<p title=\\"&quot;\\">&quot;ja&quot;</p>',
      answers: ['&quot;', 'metadata'],
      chapters: [
        {
          params: {
            title: QUOTED,
            media: { metadata: { title, a11yTitle: title, licenseExtras: QUOTED }, params: { alt: QUOTED } },
          },
          metadata: { title, license: 'U' },
        },
      ],
      image: { path: 'a%22.png', copyright: { title: QUOTED } },
    });
    // Act
    const shown = shownText(JSON.stringify(activity(QUOTED)));
    // Assert: the same text, key for key, but for the pieces' titles
    expect(shown).toBe(JSON.stringify(activity(SHOWN)));
  });

  it('[SEC-008] every other escape in a title stays as Lumi made it', () => {
    const title = '&lt;b&gt; & &amp;quot; &#39; &#34; \' " &quot';
    const params = JSON.stringify({ piece: { metadata: { title: `${title} &quot;` } } });
    expect(contentOf(withTypographicTitleQuotes(modelOf('{}', { title }))).metadata.title).toBe(title);
    expect(JSON.parse(shownText(params))).toEqual({ piece: { metadata: { title: `${title} ”` } } });
  });

  it.each([
    [
      'between words, before a sign and at the end',
      'Fag &amp; praksis &amp;&amp; (&amp;) &amp;',
      'Fag & praksis && (&) &',
    ],
    ['beside a quote', '&quot;a&quot;&amp;&quot;b&quot;', '”a”&”b”'],
    [
      'before a letter, a digit, an underscore or a number sign',
      'R&amp;D Fag&amp;region Lyd&amp;notar &amp;lt;b&amp;gt; &amp;LTb &amp;#60 &amp;#x3C; &amp;amp;lt; &amp;1 &amp;_',
      undefined,
    ],
    ['before a letter that begins no name', '&amp;øving', '&øving'],
  ])('[SEC-008] an ampersand %s: `&` only where it stands alone', (_where, title, shown) => {
    const params = JSON.stringify({ piece: { metadata: { title } } });
    expect(contentOf(withTypographicTitleQuotes(modelOf('{}', { title }))).metadata.title).toBe(
      shown ?? title,
    );
    expect(JSON.parse(shownText(params))).toEqual({ piece: { metadata: { title: shown ?? title } } });
  });

  it.each([
    ['no such character', '{ "chapters": [ {"metadata":{"title":"Ein"}} ] }'],
    ['the character outside titles only', '{ "text": "&quot;", "metadata": {"title":"Ein"} }'],
    [
      'a title and a metadata value of another shape',
      '{ "metadata": "&quot;", "a": {"metadata":{"title":[]}} }',
    ],
  ])('[H5P-004] parameters with %s keep their exact text', (_what, text) => {
    expect(shownText(text)).toBe(text);
  });

  it('[H5P-004] a model without content, or with content of another shape, is handed on', () => {
    const bare = { contentId: 'c1' } as unknown as IPlayerModel;
    expect(withTypographicTitleQuotes(bare)).toBe(bare);
    expect(contentOf(withTypographicTitleQuotes(modelOf(undefined, null)))).toEqual({
      jsonContent: undefined,
      metadata: null,
      url: 'x',
    });
  });

  it('[SEC-008] the character is the one an alternative text gets', () => {
    expect(contentOf(withTypographicTitleQuotes(modelOf('{}', { title: '&quot;' }))).metadata.title).toBe(
      attributeSafeAlt('"'),
    );
  });

  it('[SEC-008] once installed, every render gives such a model and passes its arguments on', async () => {
    // Arrange
    const asked: unknown[][] = [];
    const player = {
      render: (...args: unknown[]) => {
        asked.push(args);
        return Promise.resolve(modelOf('{}', { title: QUOTED }));
      },
    };
    // Act
    showTypographicTitleQuotes(player as never);
    const model = (await player.render('c1', 'user', 'nn', { showFrame: true })) as IPlayerModel;
    // Assert
    expect(contentOf(model).metadata.title).toBe(SHOWN);
    expect(asked).toEqual([['c1', 'user', 'nn', { showFrame: true }]]);
  });
});
