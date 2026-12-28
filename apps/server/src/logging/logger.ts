/**
 * logger — the structured JSON logger every server module uses.
 *
 * Why: one configured pino instance guarantees that every log line passes the same personal-data
 *      redaction (DATA-009) and has the same shape for the log pipeline (NFR-006).
 * Spec: DATA-009, NFR-006
 * Invariants:
 *   - Every record, every base and child-logger binding and every argument after the record (message
 *     strings, printf-style arguments, object messages) goes through `redactPersonalData` / `redactText`.
 *   - An error is written by a fixed list of its fields wherever it stands (./errorSummary.ts): in the record, inside
 *     another field, as an argument of the message (one line, `Error: …`) or as the message itself.
 *   - An error logged without a message gets that one line as `msg`, unless the record already has its own `msg`,
 *     mirroring pino's own rule. Something thrown that is no error gives its kind only.
 *   - What redaction can and cannot do: keys and credential/e-mail shapes are removed; names typed into
 *     free text cannot be recognised, so messages must never contain them (DATA-009).
 * Collaborators: ./redactPersonalData.ts, ./redactText.ts, ./errorSummary.ts, ../config/env.ts (LOG_LEVEL).
 * Tests: apps/server/test/logging/logger.test.ts, apps/server/test/logging/loggerMessages.test.ts,
 *   apps/server/test/logging/errorSummary.test.ts
 */
import { pino, type DestinationStream, type Logger, type LevelWithSilent } from 'pino';
import { errorLine, isError, summariseThrown } from './errorSummary.js';
import { redactPersonalData } from './redactPersonalData.js';
import { redactText } from './redactText.js';

/** Options for `createLogger`. */
export interface LoggerOptions {
  /** Minimum level to write. */
  level: LevelWithSilent;
  /** Where to write; defaults to standard output. Tests pass an in-memory stream. */
  destination?: DestinationStream;
}

const asRecord = (value: unknown): Record<string, unknown> => value as Record<string, unknown>;

/** The `msg` of a record that has none of its own but carries something thrown; undefined for any other record. */
const messageFor = (record: unknown): string | undefined => {
  if (record === null || typeof record !== 'object') return undefined;
  const { err, msg } = asRecord(record);
  return msg === undefined && err !== undefined && err !== null ? errorLine(err) : undefined;
};

/** Redacts one argument that pino will place inside `msg`. */
const maskArgument = (arg: unknown): unknown => {
  if (typeof arg === 'string') return redactText(arg);
  if (isError(arg)) return errorLine(arg, true);
  return arg !== null && typeof arg === 'object' ? redactPersonalData(arg) : arg;
};

/**
 * Creates the application logger.
 * @param options - Level and optional destination.
 * @returns A pino logger whose output contains no personal data.
 */
export function createLogger(options: LoggerOptions): Logger {
  const logger = pino(
    {
      level: options.level,
      base: { service: 'hvl-interaktiv-server' },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: {
        level: (label) => ({ level: label }),
        bindings: (bindings) => asRecord(redactPersonalData(bindings)),
        log: (record) => asRecord(redactPersonalData(record)),
      },
      // WHY: pino hands it the field after formatters.log, so it mostly meets a summary, which passes unchanged.
      serializers: { err: summariseThrown },
      hooks: {
        logMethod(args, method) {
          const all = args as unknown[];
          // PRIVACY: a leading record object is redacted by formatters.log; everything after it ends up in `msg`
          // (DATA-009).
          const recordFirst = all.length > 0 && typeof all[0] !== 'string';
          const masked = all.map((arg, i) => {
            if (i > 0 || !recordFirst) return maskArgument(arg);
            // WHY: pino recognises an error of its own realm only; as `err` every error is written alike.
            return isError(arg) ? { err: arg } : arg;
          });
          // PRIVACY: with no message, pino copies err.message into `msg` after this hook runs (DATA-009).
          if (recordFirst && masked.slice(1).every((arg) => arg === undefined)) {
            const message = messageFor(masked[0]);
            if (message !== undefined) masked.splice(1, masked.length - 1, message);
          }
          method.apply(this, masked as Parameters<typeof method>);
        },
      },
    },
    options.destination,
  );
  // WHY: pino skips formatters.bindings for child loggers by design (https://getpino.io/#/docs/api?id=bindings).
  // Children are created with Object.create(parent), so this wrapper is inherited at every depth.
  const originalChild = logger.child;
  logger.child = function redactingChild(this: Logger, bindings, childOptions) {
    return originalChild.call(this, asRecord(redactPersonalData(bindings)), childOptions);
  } as Logger['child'];
  return logger;
}
