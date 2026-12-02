/**
 * Tests the proof of the pins in the weekly run as a whole (D-188): with the real pins and sources that answer as
 * pinned, every pin is proven; a library tag that upstream deleted or moved, or a commit GitHub no longer has, makes
 * the run fail.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { collectWeeklyFacts, decisionsDue } from '../weeklyFacts.mjs';
import { PINS, pinnedTags, QUIET_DAY, quietRoot, quietSources } from './quietSources.mjs';

const QUIET_ROOT = quietRoot();
const collect = (sources) => collectWeeklyFacts({ root: QUIET_ROOT, today: QUIET_DAY, sources });

describe('[NFR-009] the weekly run proves the real pins', () => {
  it('[NFR-009] while upstream answers as pinned, all pins are proven and no decision is due', async () => {
    // Act
    const facts = await collect(quietSources);
    // Assert
    expect(PINS.libraries.length).toBeGreaterThanOrEqual(120);
    expect(facts.filter((fact) => fact.topic === 'Pinned versions')).toEqual([
      {
        section: 'fine',
        topic: 'Pinned versions',
        text: `All ${PINS.libraries.length + 2} pinned tags and commits of H5P Core, the editor and the H5P libraries are still upstream as pinned.`,
      },
    ]);
    expect(decisionsDue(facts)).toBe(false);
  });

  it('[NFR-009] a pinned library tag that upstream deleted or moved makes the run fail', async () => {
    // Arrange
    const [first, second] = PINS.libraries.filter((library) => library.ref.startsWith('refs/tags/'));
    const changed = async (repository) => {
      const tags = pinnedTags(repository);
      if (repository === first.repository) tags.delete(first.ref.slice('refs/tags/'.length));
      if (repository === second.repository) tags.set(second.ref.slice('refs/tags/'.length), '0'.repeat(40));
      return tags;
    };
    // Act
    const facts = await collect({ ...quietSources, gitTagCommits: changed, commitExists: async () => false });
    const due = facts.filter((fact) => fact.section === 'decide').map((fact) => fact.text);
    // Assert
    expect(due).toEqual([
      expect.stringContaining(`gone upstream: ${first.machineName} ${first.version}`),
      expect.stringContaining(`another commit than the pin’s: ${second.machineName} ${second.version}`),
      expect.stringMatching(/^4 pinned commits are gone from GitHub: H5P editor, /),
    ]);
    expect(decisionsDue(facts)).toBe(true);
  });

  it('[NFR-009] a repository or a commit that could not be asked about is to watch, never proven', async () => {
    // Arrange
    const failing = async () => {
      throw new Error('503');
    };
    // Act
    const facts = await collect({ ...quietSources, gitTagCommits: failing, commitExists: failing });
    const pins = facts.filter((fact) => fact.topic === 'Pinned versions');
    // Assert
    expect(pins.map((fact) => fact.section)).toEqual(['watch']);
    expect(pins[0].text).toMatch(
      new RegExp(`^${PINS.libraries.length + 2} pins could not be proven this week`),
    );
    expect(decisionsDue(facts)).toBe(false);
  });
});
