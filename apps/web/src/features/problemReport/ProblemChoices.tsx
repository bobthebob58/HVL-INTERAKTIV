/**
 * ProblemChoices — one question of the problem report as radio buttons: what the person was trying to do, or
 * whether it happens every time.
 *
 * Why: a few fixed answers read best as radio buttons in a labelled group (WCAG 1.3.1, 3.3.2). Unlike the studio's
 *      choice group, none is chosen at first, so the first question can be missing and say so (UD-013, PROD-015).
 * Spec: PROD-015, UD-013, UD-003
 * Invariants:
 *   - A `fieldset` with a `legend`; each option has its own label and a target of at least 24 px (UD-005).
 *   - A problem is shown above the options with the ✗ icon and text, never colour alone, and describes the group;
 *     the error summary links to the first option (`firstChoiceId`).
 * Collaborators: ./ProblemReportForm.tsx, ../../components/ErrorSummary.tsx.
 * Tests: apps/web/test/features/problemReport/ProblemReportForm.test.tsx
 */
'use client';

import { ERROR_ICON, fieldErrorId } from '../../components/ErrorSummary';

/** What a question needs. */
export interface ProblemChoicesProps<T extends string> {
  /** The group's own id; each option's id starts with it. */
  readonly id: string;
  readonly legend: string;
  readonly values: readonly T[];
  readonly value: T | undefined;
  readonly onChange: (value: T) => void;
  /** The visible name of an option. */
  readonly label: (value: T) => string;
  /** What is wrong, when something is. */
  readonly error?: string;
  /** The question must be answered: assistive technology says so (the form itself checks it). */
  readonly required?: boolean;
}

/**
 * The id of a group's first option, which the error summary moves focus to.
 * @param id - The group's id.
 * @param values - The group's options.
 * @returns The first option's id.
 */
export const firstChoiceId = (id: string, values: readonly string[]): string => `${id}-${values[0] ?? ''}`;

/**
 * The radio group.
 * @param props - The question, its options, the chosen one, the change handler, the options' names, a problem and
 *   whether an answer is needed.
 * @returns The fieldset.
 */
export function ProblemChoices<T extends string>({
  id,
  legend,
  values,
  value,
  onChange,
  label,
  error,
  required = false,
}: ProblemChoicesProps<T>) {
  const errorId = fieldErrorId(id);
  return (
    <fieldset className="m-0 mb-6 border-0 p-0" aria-describedby={error ? errorId : undefined}>
      <legend className="font-bold">{legend}</legend>
      {error ? (
        <p id={errorId} className="m-0 font-bold text-hvl-feedback-incorrect-fg">
          <span aria-hidden="true">{ERROR_ICON} </span>
          {error}
        </p>
      ) : null}
      {values.map((option) => (
        <div key={option} className="flex min-h-6 items-center gap-2">
          <input
            type="radio"
            id={`${id}-${option}`}
            name={id}
            value={option}
            checked={option === value}
            required={required}
            onChange={() => onChange(option)}
          />
          <label htmlFor={`${id}-${option}`}>{label(option)}</label>
        </div>
      ))}
    </fieldset>
  );
}
