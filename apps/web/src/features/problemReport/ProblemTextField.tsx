/**
 * ProblemTextField — one written question of the problem report: its label, a hint with the limit, a problem when
 * there is one, and the text area.
 *
 * Why: two of the four questions are written answers with the same parts (PROD-015, UD-013); one component keeps
 *      their labels, hints and errors wired the same way.
 * Spec: PROD-015, UD-013, UD-003
 * Invariants:
 *   - The hint, and the problem when there is one, describe the field (`aria-describedby`); the problem has the ✗ icon
 *     and text, never colour alone, and the field is `aria-invalid`.
 *   - The field holds at most `max` characters; a needed answer is `required`, for assistive technology.
 * Collaborators: ./ProblemReportForm.tsx, ../../components/ErrorSummary.tsx.
 * Tests: apps/web/test/features/problemReport/ProblemReportForm.test.tsx
 */
'use client';

import { ERROR_ICON, fieldErrorId } from '../../components/ErrorSummary';

/** One written question: its field, its texts, its limit and its answer. */
export interface TextQuestion {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly max: number;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly error?: string;
  readonly required?: boolean;
}

/**
 * The written question.
 * @param props - The field's id, label, hint, limit, value, change handler, problem and whether it is needed.
 * @returns The label, hint, problem and text area.
 */
export function ProblemTextField({
  id,
  label,
  hint,
  max,
  value,
  onChange,
  error,
  required = false,
}: TextQuestion) {
  const hintId = `${id}-hint`;
  return (
    <div className="mb-6">
      <label htmlFor={id} className="block font-bold">
        {label}
      </label>
      <p id={hintId} className="m-0">
        {hint}
      </p>
      {error ? (
        <p id={fieldErrorId(id)} className="m-0 font-bold text-hvl-feedback-incorrect-fg">
          <span aria-hidden="true">{ERROR_ICON} </span>
          {error}
        </p>
      ) : null}
      <textarea
        id={id}
        value={value}
        rows={4}
        maxLength={max}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${hintId} ${fieldErrorId(id)}` : hintId}
        onChange={(event) => onChange(event.target.value)}
        className={`mt-1 block w-full rounded border-2 bg-hvl-surface p-2 ${
          error ? 'border-hvl-feedback-incorrect-border' : 'border-hvl-ink-muted'
        }`}
      />
    </div>
  );
}
