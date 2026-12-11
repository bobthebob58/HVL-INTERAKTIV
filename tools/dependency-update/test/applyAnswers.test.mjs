/**
 * Tests what the apply command asks the registry, git and GitHub (D-215): only the requests that can still be
 * taken are looked up, an action's tag is read as the tag list writes it, and this repository's open pull requests
 * are asked for once, and only when an action's release date cannot be read; the files of Dependabot's pull request
 * are then read, so that the commit it pins can be compared with the tag's.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { sourcesToRead } from '../applyAnswers.mjs';
import { main } from '../applyCli.mjs';
import { NEW, fakeRepository, fakeSeams } from './applyFixture.mjs';

const PINS = {
  packages: new Map([
    ['zod', [{ version: '4.1.0' }]],
    ['ltijs', [{ version: '7.0.7' }]],
  ]),
  actions: new Map([['actions/setup-node', [{ version: '7.1.0' }]]]),
};
const RULES = { minimumAgeDays: 7, held: [{ name: 'ltijs' }] };
const PULL = {
  number: 75,
  title: 'Bump actions/setup-node from 7.1.0 to 7.2.0',
  user: { login: 'dependabot[bot]', type: 'Bot' },
};
const ACTION = ['--dry-run', '--today', '2026-12-11', 'actions/setup-node@7.2.0'];
const files = (commit) => [
  {
    filename: '.github/workflows/ci.yml',
    patch: `@@ -4 +4 @@\n+      - uses: actions/setup-node@${commit} # v7.2.0`,
  },
];
const refused = async () => {
  throw new Error('403');
};

describe('[NFR-009] what the apply command looks up', () => {
  it('[NFR-009] only the requests that can still be taken are looked up', () => {
    expect(
      sourcesToRead(
        ['zod@4.2.0', 'ltijs@7.0.8', 'left-pad@1.0.0', 'actions/setup-node@7.2.0', 'x'],
        PINS,
        RULES,
      ),
    ).toEqual({ packages: ['zod'], actions: [{ name: 'actions/setup-node', version: '7.2.0' }] });
  });

  it('[SEC-007] the release date is asked for the tag as the tag list writes it', async () => {
    // Act
    const root = fakeRepository();
    const tags = [];
    const run = fakeSeams(root, {
      sources: {
        gitTagCommits: async () => new Map([['7.2.0', NEW]]),
        releaseTime: async (repository, tag) => (tags.push([repository, tag]), '2026-11-20T00:00:00Z'),
      },
    });
    const code = await main(ACTION, run.seams);
    // Assert
    expect(code).toBe(0);
    expect(tags).toEqual([['actions/setup-node', '7.2.0']]);
  });
});

describe('[SEC-007] Dependabot’s pull request as the age of an action', () => {
  it('[SEC-007] a date that cannot be read asks the open pull requests once, and Dependabot’s proposal is named', async () => {
    // Act
    const root = fakeRepository();
    const numbers = [];
    const pullFiles = async (number) => (numbers.push(number), files(NEW));
    const run = fakeSeams(root, {
      sources: { releaseTime: refused, openPulls: async () => [PULL], pullFiles },
    });
    const code = await main(ACTION, run.seams);
    // Assert
    expect(code).toBe(0);
    expect(run.asked.filter((name) => name === 'openPulls')).toHaveLength(1);
    expect(numbers).toEqual([75]);
    expect(run.out).toContain(
      "The age of actions/setup-node@7.2.0 is taken from Dependabot's pull request #75, which waits 7 days before it proposes a release.",
    );
  });

  it('[SEC-007] without Dependabot’s proposal, or when the pull requests cannot be read, the action is refused', async () => {
    // Act
    const root = fakeRepository();
    const runs = [async () => [], refused].map((openPulls) =>
      fakeSeams(root, { sources: { releaseTime: refused, openPulls } }),
    );
    const codes = [];
    for (const run of runs) codes.push(await main(ACTION, run.seams));
    // Assert
    expect(codes).toEqual([1, 1]);
    for (const run of runs)
      expect(run.err.join('\n')).toMatch(
        /The age of actions\/setup-node@7\.2\.0 cannot be read .* Dependabot has no open pull request for exactly this version either\./,
      );
  });

  it('[SEC-007] Dependabot’s pull request whose files cannot be read, or pin another commit, refuses the action', async () => {
    // Act
    const root = fakeRepository();
    const runs = [refused, async () => files('d'.repeat(40))].map((pullFiles) =>
      fakeSeams(root, { sources: { releaseTime: refused, openPulls: async () => [PULL], pullFiles } }),
    );
    const codes = [];
    for (const run of runs) codes.push(await main(ACTION, run.seams));
    // Assert
    expect(codes).toEqual([1, 1]);
    expect(runs[0].err.join('\n')).toMatch(/the one commit it pins could not be read from its files/);
    expect(runs[1].err.join('\n')).toMatch(/The tag may have moved since Dependabot read it/);
  });

  it('[SEC-007] the pull requests are not asked when the date was read, or when no action was requested', async () => {
    // Act
    const root = fakeRepository();
    const dated = fakeSeams(root, { sources: { openPulls: async () => [PULL] } });
    const young = fakeSeams(root, {
      sources: { releaseTime: async () => '2026-12-10T00:00:00Z', openPulls: async () => [PULL] },
    });
    const npmOnly = fakeSeams(root, { sources: { npmTimes: refused } });
    const codes = [await main(ACTION, dated.seams), await main(ACTION, young.seams)];
    codes.push(await main(['--dry-run', '--today', '2026-12-11', 'zod@4.2.0'], npmOnly.seams));
    // Assert
    expect(codes).toEqual([0, 1, 1]);
    for (const run of [dated, young, npmOnly]) {
      expect(run.asked).not.toContain('openPulls');
      expect(run.asked).not.toContain('pullFiles');
    }
    expect(young.err.join('\n')).toMatch(/is 1 days old/);
  });
});
