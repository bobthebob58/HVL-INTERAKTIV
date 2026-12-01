/**
 * contentRouteGuards — builds what guards the writes of the H5P content routes: the save gate and the archiver.
 *
 * Why: a save and a delete (which archives, D-181) of an activity must meet the same publish flow: one validator, one
 *      clock and one write lock (D-074, D-117). Building both here, from the one PublishingDeps object, keeps
 *      createApp from handing them different locks.
 * Spec: PROD-003, H5P-006, PROD-016
 * Invariants:
 *   - Both guards hold `publishing.writeLock`, the lock of the publish API.
 * Collaborators: ./PublishedSaveGate.ts, ./ContentArchiver.ts, ./savedForm.ts, ../server/createApp.ts.
 * Tests: apps/server/test/server/createApp.int.test.ts, apps/server/test/content/deleteRace.int.test.ts
 */
import type { HvlH5PEditor } from '../h5p/HvlH5PEditor.js';
import { ContentArchiver, type ContentArchiving } from './ContentArchiver.js';
import { PublishedSaveGate, type ContentSaveGate } from './PublishedSaveGate.js';
import type { PublishingDeps } from './publishingDeps.js';
import { editorSavedForm } from './savedForm.js';

/** The guards of the content routes. */
export interface ContentRouteGuards {
  /** Runs the publish gate on saves of published activities, under the write lock (D-074). */
  readonly saveGate: ContentSaveGate;
  /** Archives under the write lock, with an audit event: the delete route's work (D-181). */
  readonly archiver: ContentArchiving;
}

/**
 * Builds the save gate and the archiver of the content routes.
 * @param publishing - The publish flow's database, validator, clock and write lock.
 * @param editor - The H5P editor, for what a save will store.
 * @returns The two guards, sharing the write lock.
 */
export function contentRouteGuards(
  publishing: PublishingDeps,
  editor: Pick<HvlH5PEditor, 'libraryManager'>,
): ContentRouteGuards {
  return {
    saveGate: new PublishedSaveGate(publishing, editorSavedForm(editor.libraryManager)),
    archiver: new ContentArchiver(publishing),
  };
}
