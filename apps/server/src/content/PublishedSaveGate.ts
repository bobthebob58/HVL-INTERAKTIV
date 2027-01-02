/**
 * PublishedSaveGate — runs a save of an existing activity: a question when the form is older than the stored version, the
 * publish gate when the activity is published, then the editor's write, as one step that no other save and no publish of
 * the same activity can interleave with.
 *
 * Why: D-074 says saving a published activity runs the same gate as publishing: learners see the saved version at
 *      once, so a save that adds an error nobody has explained is refused, while warnings and hints never block
 *      (PROD-003). `H5PContent.version`, which xAPI statements record so insight compares like with like
 *      (DATA-012), is raised by the editor's write itself, and only for a structural edit or a changed answer key
 *      (D-093 amends D-074's "every save"; D-137): a text-only edit keeps the learners' state and the version.
 *      The lock lets one save run at a time, but does not know that the second form was opened before the first one was
 *      saved; the fingerprint the form was given tells that (./contentFingerprint.ts, D-248).
 * Spec: PROD-003, UD-022, PROD-013
 * Invariants:
 *   - An activity the gate cannot find, or finds archived (D-181), is refused (404), never saved unchecked. The lock
 *     and the lookup use the ID in its stored, lower-case form, whatever the request wrote (the route does the same,
 *     ../http/routeParams.ts `contentIdParam`), so a save and a publish of one activity always meet at one lock.
 *   - A save with `basedOn` is compared with the stored version inside the lock, before the publish gate: when they
 *     differ, nothing is stored and the answer is 409 `hvl:content-outdated` with the stored fingerprint
 *     (./ContentOutdatedError.ts). A save without `basedOn`, from a program or a page that sends none, is not compared.
 *   - A stored save gives the fingerprint of what it stored. It is read while the lease is still this save's; when that is
 *     not certain, it is left out: the form could otherwise take another person's version for its own.
 *   - Drafts pass without validation. A published activity is validated as the editor will store it (./savedForm.ts),
 *     never as the request says; a refused save writes nothing.
 *   - The status read, the gate and the editor's write (with its version raise) run inside the activity's
 *     ContentWriteLock, which the publish also holds: a publish either commits before the read (the gate then sees
 *     `published`) or waits until the save is written (its `updatedAt` check then answers 409
 *     `hvl:content-changed`).
 *   - An error is covered by a stored acknowledgement for the same rule and path younger than 14 days; a save cannot
 *     add acknowledgements (that is the publish request's job).
 *   - The caller checks Edit permission first and calls `save` only for someone who may edit, so the findings, and
 *     the lock, reach only them.
 *   - The lease is renewed while the save runs and confirmed twice: after the gate, before the editor's save starts,
 *     and again once the files are copied, just before the parameters are written; for that the lease travels with
 *     the save (../h5p/saveLease.ts, D-230). A lease no longer this save's is 409 `hvl:content-changed` and the
 *     activity is as it was (D-179, which narrows D-074's residual risk). The saved form repeats the editor's
 *     cleaning steps; ./savedForm.ts says how a new step is caught.
 * Collaborators: ../h5p/saveLease.ts, ./savedForm.ts, ./ContentWriteLock.ts, ./storedContent.ts, ./contentFingerprint.ts,
 *   ./ContentOutdatedError.ts, ./acknowledgementCoverage.ts, ./PublishBlockedError.ts, ../http/routes/contentRoutes.ts, ../server/createApp.ts.
 * Tests: apps/server/test/content/publishedSave.int.test.ts, apps/server/test/content/saveRace.int.test.ts,
 *   apps/server/test/content/publishedSaveIdentity.int.test.ts,
 *   apps/server/test/content/publishedSaveRealTypes.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/safeEditing.int.test.ts,
 *   apps/server/test/content/lostWriteLease.int.test.ts, apps/server/test/content/saveLeaseWhileCopying.int.test.ts,
 *   apps/server/test/content/outdatedSave.int.test.ts, apps/server/test/content/outdatedSaveOthers.int.test.ts
 */
import { isContentUuid } from '../h5p/contentIds.js';
import { withSaveLease } from '../h5p/saveLease.js';
import { authError } from '../http/authErrors.js';
import type { Locale } from '../i18n/translate.js';
import type { ValidationMetadata } from '../validation/types.js';
import { hasUncoveredError, withAcknowledgements } from './acknowledgementCoverage.js';
import { contentFingerprint, FINGERPRINT_COLUMNS, storedFingerprint } from './contentFingerprint.js';
import { ContentOutdatedError } from './ContentOutdatedError.js';
import { IN_PROCESS_WRITE_LOCK, type HeldLease } from './ContentWriteLock.js';
import type { PublishingDeps } from './publishingDeps.js';
import { PublishBlockedError } from './PublishBlockedError.js';
import type { SavedForm, SubmittedContent } from './savedForm.js';
import { recentAcknowledgements } from './storedContent.js';

/** What a save submits, and the language its findings are given in. */
export interface SubmittedSave extends SubmittedContent {
  readonly locale: Locale;
  /** The fingerprint of the stored version the form builds on; without it the save is not compared. */
  readonly basedOn?: string | undefined;
}

/** A stored save. */
export interface SavedContent {
  readonly contentId: string;
  /** The fingerprint of what this save stored; undefined when it could not be read while the lock was held. */
  readonly stored?: string | undefined;
}

/** The save of an existing activity, as the H5P content route runs it (../http/routes/contentRoutes.ts). */
export interface ContentSaveGate {
  /**
   * Saves an existing activity: for a published one the publish gate first, then `write`.
   * @param contentId - The activity ID from the request path.
   * @param submitted - What the save submits, and the language of the findings.
   * @param write - The editor's save (with its learner-state step, D-093); it returns the saved activity's ID.
   * @returns The saved activity's ID and the fingerprint of what is stored now.
   * @throws ContentOutdatedError (409 `hvl:content-outdated`) when the form is older than the stored version;
   *   PublishBlockedError (409 `hvl:published-save-blocked`) with the findings; HttpError 409
   *   `hvl:content-changed` when another save or a publish holds the activity for longer than the lock's wait, or
   *   when the lease is no longer this save's at a confirmation (D-179); Redis's error at a confirmation.
   */
  save(contentId: string, submitted: SubmittedSave, write: () => Promise<string>): Promise<SavedContent>;
  /**
   * The fingerprint of what is stored now. SECURITY: ask only for a person who may edit the activity.
   * @param contentId - The activity ID.
   * @returns The fingerprint, or undefined when there is no such activity.
   */
  fingerprint(contentId: string): Promise<string | undefined>;
}

/** The save gate on PostgreSQL. */
export class PublishedSaveGate implements ContentSaveGate {
  /**
   * @param deps - Database, validator, clock and write lock (the same as the publish API's).
   * @param savedForm - What a save will store (`editorSavedForm` from ./savedForm.ts).
   */
  constructor(
    private readonly deps: PublishingDeps,
    private readonly savedForm: SavedForm,
  ) {}

  /** Runs the save under the activity's write lock; IDs that are no UUID go straight to the editor (not found). */
  async save(
    contentId: string,
    submitted: SubmittedSave,
    write: () => Promise<string>,
  ): Promise<SavedContent> {
    if (!isContentUuid(contentId)) return { contentId: await write() };
    // SECURITY: one spelling of the ID, so this save waits on the same lock as a publish of the activity (D-131).
    const id = contentId.toLowerCase();
    const lock = this.deps.writeLock ?? IN_PROCESS_WRITE_LOCK;
    return lock.hold(id, async (lease) => {
      await this.check(id, submitted);
      // SECURITY: the lease must still be this save's, or a publish or another save may hold the activity (D-179).
      await lease.confirm();
      const saved = await withSaveLease(() => lease.confirm(), write);
      return { contentId: saved, stored: await this.storedByThisSave(id, lease) };
    });
  }

  /** Reads what is stored now, for the editor page that loads an activity or has made one. */
  fingerprint(contentId: string): Promise<string | undefined> {
    return storedFingerprint(this.deps.db, contentId);
  }

  /** The fingerprint of what the save just stored, or undefined when the row may be another save's by now. */
  private async storedByThisSave(contentId: string, lease: HeldLease): Promise<string | undefined> {
    try {
      const stored = await this.fingerprint(contentId);
      // WHY: confirmed after the read, so the lease was this save's while the row was read.
      await lease.confirm();
      return stored;
    } catch {
      // WHY: the save is stored, and a fault here must not say that it is not. Without the fingerprint the next save asks.
      return undefined;
    }
  }

  /** Refuses a save from an outdated form, and one that would publish an error without an acknowledgement. */
  private async check(contentId: string, submitted: SubmittedSave): Promise<void> {
    const { db, validator } = this.deps;
    const row = await db.h5PContent.findUnique({
      where: { id: contentId },
      select: { id: true, status: true, archivedAt: true, ...FINGERPRINT_COLUMNS },
    });
    // SECURITY: the caller found this activity a moment ago (its Edit check); a lookup that finds none is no
    // reason to save unchecked, so the save stops here (D-131). One archived while the save waited is gone too (D-181).
    if (!row || row.archivedAt !== null) throw authError('hvl:activity-unavailable');
    const stored = contentFingerprint(row);
    // WHY: before the publish gate: what it finds in a form is of no use until the author knows that the form is old.
    if (submitted.basedOn !== undefined && submitted.basedOn !== stored)
      throw new ContentOutdatedError(stored);
    if (row.status !== 'published') return;
    const saved = await this.savedForm(submitted);
    // WHY: the editor refuses this save before it writes anything, with its own answer.
    if (!saved) return;
    const now = this.deps.clock();
    const metadata = (saved.metadata ?? {}) as ValidationMetadata;
    const findings = validator({ ...saved, metadata, locale: submitted.locale });
    const covered = withAcknowledgements(findings, await recentAcknowledgements(db, row.id, now), now);
    if (hasUncoveredError(covered)) throw new PublishBlockedError(covered, 'hvl:published-save-blocked');
  }
}
