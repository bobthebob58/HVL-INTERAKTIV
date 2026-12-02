/**
 * Tests the dependencies section of the monthly health report (D-187): how many direct dependencies have a newer
 * release, and for how many months the one furthest behind has been behind. The registry's answers are passed in.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { dependencySection, readDirectPins } from '../monthlyDependencies.mjs';

const TODAY = '2026-12-02';
const times = new Map([
  [
    'alpha',
    {
      latest: '2.1.0',
      time: {
        created: '2020-01-01T00:00:00Z',
        '1.0.0': '2026-01-01T00:00:00Z',
        '1.1.0': '2026-06-01T00:00:00Z',
        '2.1.0': '2026-10-01T00:00:00Z',
        '3.0.0-beta.1': '2026-11-01T00:00:00Z',
      },
    },
  ],
  ['beta', { latest: '4.0.0', time: { '4.0.0': '2025-01-01T00:00:00Z' } }],
  [
    'gamma',
    {
      latest: '1.0.1',
      time: {
        '1.0.0': '2026-01-01T00:00:00Z',
        '1.0.1': '2026-11-20T00:00:00Z',
        '1.0.2-rc.0': '2026-11-25T00:00:00Z',
      },
    },
  ],
]);

describe('[NFR-009] how far the dependencies are behind', () => {
  it('[NFR-009] counts the dependencies with a newer release and names the one furthest behind', () => {
    // Arrange
    const groups = [
      {
        group: 'The server',
        pins: [
          { name: 'alpha', version: '1.0.0' },
          { name: 'beta', version: '4.0.0' },
        ],
      },
      {
        group: 'The web app',
        pins: [
          { name: 'beta', version: '4.0.0' },
          { name: 'gamma', version: '1.0.0' },
        ],
      },
      { group: 'Tools and packages', pins: [{ name: 'beta', version: '4.0.0' }] },
    ];
    // Act
    const section = dependencySection(groups, times, TODAY);
    // Assert
    expect(section).toEqual({
      title: 'Dependencies',
      lines: [
        'The server: 1 of 2 direct dependencies has a newer release; alpha (1.0.0) has been behind for 6 months.',
        'The web app: 1 of 2 direct dependencies has a newer release; gamma (1.0.0) has been behind for less than a month.',
        'Tools and packages: 0 of 1 direct dependency have a newer release.',
      ],
    });
  });

  it('[NFR-009] a version the registry no longer lists (unpublished) does not count as newer', () => {
    // Arrange
    const time = {
      '1.0.0': '2025-01-01T00:00:00Z',
      '1.0.1': '2025-02-01T00:00:00Z',
      '1.0.2': '2026-11-20T00:00:00Z',
    };
    const unpublished = new Map([['eps', { latest: '1.0.2', versions: ['1.0.0', '1.0.2'], time }]]);
    // Act
    const section = dependencySection(
      [{ group: 'The server', pins: [{ name: 'eps', version: '1.0.0' }] }],
      unpublished,
      TODAY,
    );
    // Assert
    expect(section.lines).toEqual([
      'The server: 1 of 1 direct dependency has a newer release; eps (1.0.0) has been behind for less than a month.',
    ]);
  });

  it('[NFR-009] a newer line released before the pin counts only from the pin’s own release', () => {
    // Arrange
    const time = { '24.19.4': '2026-11-25T00:00:00Z', '25.0.0': '2025-12-10T00:00:00Z' };
    const lines = new Map([['@types/node', { latest: '25.0.0', versions: ['24.19.4', '25.0.0'], time }]]);
    // Act
    const section = dependencySection(
      [{ group: 'Tools and packages', pins: [{ name: '@types/node', version: '24.19.4' }] }],
      lines,
      TODAY,
    );
    // Assert
    expect(section.lines).toEqual([
      'Tools and packages: 1 of 1 direct dependency has a newer release; @types/node (24.19.4) has been behind for less than a month.',
    ]);
  });

  it('[NFR-009] a package the registry did not answer for is named, never dropped', () => {
    // Act
    const section = dependencySection(
      [
        {
          group: 'The server',
          pins: [
            { name: 'beta', version: '4.0.0' },
            { name: 'delta', version: '1.0.0' },
          ],
        },
      ],
      times,
      TODAY,
    );
    // Assert
    expect(section.lines).toEqual([
      'The server: 0 of 1 direct dependency have a newer release.',
      '1 package could not be read from npm this month: delta.',
    ]);
  });

  it('[NFR-009] reads the exact pins of the server, the web app, and the tools and packages', () => {
    // Act
    const groups = readDirectPins(new URL('../../../', import.meta.url));
    // Assert
    expect(groups.map((group) => group.group)).toEqual(['The server', 'The web app', 'Tools and packages']);
    const server = groups[0].pins.map((pin) => pin.name);
    expect(server).toContain('@lumieducation/h5p-server');
    expect(server).toContain('ltijs');
    expect(groups[1].pins.map((pin) => pin.name)).toContain('next');
    for (const { pins } of groups) {
      for (const pin of pins) expect(pin.version, pin.name).toMatch(/^\d+\.\d+\.\d+/);
      // WHY: the workspace's own packages are not on npm; asking for them only reads as «could not be read».
      expect(pins.filter((pin) => pin.name.startsWith('@hvl-interaktiv/'))).toEqual([]);
    }
  });
});
