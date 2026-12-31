/**
 * activityCapabilities — what an activity can send at all, read from its main library and parameters: whether it
 * sends any statement, whether it can send a root result, and, for an InteractiveVideo, its answerable interactions
 * in playing order.
 *
 * Why: where an activity, as it is set up, cannot send a root result, completed, the completion rate and attempts are
 *      shown as not available, never as 0, and ImageHotspots' tab says it sends no learning data (D-115). INS-005
 *      shows, per InteractiveVideo interaction, the share of learners who answered it, so the interactions come from
 *      the parameters, also the ones nobody answered.
 * Spec: INS-001, INS-005
 * Invariants:
 *   - Whether a root result can come is asked of the rule the Canvas picker asks (../../h5p/scores/noScoreReason.ts):
 *     none from ImageHotspots, which sends no statement at all, from a video without a submit screen, from a Course
 *     Presentation that cannot send from its summary slide, or from a Column in which no piece can report a score.
 *   - A BranchingScenario without scoring is the one difference: Canvas gets no score, but the scenario still sends
 *     `completed` at its end, with a maximum of 0, so its learners are counted as completed.
 *   - An interaction is listed when its `action` is a question with a `subContentId` (./questionCatalogue.ts
 *     `isQuestion`); its time is `duration.from` in seconds. The summary task (`summary.task`, shown at the end) is
 *     listed last, with no time, when it has at least one statement set.
 *   - An H5P.SingleChoiceSet is one interaction, answered through its questions (`answeredBy`): the set sends an
 *     `answered` for each question and none for itself (D-151). A set whose questions have no ID is not listed:
 *     the server stores no answer without one, so its row could only ever say that nobody answered.
 *   - The parameters are author data: nothing here throws on a field of the wrong type.
 * Collaborators: ./questionCatalogue.ts, ../../h5p/scores/noScoreReason.ts,
 *   ../../learningDesign/safeEditing/subContentNodes.ts, ../InsightService.ts, ../aggregate/participation.ts,
 *   ../aggregate/videoEngagement.ts.
 * Tests: apps/server/test/insight/questionCatalogue.test.ts, apps/server/test/insight/videoLearners.test.ts
 */
import { noScoreReasonOf } from '../../h5p/scores/noScoreReason.js';
import {
  isSubContentNode,
  libraryKey,
  listOf,
  machineNameOf,
  numberOf,
  objectOf,
} from '../../learningDesign/safeEditing/subContentNodes.js';
import { isQuestion } from './questionCatalogue.js';
import { insightText, questionText, singleChoiceQuestions } from './questionShapes.js';

/** What an activity can send. */
export interface ActivityCapabilities {
  /** False for ImageHotspots, which sends no learning data at all. */
  readonly sendsStatements: boolean;
  /** False when the activity, as it is set up, cannot send a root result: completed and attempts are then not available. */
  readonly sendsRootResult: boolean;
}

/** One answerable InteractiveVideo interaction. */
export interface VideoInteraction {
  /** The `subContentId` its statements carry. */
  readonly item: string;
  /** The library's machine name. */
  readonly library: string;
  /** The interaction's label in the video, plain, or null. */
  readonly label: string | null;
  /** When it appears, in seconds from the start; null for the summary task at the end. */
  readonly atSeconds: number | null;
  /** Its question as plain text, or '' when the parameters hold none; a set's is every question's. */
  readonly questionText: string;
  /** The items whose `answered` statements answer it: itself, or each question of an H5P.SingleChoiceSet. */
  readonly answeredBy: readonly string[];
}

const videoOf = (params: unknown): Record<string, unknown> => objectOf(objectOf(params).interactiveVideo);

/**
 * What an activity can send.
 * @param mainLibrary - The main library's machine name.
 * @param params - The activity's parameters.
 * @returns Whether it sends statements and a root result.
 * @spec INS-001
 */
export function activityCapabilities(mainLibrary: string, params: unknown): ActivityCapabilities {
  const reason = noScoreReasonOf(mainLibrary, params);
  return {
    sendsStatements: reason !== 'noStatements',
    // WHY: a scenario without scoring sends its `completed` all the same; only the score is missing.
    sendsRootResult: reason === undefined || reason === 'noScoring',
  };
}

/** The interaction of an answerable node, or undefined. */
function interactionOf(
  node: unknown,
  label: string | null,
  atSeconds: number | null,
): VideoInteraction | undefined {
  if (!isSubContentNode(node)) return undefined;
  const library = machineNameOf(libraryKey(node.library));
  const item = node.subContentId;
  const params = objectOf(node.params);
  if (!isQuestion(library, params) || typeof item !== 'string' || item === '') return undefined;
  const answeredBy =
    library === 'H5P.SingleChoiceSet'
      ? singleChoiceQuestions(params).map((question) => question.item)
      : [item];
  if (answeredBy.length === 0) return undefined;
  return { item, library, label, atSeconds, questionText: questionText(library, params), answeredBy };
}

/**
 * The answerable interactions of an InteractiveVideo, in playing order.
 * @param params - The InteractiveVideo's parameters.
 * @returns The interactions by time (stored order for equal times), then the summary task.
 * @spec INS-005
 */
export function videoInteractions(params: unknown): VideoInteraction[] {
  const video = videoOf(params);
  const timed = listOf(objectOf(video.assets).interactions).flatMap((entry) => {
    const interaction = objectOf(entry);
    const label = insightText(interaction.label);
    const at = numberOf(objectOf(interaction.duration).from) ?? null;
    const found = interactionOf(interaction.action, label === '' ? null : label, at);
    return found ? [found] : [];
  });
  // WHY: Array.prototype.sort is stable, so interactions at the same second keep the author's order.
  const when = (at: number | null): number => at ?? Number.MAX_VALUE;
  timed.sort((a, b) => when(a.atSeconds) - when(b.atSeconds));
  const summary = interactionOf(objectOf(video.summary).task, null, null);
  return summary && !timed.some(({ item }) => item === summary.item) ? [...timed, summary] : timed;
}
