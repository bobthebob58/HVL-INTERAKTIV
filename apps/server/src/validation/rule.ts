/**
 * rule — the shape every validator rule has: what it is (ID, severity, requirement), which messages it may use,
 * and a pure check over the walked content.
 *
 * Why: UD-020 puts each rule in its own file under ./rules/; one interface lets the engine run them all the same
 *      way and lets the tests check, for every rule, its fixtures and that its messages exist in nn, nb and en.
 * Spec: UD-020, UD-021, PED-020, PROD-001, DATA-011
 * Invariants:
 *   - A rule's `check` is pure: it reads the scope and returns hits, nothing else.
 *   - Every hit's `message` is one of the rule's `messages`.
 *   - `PED-H*` rules have severity `warning` or `hint`, never `error` (spec 04 §5).
 *   - A scope carries one text reader for the run: the walk and every rule read through it, so each distinct
 *     text is parsed once (D-127).
 * Collaborators: ./ruleSet.ts, ./validateContent.ts, ./validationMessages.ts, ./contentWalker.ts.
 * Tests: apps/server/test/validation/validateContent.test.ts
 */
import { walkContent, type ContentNode } from './contentWalker.js';
import { richTextReader, type RichTextReader } from './richText.js';
import type { FindingSeverity, ValidationContext, ValidationInput, ValidationMetadata } from './types.js';
import type { MessageValues, ValidationMessageKey } from './validationMessages.js';

/** What a rule sees. */
export interface RuleScope {
  /** The activity first, then every sub-content (contentWalker). */
  readonly nodes: readonly ContentNode[];
  readonly metadata: ValidationMetadata;
  readonly context: ValidationContext;
  /** Reads a text of the activity; the walk has parsed its strings already, and no text is parsed twice. */
  readonly read: RichTextReader;
}

/** One problem a rule found, before it is localised. */
export interface RuleHit {
  /** Path from the params root (or `metadata.<field>`). */
  readonly path: string;
  readonly message: ValidationMessageKey;
  /** Values for the message's `{{placeholders}}`. */
  readonly values?: MessageValues;
}

/** A validator rule. */
export interface ValidationRule {
  /** e.g. `V-IMG-ALT` or `PED-H05`. */
  readonly id: string;
  /**
   * The requirement the rule implements: `UD-021`, `PED-020`, `PROD-001` for V-PLACEHOLDER (D-086), or `DATA-011`
   * for V-VID-SOURCE (D-196).
   */
  readonly requirement: 'UD-021' | 'PED-020' | 'PROD-001' | 'DATA-011';
  readonly severity: FindingSeverity;
  /** Every message key the rule may report. */
  readonly messages: readonly ValidationMessageKey[];
  /**
   * Finds the rule's problems.
   * @param scope - The walked content, its metadata and the configuration.
   * @returns The hits, in any order (the engine sorts).
   */
  check(scope: RuleScope): readonly RuleHit[];
}

/**
 * The nodes of the given content types.
 * @param scope - The rule's scope.
 * @param machineNames - e.g. `H5P.Image`.
 * @returns The matching nodes, in walk order.
 */
export const nodesOf = (scope: RuleScope, ...machineNames: readonly string[]): readonly ContentNode[] =>
  scope.nodes.filter((node) => node.machineName !== undefined && machineNames.includes(node.machineName));

/**
 * Builds what the rules see of one activity.
 * @param input - The activity: main library, parameters and metadata.
 * @param context - Hint thresholds and the two lists of media origins.
 * @param read - The run's text reader; a new one unless a test passes its own.
 * @returns The scope, with the walked nodes.
 * @spec UD-020
 */
export function ruleScope(
  input: Pick<ValidationInput, 'mainLibrary' | 'params' | 'metadata'>,
  context: ValidationContext,
  read: RichTextReader = richTextReader(),
): RuleScope {
  const nodes = walkContent(input.mainLibrary, input.params, read);
  return { nodes, metadata: input.metadata, context, read };
}
