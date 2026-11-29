/**
 * ProblemReportForm — the four questions of «Har du problem med HVL Interaktiv?» and, once they are answered, the
 * e-mail the person sends from their own mail program.
 *
 * Why: a short, fixed set of questions gets what a developer needs to find a fault, and the person sends it
 *      themselves, so the service sends and stores nothing (PROD-015, D-156).
 * Spec: PROD-015, UD-013, UD-006
 * Invariants:
 *   - Nothing leaves the page: no request is made; the answers live in this component only. «Lag e-posten» is a plain
 *     button, not a submit button, so the browser cannot send the form itself, not even before React runs, when it
 *     is marked `aria-disabled` (the second read: a submit before hydration reloaded the page with answers in its
 *     address).
 *   - The first question and the description are needed; a missing one is listed in the error summary, which takes
 *     focus and links to its field, and the field names its message (UD-013).
 *   - The technical facts are read when the person asks for the e-mail (./technicalFacts.ts); the preview then
 *     follows every edit while both needed answers are there. When one goes missing the preview leaves, and it comes
 *     back, with new facts and the focus on its heading, only when the person asks again.
 *   - The two needed questions are `required` for assistive technology; the two others say «valfritt» in their name.
 *   - Typed text is held to its limit by the field (`maxLength`) and again by ./reportText.ts.
 * Collaborators: ../../app/(portal)/hjelp/problem/page.tsx, ./ProblemChoices.tsx, ./ProblemTextField.tsx, ./ReportPreview.tsx,
 *   ./reportText.ts, ./technicalFacts.ts, ../../components/ErrorSummary.tsx.
 * Tests: apps/web/test/features/problemReport/ProblemReportForm.test.tsx
 */
'use client';

import { type FormEvent, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { ErrorSummary, type FieldError } from '../../components/ErrorSummary';
import { cleanFreeText } from '../../config/typedText';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { firstChoiceId, ProblemChoices } from './ProblemChoices';
import { ProblemTextField } from './ProblemTextField';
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

/** Nothing to subscribe to: whether React runs never changes once it does. */
const NO_SUBSCRIPTION = (): (() => void) => () => undefined;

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
  // WHY: false while the page is the server's HTML and React hydrates it, true from then on, so until React runs the
  // button does nothing and says so (`aria-disabled`).
  const ready = useSyncExternalStore(
    NO_SUBSCRIPTION,
    () => true,
    () => false,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  // A11Y: WCAG 2.4.3: the preview's heading takes focus in the commit that shows it.
  useEffect(() => {
    if (focusRequest > 0) heading.current?.focus();
  }, [focusRequest]);
  const missing = (given: ProblemAnswers = answers): FieldError[] => [
    ...(given.task
      ? []
      : [{ fieldId: firstChoiceId(ids.task, PROBLEM_TASKS), message: t('problem.errorTask', locale) }]),
    ...(cleanFreeText(given.happened)
      ? []
      : [{ fieldId: ids.happened, message: t('problem.errorHappened', locale) }]),
  ];
  const change = (patch: Partial<ProblemAnswers>) => {
    const next = { ...answers, ...patch };
    setAnswers(next);
    if (missing(next).length > 0) setFacts(undefined);
  };
  const prepare = () => {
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
      <form noValidate onSubmit={(event: FormEvent) => event.preventDefault()}>
        <ProblemChoices
          id={ids.task}
          legend={t('problem.taskLegend', locale)}
          values={PROBLEM_TASKS}
          value={answers.task}
          onChange={(task) => change({ task })}
          label={(task) => t(`problem.task.${task}`, locale)}
          error={errorOf(firstChoiceId(ids.task, PROBLEM_TASKS))}
          required
        />
        <ProblemTextField
          id={ids.happened}
          label={t('problem.happenedLabel', locale)}
          hint={t('problem.happenedHint', locale, { max: HAPPENED_MAX })}
          max={HAPPENED_MAX}
          value={answers.happened}
          onChange={(happened) => change({ happened })}
          error={errorOf(ids.happened)}
          required
        />
        <ProblemTextField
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
        <button
          type="button"
          className="button-primary"
          aria-disabled={ready ? undefined : true}
          onClick={prepare}
        >
          {t('problem.prepare', locale)}
        </button>
      </form>
      {facts && complete ? (
        <ReportPreview address={address} text={reportText(answers, facts, locale)} headingRef={heading} />
      ) : null}
    </>
  );
}
