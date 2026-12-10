/**
 * The piece register (D-204): for each of the six types that hold pieces, at its newest installed version, every
 * piece its own code offers is listed as tested, untested, not installed or refused, and the list agrees with what
 * the seed packages install, with HVL's refusal list and with the tests. An H5P update or a seed package that adds or
 * drops a piece fails here until the register says what happens to it. An older installed version of a type may offer
 * no piece its newest version does not, so reading the newest version misses nothing.
 *
 * Spec: H5P-002
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ISemanticsEntry } from '@lumieducation/h5p-server/build/src/types.js';
import { beforeAll, expect, it } from 'vitest';
import { EXCLUDED_SUB_CONTENT, optionMachineName } from '../../../src/h5p/semantics/excludedEditorChoices.js';
import { REPOSITORY_ROOT } from '../../../src/learningDesign/content/contentProblem.js';
import { PINNED_LIBRARIES_DIR } from '../../../src/learningDesign/content/installedLibraries.js';
import { packageLibraryFolders } from '../../support/packageLibraries.js';
import { describeWithRealPackages, packageExamples } from '../../support/realPackages.js';

type Status = 'tested' | 'untested' | 'notInstalled' | 'refused';
interface Container {
  version: string;
  seedAdditions?: string[];
  tests?: Record<string, string[]>;
  pieces: Record<string, Status>;
}
const REGISTER_FILE = join(REPOSITORY_ROOT, 'tools/h5p-libraries/piece-register.json');
const CONTAINERS = [
  'H5P.BranchingScenario',
  'H5P.Column',
  'H5P.CoursePresentation',
  'H5P.InteractiveBook',
  'H5P.InteractiveVideo',
  'H5P.QuestionSet',
];
const register = (): Record<string, Container> =>
  (JSON.parse(readFileSync(REGISTER_FILE, 'utf8')) as { containers: Record<string, Container> }).containers;
const asNumbers = (version: string): number[] => version.split('.').map(Number);
const newer = (a: string, b: string): number =>
  (asNumbers(a)[0] ?? 0) - (asNumbers(b)[0] ?? 0) || (asNumbers(a)[1] ?? 0) - (asNumbers(b)[1] ?? 0);

/** Every option of every `library` field at any depth, as `H5P.Name major.minor`. */
const optionsOf = (entries: readonly ISemanticsEntry[]): string[] =>
  entries.flatMap((entry) => [
    ...(entry.type === 'library' ? (entry.options ?? []).map((option) => String(option).trim()) : []),
    ...optionsOf(entry.fields ?? []),
    ...optionsOf(entry.field ? [entry.field] : []),
  ]);
/** The machine names of every `library` value in an example's params. */
const piecesIn = (params: unknown): Set<string> =>
  new Set(
    JSON.stringify(params)
      .match(/"library":"[\w.]+ /g)
      ?.map((m) => m.slice(11, -1)) ?? [],
  );

describeWithRealPackages('[H5P-002] the piece register', () => {
  let installed: Set<string>;
  let played: Map<string, Set<string>>;
  beforeAll(async () => {
    installed = new Set([...(await packageLibraryFolders()).values()].flatMap((folders) => [...folders]));
    const examples = await packageExamples();
    played = new Map(examples.map((e) => [e.library.split(' ')[0] ?? '', piecesIn(e.params)]));
  });
  const newestInstalled = (name: string): string | undefined =>
    [...installed]
      .filter((folder) => folder.startsWith(`${name}-`))
      .map((folder) => folder.slice(name.length + 1))
      .sort(newer)
      .at(-1);
  const offeredBy = (name: string, version: string): string[] =>
    optionsOf(
      JSON.parse(readFileSync(join(PINNED_LIBRARIES_DIR, `${name}-${version}`, 'semantics.json'), 'utf8')),
    );

  it('[H5P-002] it lists the six types that hold pieces, each at its newest installed version', () => {
    // Act
    const versions = Object.fromEntries(Object.entries(register()).map(([name, c]) => [name, c.version]));
    // Assert
    expect(versions).toEqual(Object.fromEntries(CONTAINERS.map((name) => [name, newestInstalled(name)])));
  });

  it.each(CONTAINERS)(
    '[H5P-002] %s: each piece its code offers has the status the packages and tests give it',
    (name) => {
      // Arrange
      const container = register()[name];
      const tests = container?.tests ?? {};
      // Act: what the register should say about each option
      const expected = Object.fromEntries(
        offeredBy(name, container?.version ?? '').map((option) => {
          const piece = optionMachineName(option) ?? option;
          if (EXCLUDED_SUB_CONTENT.has(piece)) return [piece, 'refused'];
          if (!installed.has(option.replace(' ', '-'))) return [piece, 'notInstalled'];
          return [piece, played.get(name)?.has(piece) || tests[piece] ? 'tested' : 'untested'];
        }),
      );
      // Assert
      expect(container?.pieces).toEqual(expected);
    },
  );

  it('[H5P-002] a test named for a piece exists, and names a piece the register marks tested', () => {
    // Act
    const named = Object.values(register()).flatMap((c) =>
      Object.entries(c.tests ?? {}).flatMap(([piece, files]) =>
        files.map((file) => [piece, c.pieces[piece], existsSync(join(REPOSITORY_ROOT, file))]),
      ),
    );
    // Assert
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(([, status, exists]) => status !== 'tested' || !exists)).toEqual([]);
  });

  it('[H5P-002] a piece added to a seed package is installed and offered by that type', () => {
    // Act
    const added = Object.entries(register()).flatMap(([name, c]) =>
      (c.seedAdditions ?? []).map((library) => ({
        library,
        installed: installed.has(library.replace(' ', '-')),
        offered: offeredBy(name, c.version).includes(library),
      })),
    );
    // Assert
    expect(added).toEqual([{ library: 'H5P.MemoryGame 1.3', installed: true, offered: true }]);
  });

  it('[H5P-002] every type on HVL’s refusal list is marked refused where one of the six offers it', () => {
    // Act
    const refused = new Set(
      Object.values(register()).flatMap((c) =>
        Object.keys(c.pieces).filter((p) => c.pieces[p] === 'refused'),
      ),
    );
    // Assert
    expect([...EXCLUDED_SUB_CONTENT].filter((name) => !refused.has(name))).toEqual([]);
  });

  it('[H5P-002] an older installed version of the six offers no piece its newest version does not', () => {
    // Arrange: the register reads the newest version only; the seed also installs older ones
    const piecesOf = (name: string, version: string) =>
      offeredBy(name, version).map((option) => optionMachineName(option) ?? option);
    // Act
    const olderOnly = CONTAINERS.flatMap((name) => {
      const newest = new Set(piecesOf(name, newestInstalled(name) ?? ''));
      return [...installed]
        .filter((folder) => folder.startsWith(`${name}-`))
        .map((folder) => folder.slice(name.length + 1))
        .flatMap((version) => piecesOf(name, version).filter((piece) => !newest.has(piece)))
        .map((piece) => `${name}: ${piece}`);
    });
    // Assert
    expect(olderOnly).toEqual([]);
  });
});
