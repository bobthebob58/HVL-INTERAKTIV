/**
 * Tests how the apply command checks an action (D-215): its tag is read as the tag list writes it and must name a
 * full commit, and its age comes from GitHub's release date, or, only when that date cannot be read, from
 * Dependabot's open pull request for exactly that version, which counts only when it pins the commit the tag names
 * today. An npm package never uses Dependabot's pull request.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { actionTag, checkRequests } from '../applyRequests.mjs';

const TODAY = '2026-12-11';
const COMMIT = 'a'.repeat(40);
const RULES = { minimumAgeDays: 7, held: [] };
const PINS = {
  packages: new Map([['@fastify/busboy', [{ file: 'apps/server/package.json', version: '3.2.6' }]]]),
  actions: new Map([
    ['actions/setup-node', [{ commit: 'b'.repeat(40), version: '7.1.0', files: ['ci.yml'] }]],
  ]),
};
const ANSWERS = {
  npm: new Map([
    [
      '@fastify/busboy',
      { latest: '3.2.8', time: { '3.2.8': '2026-12-05T00:00:00.000Z' }, versions: ['3.2.8'] },
    ],
  ]),
  releases: new Map([['actions/setup-node@7.2.0', '2026-11-20T10:00:00Z']]),
  tags: new Map([['actions/setup-node', new Map([['v7.2.0', COMMIT]])]]),
};
const check = (texts, answers = ANSWERS) =>
  checkRequests(texts, { pins: PINS, answers, rules: RULES, today: TODAY });

describe('[SEC-007] an action’s tag and its age', () => {
  const withTags = (entries) => ({ ...ANSWERS, tags: new Map([['actions/setup-node', new Map(entries)]]) });
  const PULLS = [
    {
      number: 75,
      title: 'Bump actions/setup-node from 7.1.0 to 7.2.0',
      user: { login: 'dependabot[bot]', type: 'Bot' },
    },
  ];

  const patch = (commit) => [
    {
      filename: '.github/workflows/ci.yml',
      patch: `@@ -1 +1 @@\n+      - uses: actions/setup-node@${commit} # v7.2.0`,
    },
  ];
  const undated = (files) => ({
    ...ANSWERS,
    releases: new Map(),
    pulls: PULLS,
    pullFiles: new Map(files ? [[75, files]] : []),
  });

  it('[SEC-007] a tag that points at a short or non-hex value is no tag', () => {
    for (const value of ['abc1234', 'z'.repeat(40), `${COMMIT}0`])
      expect(check(['actions/setup-node@7.2.0'], withTags([['v7.2.0', value]])).problems, value).toEqual([
        'actions/setup-node has no tag v7.2.0 or 7.2.0 that names a full commit.',
      ]);
  });

  it('[SEC-007] the tag is read as written: v<version> first, else the bare version; two that differ are refused', () => {
    // Act
    const other = 'd'.repeat(40);
    // Assert
    expect(actionTag('a/b', '1.2.3', new Map([['1.2.3', COMMIT]]))).toEqual({ tag: '1.2.3', commit: COMMIT });
    expect(
      actionTag(
        'a/b',
        '1.2.3',
        new Map([
          ['v1.2.3', COMMIT],
          ['1.2.3', COMMIT],
        ]),
      ),
    ).toEqual({
      tag: 'v1.2.3',
      commit: COMMIT,
    });
    expect(
      actionTag(
        'a/b',
        '1.2.3',
        new Map([
          ['v1.2.3', COMMIT],
          ['1.2.3', other],
        ]),
      ),
    ).toEqual({
      problem: `a/b has two tags for 1.2.3 at different commits (v1.2.3 at ${COMMIT}, 1.2.3 at ${other}), so it is not taken.`,
    });
  });

  it('[SEC-007] when the release date cannot be read, Dependabot’s pull request for exactly that version shows the age', () => {
    // Act
    const result = check(['actions/setup-node@7.2.0'], undated(patch(COMMIT)));
    // Assert
    expect(result.problems).toEqual([]);
    expect(result.updates[0]).toMatchObject({ name: 'actions/setup-node', to: '7.2.0', commit: COMMIT });
    expect(result.notes).toEqual([
      "The age of actions/setup-node@7.2.0 is taken from Dependabot's pull request #75, which waits 7 days before it proposes a release.",
    ]);
  });

  it('[SEC-007] Dependabot’s pull request counts only when it pins the commit the tag names today', () => {
    // Act
    const other = 'c'.repeat(40);
    const moved = check(['actions/setup-node@7.2.0'], undated(patch(other)));
    const unread = [undefined, [], [{ filename: 'README.md' }]].map((files) =>
      check(['actions/setup-node@7.2.0'], undated(files)),
    );
    // Assert
    expect(moved.updates).toEqual([]);
    expect(moved.problems).toEqual([
      `actions/setup-node: the tag v7.2.0 names commit ${COMMIT} today, but Dependabot's pull request #75 pins 7.2.0 to ${other}. The tag may have moved since Dependabot read it, so the action is not taken.`,
    ]);
    for (const result of unread)
      expect(result.problems).toEqual([
        "Dependabot's pull request #75 proposes actions/setup-node@7.2.0, but the one commit it pins could not be read from its files, so the action is not taken.",
      ]);
  });

  it('[SEC-007] without a date and without Dependabot’s pull request, or with the pull requests unread, the action is refused', () => {
    // Act
    const other = [{ ...PULLS[0], title: 'Bump actions/setup-node from 7.1.0 to 7.2.1' }];
    const results = [other, undefined].map((pulls) =>
      check(['actions/setup-node@7.2.0'], { ...ANSWERS, releases: new Map(), pulls }),
    );
    // Assert
    for (const result of results)
      expect(result.problems).toEqual([
        "The age of actions/setup-node@7.2.0 cannot be read (GitHub's release v7.2.0), so it is not taken. Dependabot has no open pull request for exactly this version either.",
      ]);
  });

  it('[SEC-007] a date that can be read decides, also against Dependabot; a package never uses Dependabot', () => {
    // Act
    const young = { ...ANSWERS, releases: new Map([['actions/setup-node@7.2.0', '2026-12-10T00:00:00Z']]) };
    const busboy = [{ ...PULLS[0], title: 'Bump @fastify/busboy from 3.2.6 to 3.2.8' }];
    // Assert
    const action = check(['actions/setup-node@7.2.0'], { ...young, pulls: PULLS });
    expect(action.problems).toEqual([expect.stringMatching(/is 1 days old/)]);
    expect(action.notes).toEqual([]);
    const fresh = check(['@fastify/busboy@3.2.8'], { ...ANSWERS, pulls: busboy });
    expect(fresh.problems).toEqual([expect.stringMatching(/is 6 days old/)]);
    const unread = {
      ...ANSWERS,
      npm: new Map([['@fastify/busboy', { latest: '3.2.8', time: {}, versions: ['3.2.8'] }]]),
    };
    expect(check(['@fastify/busboy@3.2.8'], { ...unread, pulls: busboy }).problems).toEqual([
      expect.stringMatching(/age of @fastify\/busboy@3\.2\.8 cannot be read/),
    ]);
  });
});
