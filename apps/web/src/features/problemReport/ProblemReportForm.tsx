/**
 * ProblemReportForm — the four questions of «Har du problem med HVL Interaktiv?» and, once they are answered, the
 * e-mail the person sends from their own mail program.
 *
 * Why: a short, fixed set of questions gets what a developer needs to find a fault, and the person sends it
 *      themselves, so the service sends and stores nothing (PROD-015, D-156).
 * Spec: PROD-015, UD-013, UD-006
 * Invariants:
 *   - Nothing leaves the page: no request is made; the answers live in this component only.
 *   - The first question and the description are needed; a missing one is listed in the error summary, which takes
 *     focus and links to its field, and the field names its message (UD-013).
 *   - The technical facts are read when the person asks for the e-mail (./technicalFacts.ts); the preview then
 *     follows every edit while both needed answers are there, and leaves when one goes missing.
 *   - Typed text is held to its limit by the field (`maxLength`) and again by ./reportText.ts.
 * Collaborators: ../../app/(portal)/hjelp/problem/page.tsx, ./ProblemChoices.tsx, ./ReportPreview.tsx,
 *   ./reportText.ts, ./technicalFacts.ts, ../../components/ErrorSummary.tsx.
 * Tests: apps/web/test/features/problemReport/ProblemReportForm.test.tsx
 */
'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ERROR_ICON, ErrorSummary, fieldErrorId, type FieldError } from '../../components/ErrorSummary';
import { cleanFreeText } from '../../config/typedText';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { firstChoiceId, ProblemChoices } from './ProblemChoices';
import { ReportPreview } from './ReportPreview';
import {
  EXPECTED_MAX,
  HAPPENED_MAX,
  PROBLEM_RECURS,
  PROBLEM_TASKS,
  reportText,
  type ProblemAnswers,
  type TechnicalFacts,
} from './reportText';
import { technicalFacts } from './technicalFacts';

/** One text question: its field, its texts and its limit. */
interface TextQuestion {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly max: number;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly error?: string;
}

function TextField({ id, label, hint, max, value, onChange, error }: TextQuestion) {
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

/**
 * The form.
 * @param props - HVL's support address and the path of the page the person came from, when there is one.
 * @returns The questions, and the e-mail once they are answered.
 */
export function ProblemReportForm({ address, from }: { readonly address: string; readonly from?: string }) {
  const locale = useLocale();
  const id = useId();
  const ids = {
    task: `${id}-task`,
    happened: `${id}-happened`,
    expected: `${id}-expected`,
    recurs: `${id}-recurs`,
  };
  const [answers, setAnswers] = useState<ProblemAnswers>({ happened: '', expected: '' });
  const [errors, setErrors] = useState<readonly FieldError[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [facts, setFacts] = useState<TechnicalFacts>();
  const [focusRequest, setFocusRequest] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  // A11Y: WCAG 2.4.3: the preview's heading takes focus in the commit that shows it.
  useEffect(() => {
    if (focusRequest > 0) heading.current?.focus();
  }, [focusRequest]);
  const change = (patch: Partial<ProblemAnswers>) => setAnswers((current) => ({ ...current, ...patch }));
  const missing = (): FieldError[] => [
    ...(answers.task
      ? []
      : [{ fieldId: firstChoiceId(ids.task, PROBLEM_TASKS), message: t('problem.errorTask', locale) }]),
    ...(cleanFreeText(answers.happened)
      ? []
      : [{ fieldId: ids.happened, message: t('problem.errorHappened', locale) }]),
  ];
  const prepare = (event: FormEvent) => {
    event.preventDefault();
    const found = missing();
    setErrors(found);
    setAttempt((count) => count + 1);
    if (found.length > 0) return setFacts(undefined);
    const browser = {
      userAgent: navigator.userAgent,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
    };
    setFacts(technicalFacts({ locale, page: from, now: new Date(), browser }));
    setFocusRequest((count) => count + 1);
  };
  const errorOf = (fieldId: string) => errors.find((error) => error.fieldId === fieldId)?.message;
  const complete = missing().length === 0;
  return (
    <>
      <p>{t('problem.intro', locale)}</p>
      <p className="font-bold">{t('problem.privacy', locale)}</p>
      {errors.length > 0 ? <ErrorSummary key={attempt} errors={errors} /> : null}
      <form noValidate onSubmit={prepare}>
        <ProblemChoices
          id={ids.task}
          legend={t('problem.taskLegend', locale)}
          values={PROBLEM_TASKS}
          value={answers.task}
          onChange={(task) => change({ task })}
          label={(task) => t(`problem.task.${task}`, locale)}
          error={errorOf(firstChoiceId(ids.task, PROBLEM_TASKS))}
        />
        <TextField
          id={ids.happened}
          label={t('problem.happenedLabel', locale)}
          hint={t('problem.happenedHint', locale, { max: HAPPENED_MAX })}
          max={HAPPENED_MAX}
          value={answers.happened}
          onChange={(happened) => change({ happened })}
          error={errorOf(ids.happened)}
        />
        <TextField
          id={ids.expected}
          label={t('problem.expectedLabel', locale)}
          hint={t('problem.expectedHint', locale, { max: EXPECTED_MAX })}
          max={EXPECTED_MAX}
          value={answers.expected}
          onChange={(expected) => change({ expected })}
        />
        <ProblemChoices
          id={ids.recurs}
          legend={t('problem.recursLegend', locale)}
          values={PROBLEM_RECURS}
          value={answers.recurs}
          onChange={(recurs) => change({ recurs })}
          label={(recurs) => t(`problem.recurs.${recurs}`, locale)}
        />
        <h2>{t('problem.screenshotHeading', locale)}</h2>
        <p>{t('problem.screenshot1', locale)}</p>
        <button type="submit" className="button-primary">
          {t('problem.prepare', locale)}
        </button>
      </form>
      {facts && complete ? (
        <ReportPreview address={address} text={reportText(answers, facts, locale)} headingRef={heading} />
      ) : null}
    </>
  );
}
