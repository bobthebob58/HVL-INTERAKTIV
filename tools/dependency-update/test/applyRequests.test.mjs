/**
 * Tests how the apply command reads and checks its requests (D-215): only a plain exact version, only a name the
 * repository pins, never a held package, a major version, an unlisted version or a release younger than the minimum
 * age, and for an action only a tag that exists.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { checkRequests, parseRequest, requestKind } from '../applyRequests.mjs';

const TODAY = '2026-12-11';
const COMMIT = 'a'.repeat(40);
const RULES = {
  minimumAgeDays: 7,
  held: [
    { name: '@lumieducation/h5p-server', kind: 'npm', decision: 'D-003', why: 'The H5P engine.' },
    { name: 'ltijs', kind: 'npm', decision: 'D-005', why: 'The LTI library.' },
  ],
};
const pin = (version, file = 'apps/server/package.json', field = 'dependencies') => ({
  file,
  field,
  version,
});
const PINS = {
  packages: new Map([
    ['@fastify/busboy', [pin('3.2.6')]],
    ['zod', [pin('4.1.0'), pin('4.1.0', 'apps/web/package.json')]],
    ['ltijs', [pin('7.0.7')]],
    ['tiny', [pin('3.2.9')]],
    ['big', [pin('9.1.0')]],
    ['ten', [pin('10.0.0')]],
    ['typedoc', [pin('0.28.20')]],
    ['@lumieducation/h5p-server', [pin('10.0.4')]],
  ]),
  actions: new Map([
    ['actions/setup-node', [{ commit: 'b'.repeat(40), version: '7.1.0', files: ['ci.yml'] }]],
  ]),
};
const times = (entries, latest = entries.at(-1)[0]) => ({
  latest,
  time: Object.fromEntries(entries),
  versions: entries.map(([v]) => v),
});
const ANSWERS = {
  npm: new Map([
    [
      '@fastify/busboy',
      times([
        ['3.2.7', '2026-12-04T00:00:00.000Z'],
        ['3.2.8', '2026-12-05T00:00:00.000Z'],
        ['4.0.0', '2026-11-01T00:00:00.000Z'],
      ]),
    ],
    ['zod', times([['4.2.0', '2026-11-01T00:00:00.000Z']])],
    ['tiny', times([['3.2.10', '2026-11-01T00:00:00.000Z']])],
    ['typedoc', times([['0.28.21', '2026-11-01T00:00:00.000Z']])],
  ]),
  releases: new Map([['actions/setup-node@7.2.0', '2026-11-20T10:00:00Z']]),
  tags: new Map([['actions/setup-node', new Map([['v7.2.0', COMMIT]])]]),
};
const check = (texts, answers = ANSWERS) =>
  checkRequests(texts, { pins: PINS, answers, rules: RULES, today: TODAY });

describe('[NFR-009] reading a request', () => {
  it('[NFR-009] a request is a package or an action with a plain exact version', () => {
    expect(parseRequest('@fastify/busboy@3.2.7')).toEqual({ name: '@fastify/busboy', version: '3.2.7' });
    expect(parseRequest('actions/setup-node@7.2.0')).toEqual({
      name: 'actions/setup-node',
      version: '7.2.0',
    });
    expect(parseRequest('zod@4.2.0')).toEqual({ name: 'zod', version: '4.2.0' });
  });

  it('[SEC-007] a range, a tag and a pre-release are refused', () => {
    for (const text of ['zod@^4.2.0', 'zod@~4.2', 'zod@4.x', 'zod@latest', 'zod@4.2.0-beta.1', 'zod@04.2.0'])
      expect(parseRequest(text).problem, text).toMatch(/zod.*plain exact version/);
    const { problems } = check(['zod@^4.2.0', 'zod@latest', 'zod@4.2.0-rc.1']);
    expect(problems).toHaveLength(3);
  });

  it('[SEC-007] a name that could become an option or a path never passes', () => {
    for (const text of ['--registry=x@1.2.3', 'zod', '@1.2.3', '../x@1.2.3', 'a b@1.2.3', 'zod@1.2.3;rm'])
      expect(parseRequest(text).problem, text).toBeDefined();
  });

  it('[NFR-009] what the repository pins decides whether a name is an action or a package', () => {
    expect(requestKind('actions/setup-node', PINS)).toBe('action');
    expect(requestKind('zod', PINS)).toBe('package');
    expect(requestKind('left-pad', PINS)).toBeUndefined();
  });
});

describe('[NFR-009] checking the requests', () => {
  it('[NFR-009] a newer version in the same major version, old enough and listed, is taken', () => {
    // Act
    const { updates, problems } = check(['@fastify/busboy@3.2.7', 'zod@4.2.0', 'actions/setup-node@7.2.0']);
    // Assert
    expect(problems).toEqual([]);
    expect(updates[0]).toMatchObject({
      kind: 'package',
      name: '@fastify/busboy',
      from: ['3.2.6'],
      to: '3.2.7',
    });
    expect(updates[1].pins.map((each) => each.file)).toEqual([
      'apps/server/package.json',
      'apps/web/package.json',
    ]);
    expect(updates[2]).toMatchObject({ kind: 'action', name: 'actions/setup-node', from: ['7.1.0'] });
    expect(updates[2]).toMatchObject({ to: '7.2.0', commit: COMMIT, files: ['ci.yml'] });
  });

  it('[SEC-007] a major version is refused', () => {
    expect(check(['@fastify/busboy@4.0.0']).problems).toEqual([
      expect.stringMatching(/@fastify\/busboy@4\.0\.0 is another major version than the pinned 3\.2\.6/),
    ]);
  });

  it('[SEC-007] a release 6 days old is refused and one 7 days old is taken', () => {
    expect(check(['@fastify/busboy@3.2.8']).problems).toEqual([
      expect.stringMatching(/@fastify\/busboy@3\.2\.8 is 6 days old.*at least 7 days/),
    ]);
    expect(check(['@fastify/busboy@3.2.7']).problems).toEqual([]);
  });

  it('[SEC-007] a held package is refused with its decision and its reason', () => {
    const { problems, updates } = check(['@lumieducation/h5p-server@10.0.5', 'ltijs@7.0.8']);
    expect(updates).toEqual([]);
    expect(problems[0]).toMatch(/@lumieducation\/h5p-server is held \(D-003\): The H5P engine\./);
    expect(problems[1]).toMatch(/ltijs is held \(D-005\): The LTI library\./);
  });

  it('[NFR-009] a package no manifest pins is refused', () => {
    expect(check(['left-pad@1.3.0']).problems).toEqual([
      expect.stringMatching(/left-pad is not pinned by any manifest or workflow/),
    ]);
  });

  it('[SEC-007] a version that is not newer, that the registry does not list or whose age cannot be read is refused', () => {
    // Act
    const unread = { ...ANSWERS, npm: new Map() };
    // Assert
    expect(check(['@fastify/busboy@3.2.6']).problems[0]).toMatch(
      /is not newer than the pinned version 3\.2\.6/,
    );
    expect(check(['@fastify/busboy@3.2.9']).problems[0]).toMatch(/is not a version the npm registry lists/);
    expect(check(['@fastify/busboy@3.2.7'], unread).problems[0]).toMatch(/could not be read/);
    expect(check(['zod@4.2.0', 'zod@4.2.0']).problems[0]).toMatch(/zod is requested more than once/);
  });

  it('[SEC-007] a version above the registry’s latest release, or a registry that names no plain one, is refused', () => {
    // Act
    const zod = ANSWERS.npm.get('zod');
    const latest = (version) => ({ ...ANSWERS, npm: new Map([['zod', { ...zod, latest: version }]]) });
    // Assert
    expect(check(['zod@4.2.0'], latest('4.2.0')).problems).toEqual([]);
    expect(check(['zod@4.2.0'], latest('4.1.9')).problems).toEqual([
      'zod@4.2.0 is newer than 4.1.9, the release the npm registry names as the latest, so it is not taken.',
    ]);
    for (const none of [null, '5.0.0-beta.1'])
      expect(check(['zod@4.2.0'], latest(none)).problems).toEqual([
        'The npm registry names no plain latest release of zod, so zod@4.2.0 is not taken.',
      ]);
  });

  it('[SEC-007] an action needs a tag that exists and a release whose age can be read', () => {
    // Act
    const noRelease = { ...ANSWERS, releases: new Map() };
    const young = {
      ...ANSWERS,
      releases: new Map([['actions/setup-node@7.2.0', '2026-12-10T00:00:00Z']]),
    };
    // Assert
    expect(check(['actions/setup-node@7.3.0']).problems[0]).toMatch(
      /actions\/setup-node has no tag v7\.3\.0 or 7\.3\.0/,
    );
    expect(check(['actions/setup-node@7.2.0'], noRelease).problems[0]).toMatch(/age .*cannot be read/);
    expect(check(['actions/setup-node@7.2.0'], young).problems[0]).toMatch(/is 1 days old/);
    expect(check(['actions/setup-node@8.0.0']).problems[0]).toMatch(/another major version/);
  });
});

describe('[SEC-007] comparing versions as numbers', () => {
  it('[SEC-007] a patch step past 9 is newer; another major version or an older one is refused with its own sentence', () => {
    expect(check(['tiny@3.2.10']).problems).toEqual([]);
    expect(check(['big@10.0.0']).problems).toEqual([
      'big@10.0.0 is another major version than the pinned 9.1.0; a major version is taken only in a planned step.',
    ]);
    expect(check(['ten@9.9.9']).problems).toEqual(['ten@9.9.9 is not newer than the pinned version 10.0.0.']);
  });

  it('[SEC-007] before version 1 another minor version counts as a major version; a patch step is taken', () => {
    expect(check(['typedoc@0.29.0']).problems).toEqual([
      'typedoc@0.29.0 is another minor version of a 0.x package than the pinned 0.28.20; before version 1 that counts as a major version and is taken only in a planned step.',
    ]);
    expect(check(['typedoc@0.28.21']).problems).toEqual([]);
  });
});
