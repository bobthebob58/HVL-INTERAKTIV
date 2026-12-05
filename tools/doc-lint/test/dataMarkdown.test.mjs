/**
 * Tests of the table of Markdown that code reads: which Markdown files are data and which are documents, and that
 * the text the proof compares for a portfolio template holds everything the server's template loader reads.
 *
 * Spec: DOC-016
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { cleanMappeTemplate } from '../../../apps/server/src/learningDesign/content/mappeTemplateSource.ts';
import { GUIDES_FOR_PEOPLE, dataMarkdownView, markdownRole } from '../lib/dataMarkdown.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const TEMPLATE = 'content/mappe/template.nn.md';

/** Every comment's text replaced by x, its line breaks kept: a reworded note of the same shape. */
const reworded = (text) =>
  text.replace(/<!--[\s\S]*?-->/g, (comment) => `<!--${comment.slice(4, -3).replace(/[^\n]/g, 'x')}-->`);

describe('[DOC-016] the table of Markdown that code reads', () => {
  it('[DOC-016] Markdown under content/ and in a fixtures folder is data, unless it is a guide the server does not load', () => {
    // Act
    const roles = Object.fromEntries(
      [
        TEMPLATE,
        'content/laeringsdesign/guide.en.md',
        'content/laeringsdesign/patterns/fa-video/notes.md',
        'apps/server/test/fixtures/content/README.md',
        'tools/x/test/fixtures/sample.md',
        'content/mappe/README.md',
        'apps/server/test/fixtures/README.md',
        'docs/ops/runbook.md',
        'README.md',
      ].map((path) => [path, markdownRole(path)]),
    );
    // Assert
    expect(roles).toEqual({
      [TEMPLATE]: 'data',
      'content/laeringsdesign/guide.en.md': 'data',
      'content/laeringsdesign/patterns/fa-video/notes.md': 'data',
      'apps/server/test/fixtures/content/README.md': 'data',
      'tools/x/test/fixtures/sample.md': 'data',
      'content/mappe/README.md': 'document',
      'apps/server/test/fixtures/README.md': 'document',
      'docs/ops/runbook.md': 'document',
      'README.md': 'document',
    });
  });

  it('[DOC-016] every guide for people on the table is a file of this repository', () => {
    expect([...GUIDES_FOR_PEOPLE].filter((path) => !existsSync(`${ROOT}${path}`))).toEqual([]);
  });

  it.each([
    [
      'a note reworded with its lines',
      '# T\n<!-- one\n two -->\nText.\n',
      '# T\n<!-- uno\n dos -->\nText.\n',
      true,
    ],
    ['a note with one line more', '# T\n<!-- one -->\nText.\n', '# T\n<!-- one\n -->\nText.\n', false],
    [
      'a note opened in the front matter',
      '---\nx: <!--\n---\nOne --> end\n',
      '---\nx: <!--\n---\nTwo --> end\n',
      false,
    ],
    [
      'text after a note that is never closed',
      'Text\n<!-- open\nmore one\n',
      'Text\n<!-- open\nmore two\n',
      false,
    ],
    ['a value in the front matter', '---\nlimit: 1\n---\n# T\n', '---\nlimit: 2\n---\n# T\n', false],
    ['a byte order mark', '# T\n', '\uFEFF# T\n', false],
  ])(
    '[DOC-016] a portfolio template, %s: the views agree with what the loader reads',
    (_, before, after, same) => {
      // Act
      const views = [before, after].map((text) => dataMarkdownView(TEMPLATE, text));
      // Assert: equal views only when the change is to a note, and then the loader reads the same
      expect(views[0] === views[1]).toBe(same);
      if (same) expect(cleanMappeTemplate(after)).toEqual(cleanMappeTemplate(before));
    },
  );

  it('[DOC-016] every note of the real portfolio templates can be reworded with its lines kept', () => {
    for (const language of ['nn', 'nb', 'en']) {
      const path = `content/mappe/template.${language}.md`;
      const text = readFileSync(`${ROOT}${path}`, 'utf8');
      expect(dataMarkdownView(path, reworded(text))).toBe(dataMarkdownView(path, text));
      expect(cleanMappeTemplate(reworded(text))).toEqual(cleanMappeTemplate(text));
    }
  });

  it('[DOC-016] any change to a guide is seen, a note included, because its reader refuses HTML', () => {
    const guide = 'content/laeringsdesign/guide.nn.md';
    expect(dataMarkdownView(guide, '<!-- a -->\n# G\n')).not.toBe(
      dataMarkdownView(guide, '<!-- b -->\n# G\n'),
    );
  });
});
