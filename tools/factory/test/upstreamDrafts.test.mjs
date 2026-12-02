/**
 * Tests that the weekly facts count the upstream drafts not yet filed (D-185, D-112): each draft is a row of a table
 * in docs/upstream/README.md with a link to its file, and the owner marks a filed one «Filed» with its address.
 *
 * Spec: NFR-009
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { draftFacts } from '../upstreamDrafts.mjs';

const README = [
  '## Security reports: not in this folder',
  '',
  '| Draft (held privately) | Recipient | Status |',
  '|---|---|---|',
  '| Security report on something | Someone | Needs the owner’s check: the contact |',
  '',
  '| Draft | What it asks | Status |',
  '|---|---|---|',
  '| [a.md](a.md) | A release | Ready (the owner fills in two brackets) |',
  "| [b.md](b.md) | A backport | Needs the owner's check: only if declined |",
  '',
  '| Draft | Library and version | Barrier (WCAG 2.2) | Status |',
  '|---|---|---|---|',
  '| [c.md](h5p-accessibility/c.md) | H5P.Question 1.5.47 | A title (1.3.1) | Ready |',
  '| [d.md](h5p-accessibility/d.md) | H5P.Video 1.6.80 | A text (3.1.2) | Filed https://github.com/h5p/h5p-video/issues/1 |',
].join('\n');

describe('[NFR-009] the upstream drafts in the weekly facts', () => {
  it('[NFR-009] counts the drafts not yet filed, ready and waiting for the owner, and leaves the private table out', () => {
    // Act
    const facts = draftFacts(README);
    // Assert
    expect(facts).toEqual([
      {
        section: 'watch',
        topic: 'Upstream drafts',
        text: '3 upstream drafts are not filed yet: 2 ready, 1 waiting for your check (docs/upstream/README.md).',
      },
      { section: 'fine', topic: 'Upstream drafts', text: '1 upstream draft is filed.' },
    ]);
  });

  it('[NFR-009] with every draft filed, nothing is to watch', () => {
    // Act
    const facts = draftFacts(
      README.replace(/\| (Ready|Needs the owner's check)[^|]*\|$/gm, '| Filed https://example.org/1 |'),
    );
    // Assert
    expect(facts).toEqual([
      { section: 'fine', topic: 'Upstream drafts', text: '4 upstream drafts are filed.' },
    ]);
  });

  it('[NFR-009] a list with no draft rows is to watch, never «fine»', () => {
    // Act and assert
    expect(draftFacts('# Upstream reports\n\n| Draft | Status |\n|---|---|\n| a.md | Ready |\n')).toEqual([
      {
        section: 'watch',
        topic: 'Upstream drafts',
        text: 'No draft could be read in docs/upstream/README.md; has its table changed?',
      },
    ]);
  });

  it('[NFR-009] the committed list has drafts not yet filed', () => {
    // Arrange
    const text = readFileSync(new URL('../../../docs/upstream/README.md', import.meta.url), 'utf8');
    const linked = text.split('\n').filter((line) => /^\| \[[^\]]+\]\([^)]+\.md\)/.test(line)).length;
    // Act
    const [first] = draftFacts(text);
    // Assert
    expect(first.section).toBe('watch');
    expect(first.text).toMatch(new RegExp(`^${linked} upstream drafts are not filed yet`));
  });
});
