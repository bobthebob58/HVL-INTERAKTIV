/**
 * ChoiceQuestion — INS-003 for one choice question: how many learners chose each option first, whether the option is
 * right or wrong in words and an icon, and the teacher's own feedback by each wrong option, as a summary sentence, a
 * bar chart and a data table.
 *
 * Why: INS-003 shows the distribution across options with the teacher's feedback for each wrong option next to it, so
 *      the seminar can start from the commonest misconception. INS-008 gives the chart a visible table and a summary;
 *      UD-003 and CLAUDE.md §1 never let right or wrong rest on colour: «✓ Riktig» and «✗ Feil» are written out.
 * Spec: INS-003, INS-008, INS-006, UD-003, UD-010
 * Invariants:
 *   - A suppressed count (fewer than k learners, or hidden so a total cannot reveal it) has no bar and shows «< k».
 *   - Bars are a share of the learners who answered, or of the largest shown count when that total is hidden.
 *   - «Ingen av alternativa» (first answers that name no current option) has a row only when it is not 0.
 *   - The icons are `aria-hidden`; the words carry the meaning.
 *   - The option and feedback texts carry the activity's language (UD-010), in the table, the chart's labels, the
 *     summary and the caption (only the quoted part, ./quotedText.tsx); «Inga tilbakemelding» does not.
 * Collaborators: ./BarChart.tsx, ./ScrollTable.tsx, ./CellValue.tsx, ./insightSummaries.ts, ./quotedText.tsx,
 *   ./MisconceptionSection.tsx.
 * Tests: apps/web/test/features/insight/InsightMisconceptions.test.tsx,
 *   apps/web/test/features/insight/InsightQuotedLanguage.test.tsx
 */
'use client';

import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { useAuthoredLang } from './authoredLanguage';
import { BarChart, SOLID, type ChartRow } from './BarChart';
import { CellValue } from './CellValue';
import { cellText, shownValue, type AnyCell, KIND } from './insightFormat';
import type { ChoiceMisconception } from './insightReportShape';
import { choiceSummary } from './insightSummaries';
import { Quoted, quotedSentence } from './quotedText';
import { CORNER_CELL, DATA_CELL, HEAD_CELL, ROW_HEAD_CELL, ScrollTable } from './ScrollTable';

/** The icon before a right and a wrong option (UD-003); always followed by its word. */
export const OPTION_ICON = { correct: '✓', wrong: '✗' } as const;

/**
 * The length of each bar: a share of the shown total, else of the largest shown count.
 * @param total - The learners who answered.
 * @param cells - The counts drawn.
 * @returns The divisor, at least 1.
 */
export function barBase(total: AnyCell, cells: readonly AnyCell[]): number {
  const largest = Math.max(0, ...cells.map((cell) => shownValue(cell) ?? 0));
  return Math.max(1, shownValue(total) ?? largest);
}

/**
 * One choice question's distribution.
 * @param props - The question, its name for the table's caption (its text, or its place when it has none), whether
 *   that name is the question's own text, and k.
 * @returns The figure.
 */
export function ChoiceQuestion({
  question,
  name,
  authored,
  k,
}: {
  readonly question: ChoiceMisconception;
  readonly name: string;
  /** False when `name` is a fallback (a question without text), which the caption never marks. */
  readonly authored: boolean;
  readonly k: number;
}) {
  const locale = useLocale();
  const lang = useAuthoredLang();
  const caption = quotedSentence(
    'insight.choice.caption',
    locale,
    { question: name },
    authored ? 'question' : undefined,
  );
  const showNoAnswer = shownValue(question.noAnswer) !== 0;
  const rowsOf = [
    ...question.options.map((option) => ({
      key: `o${option.index}`,
      label: option.text,
      cell: option.learners,
      authored: true,
    })),
    ...(showNoAnswer
      ? [
          {
            key: 'none',
            label: t('insight.choice.noAnswer', locale),
            cell: question.noAnswer,
            authored: false,
          },
        ]
      : []),
  ];
  const base = barBase(
    question.learners,
    rowsOf.map((row) => row.cell),
  );
  const rows: ChartRow[] = rowsOf.map((row) => {
    const value = shownValue(row.cell);
    return {
      key: row.key,
      label: row.label,
      authored: row.authored,
      bars: [
        {
          pattern: SOLID,
          fraction: value === undefined ? undefined : value / base,
          text: cellText(row.cell, 'count', k, locale),
        },
      ],
    };
  });
  return (
    <figure className="m-0 mb-4">
      <figcaption className="mb-2 font-bold">
        <Quoted value={choiceSummary(question, locale)} />
      </figcaption>
      <BarChart rows={rows} />
      <ScrollTable caption={<Quoted value={caption} />}>
        <thead>
          <tr>
            <th scope="col" className={CORNER_CELL}>
              {t('insight.choice.colOption', locale)}
            </th>
            <th scope="col" className={HEAD_CELL}>
              {t('insight.choice.colCorrect', locale)}
            </th>
            <th scope="col" className={HEAD_CELL}>
              {t('insight.choice.colLearners', locale)}
            </th>
            <th scope="col" className={HEAD_CELL}>
              {t('insight.choice.colFeedback', locale)}
            </th>
          </tr>
        </thead>
        <tbody>
          {question.options.map((option) => (
            <tr key={option.index}>
              <th scope="row" className={ROW_HEAD_CELL} lang={lang}>
                {option.text}
              </th>
              <td className={DATA_CELL}>
                <span
                  className={`font-bold ${option.correct ? 'text-hvl-feedback-correct-fg' : 'text-hvl-feedback-incorrect-fg'}`}
                >
                  <span aria-hidden="true">{option.correct ? OPTION_ICON.correct : OPTION_ICON.wrong} </span>
                  {t(option.correct ? 'insight.choice.correct' : 'insight.choice.wrong', locale)}
                </span>
              </td>
              <td className={DATA_CELL}>
                <CellValue cell={option.learners} kind={KIND.count} k={k} />
              </td>
              <td className={DATA_CELL}>
                {option.correct ? null : option.feedback ? (
                  <span lang={lang}>{option.feedback}</span>
                ) : (
                  t('insight.choice.noFeedback', locale)
                )}
              </td>
            </tr>
          ))}
          {showNoAnswer ? (
            <tr>
              <th scope="row" className={ROW_HEAD_CELL}>
                {t('insight.choice.noAnswer', locale)}
              </th>
              <td className={DATA_CELL} />
              <td className={DATA_CELL}>
                <CellValue cell={question.noAnswer} kind={KIND.count} k={k} />
              </td>
              <td className={DATA_CELL} />
            </tr>
          ) : null}
        </tbody>
      </ScrollTable>
    </figure>
  );
}
