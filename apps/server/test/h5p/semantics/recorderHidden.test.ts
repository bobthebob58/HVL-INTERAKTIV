/**
 * Tests that the editor offers no sound recorder in any field (D-204): Memory Game's card sounds can be uploaded,
 * but the «Spel inn lyd» tab of H5PEditor.AudioRecorder is taken out of every sound field, like the learner's
 * recorder H5P.AudioRecorder (D-123); also with the real Memory Game.
 *
 * Spec: H5P-002
 */
import { LibraryManager, fsImplementations } from '@lumieducation/h5p-server';
import type { ISemanticsEntry } from '@lumieducation/h5p-server/build/src/types.js';
import { describe, expect, it } from 'vitest';
import { removeExcludedChoices } from '../../../src/h5p/semantics/excludedEditorChoices.js';
import { PINNED_LIBRARIES_DIR } from '../../../src/learningDesign/content/installedLibraries.js';
import { describeWithRealPackages } from '../../support/realPackages.js';

type Entry = ISemanticsEntry & { widgetExtensions?: string[] };
const MAIN = { machineName: 'H5P.Box', majorVersion: 1, minorVersion: 0 };

/** Every widget extension of every field, at any depth. */
const extensionsOf = (entries: readonly Entry[]): string[] =>
  entries.flatMap((entry) => [
    ...(entry.widgetExtensions ?? []),
    ...extensionsOf((entry.fields ?? []) as Entry[]),
    ...extensionsOf(entry.field ? [entry.field as Entry] : []),
  ]);
/** The names of the sound fields, at any depth. */
const soundFields = (entries: readonly ISemanticsEntry[]): string[] =>
  entries.flatMap((entry) => [
    ...(entry.type === 'audio' ? [entry.name] : []),
    ...soundFields(entry.fields ?? []),
    ...soundFields(entry.field ? [entry.field] : []),
  ]);

describe('[H5P-002] no sound recorder in the editor', () => {
  it('[H5P-002] a sound field deep in a list loses the recorder and keeps every other extension and setting', () => {
    // Arrange
    const semantics = [
      {
        name: 'cards',
        type: 'list',
        field: {
          name: 'card',
          type: 'group',
          fields: [
            { name: 'audio', type: 'audio', optional: true, widgetExtensions: ['AudioRecorder'] },
            { name: 'match', type: 'audio', widgetExtensions: ['AudioRecorder', 'Other'] },
          ],
        },
      },
    ] as unknown as ISemanticsEntry[];
    const before = structuredClone(semantics);
    // Act
    const after = removeExcludedChoices(MAIN, semantics) as Entry[];
    // Assert: the input is left as it was
    expect(extensionsOf(after)).toEqual(['Other']);
    expect(after[0]?.field?.fields?.[0]).toEqual({ name: 'audio', type: 'audio', optional: true });
    expect(semantics).toEqual(before);
  });
});

describeWithRealPackages('[H5P-002] the real Memory Game', () => {
  it('[H5P-002] its two sound fields stay, and neither offers the recorder', async () => {
    // Arrange
    const libraries = new LibraryManager(
      new fsImplementations.FileLibraryStorage(PINNED_LIBRARIES_DIR),
      undefined,
      removeExcludedChoices,
    );
    // Act
    const semantics = await libraries.getSemantics({
      machineName: 'H5P.MemoryGame',
      majorVersion: 1,
      minorVersion: 3,
    });
    // Assert
    expect(soundFields(semantics)).toEqual(['audio', 'matchAudio']);
    expect(extensionsOf(semantics as Entry[])).toEqual([]);
  });
});
