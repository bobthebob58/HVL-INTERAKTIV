/**
 * Tests that the weekly facts prove the pins (D-188): each pinned tag must still exist upstream and point at the
 * pinned commit, and each commit pin must still be on GitHub. What was asked is passed in, so no network is needed.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { pinFacts } from '../pinnedCommits.mjs';

const QUESTION = 'https://github.com/h5p/h5p-question';
const COLUMN = 'https://github.com/h5p/h5p-column';
const CORE = 'https://github.com/h5p/h5p-php-library';
const EDITOR = 'https://github.com/h5p/h5p-editor-php-library';
const [A, B, C, D, OTHER] = ['a', 'b', 'c', 'd', 'e'].map((letter) => letter.repeat(40));
const PINS = {
  tagged: [
    { label: 'H5P Core', repository: CORE, version: '1.28.0', commit: C },
    { label: 'OpenSSF Scorecard', repository: 'https://github.com/ossf/scorecard-action', version: 'v2.5.0' },
  ],
  editor: { label: 'H5P editor', repository: EDITOR, commit: D },
  libraries: [
    {
      machineName: 'H5P.Question',
      version: '1.5.47',
      repository: QUESTION,
      ref: 'refs/tags/1.5.47',
      commit: A,
    },
    {
      machineName: 'H5P.Question',
      version: '1.4.11',
      repository: QUESTION,
      ref: 'refs/tags/1.4.11',
      commit: B,
    },
    { machineName: 'H5P.Column', version: '1.18.6', repository: COLUMN, ref: 'HEAD', commit: B },
  ],
};
const asPinned = () => ({
  tagCommits: new Map([
    [
      QUESTION,
      new Map([
        ['1.5.47', A],
        ['1.4.11', B],
        ['1.5.48', OTHER],
      ]),
    ],
    [CORE, new Map([['1.28.0', C]])],
  ]),
  commits: new Map([
    [`${COLUMN} ${B}`, true],
    [`${EDITOR} ${D}`, true],
  ]),
});
const texts = (facts, section) => facts.filter((fact) => fact.section === section).map((fact) => fact.text);

describe('[NFR-009] the weekly facts prove the pins', () => {
  it('[NFR-009] pins that upstream still holds as pinned are one «fine» line, with their number', () => {
    // Act
    const facts = pinFacts(PINS, asPinned());
    // Assert
    expect(facts).toEqual([
      {
        section: 'fine',
        topic: 'Pinned versions',
        text: 'All 5 pinned tags and commits of H5P Core, the editor and the H5P libraries are still upstream as pinned.',
      },
    ]);
  });

  it('[NFR-009] a pinned tag that is gone needs a decision, and names the library and the tag', () => {
    // Arrange
    const asked = asPinned();
    asked.tagCommits.get(QUESTION).delete('1.4.11');
    asked.tagCommits.get(CORE).delete('1.28.0');
    // Act
    const facts = pinFacts(PINS, asked);
    // Assert
    expect(texts(facts, 'decide')).toEqual([
      '2 pinned tags are gone upstream: H5P Core 1.28.0, H5P.Question 1.4.11. A build without the saved copies would fail: choose a new pin (D-078, D-188).',
    ]);
    expect(texts(facts, 'fine')).toEqual([
      '3 pinned tags and commits of H5P Core, the editor and the H5P libraries are still upstream as pinned.',
    ]);
  });

  it('[NFR-009] a pinned tag that points at another commit needs a decision', () => {
    // Arrange
    const asked = asPinned();
    asked.tagCommits.get(QUESTION).set('1.5.47', OTHER);
    // Act
    const facts = pinFacts(PINS, asked);
    // Assert
    expect(texts(facts, 'decide')).toEqual([
      '1 pinned tag now points at another commit than the pin’s: H5P.Question 1.5.47. Find out why before a build trusts it (D-078, D-188).',
    ]);
  });

  it('[NFR-009] a pinned commit GitHub no longer has needs a decision; one not asked about is to watch', () => {
    // Arrange
    const gone = asPinned();
    gone.commits.set(`${COLUMN} ${B}`, false);
    const unread = asPinned();
    unread.commits.delete(`${EDITOR} ${D}`);
    unread.tagCommits.delete(QUESTION);
    // Act and assert
    expect(texts(pinFacts(PINS, gone), 'decide')).toEqual([
      '1 pinned commit is gone from GitHub: H5P.Column 1.18.6. A build without the saved copies would fail: choose a new pin (D-078, D-188).',
    ]);
    expect(texts(pinFacts(PINS, unread), 'watch')).toEqual([
      '3 pins could not be proven this week, since their sources were not read: H5P editor, H5P.Question 1.5.47, H5P.Question 1.4.11.',
    ]);
    expect(texts(pinFacts(PINS, unread), 'decide')).toEqual([]);
  });

  it('[NFR-009] H5P Core’s tag is never left out: when its commit cannot be read, it is «not proven»', () => {
    // Arrange: the fetch script's commit line could not be read, so the pin has the key and no value
    const pins = { ...PINS, tagged: [{ ...PINS.tagged[0], commit: undefined }, PINS.tagged[1]] };
    // Act
    const facts = pinFacts(pins, asPinned());
    // Assert
    expect(texts(facts, 'watch')).toEqual([
      '1 pin could not be proven this week, since their sources were not read: H5P Core 1.28.0.',
    ]);
    expect(texts(facts, 'fine')).toEqual([
      '4 pinned tags and commits of H5P Core, the editor and the H5P libraries are still upstream as pinned.',
    ]);
  });

  it('[NFR-009] at most ten pins are named in a line, and a pin without a commit is not compared', () => {
    // Arrange
    const libraries = Array.from({ length: 12 }, (_, i) => ({
      machineName: `H5P.L${i}`,
      version: '1.0.0',
      repository: QUESTION,
      ref: 'refs/tags/9.9.9',
      commit: A,
    }));
    // Act
    const facts = pinFacts({ tagged: PINS.tagged.slice(1), editor: undefined, libraries }, asPinned());
    // Assert
    expect(texts(facts, 'decide')[0]).toMatch(
      /^12 pinned tags are gone upstream: H5P\.L0 1\.0\.0, .*, and 2 more\. /,
    );
    expect(texts(facts, 'fine')).toEqual([]);
    // WHY: the Scorecard pin has no commit line; compared, it would be listed here as not proven.
    expect(texts(facts, 'watch')).toEqual([]);
  });
});
