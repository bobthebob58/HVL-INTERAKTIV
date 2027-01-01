/**
 * Tests that every text of the help page's block in the locale files is one the page shows, and that the page's
 * sentences on what the service does not do say so in each language (D-198). A text taken out of the page's list of
 * sections, but left in the locale files, would leave the page saying less than its decision and ALU's review list say
 * it does, and no other test would notice; a sentence that lost its «not» would promise what the service does not do.
 *
 * Spec: PROD-018
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HELP_SECTIONS, type HelpBlock } from '../../src/features/info/helpSections';
import en from '../../src/i18n/locales/en.json';
import nb from '../../src/i18n/locales/nb.json';
import nn from '../../src/i18n/locales/nn.json';

/**
 * The texts shown outside the sections: the title, the introduction and the line on problems
 * (`app/(portal)/hjelp/page.tsx`), and the heading of the list of sections (`features/info/HelpSections.tsx`).
 */
const PAGE_KEYS = ['help.title', 'help.intro', 'help.problemLine', 'help.contentsHeading'];
const PAGE_FILES = ['../../src/app/(portal)/hjelp/page.tsx', '../../src/features/info/HelpSections.tsx'];
const BLOCKS = [
  ['nn', nn.help],
  ['nb', nb.help],
  ['en', en.help],
] as const;

/** Every key under a prefix of a nested block of texts. */
function keysUnder(prefix: string, block: object): string[] {
  return Object.entries(block).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}.${key}`] : keysUnder(`${prefix}.${key}`, value as object),
  );
}

/** Every message key a block shows. */
function keysOf(block: HelpBlock): readonly string[] {
  if (block.kind === 'terms') return block.terms.flatMap(({ term, text }) => [term, text]);
  return block.kind === 'subheading' ? [block.text] : block.texts;
}

/** The text of a key below `help.` in a locale's help block. */
const textOf = (block: object, key: string): unknown =>
  key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], block);

describe('[PROD-018] every help text is on the page', () => {
  it.each(BLOCKS)('[PROD-018] in %s: the page shows each text of the help block', (_locale, block) => {
    // Act
    const shown = new Set([
      ...PAGE_KEYS,
      ...HELP_SECTIONS.flatMap((section) => [section.heading, ...section.blocks.flatMap(keysOf)]),
    ]);
    // Assert
    expect(keysUnder('help', block).filter((key) => !shown.has(key))).toEqual([]);
  });

  it('[PROD-018] the texts outside the sections are ones the page’s files show', () => {
    const files = PAGE_FILES.map((file) => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n');
    expect(PAGE_KEYS.filter((key) => !files.includes(`t('${key}'`))).toEqual([]);
  });
});

// WHY: one row per sentence on what the service does not do, in nn, nb and en; the five sentences
//      `HelpSections.test.tsx` holds on the rendered page are not repeated here.
const SAYS_NOT = [
  [
    'importFiles2',
    /Programkode i fila blir ikkje brukt/,
    /Programkode i filen blir ikke brukt/,
    /code .* is not used/,
  ],
  [
    'importFiles3',
    /SVG-format blir ikkje teken imot/,
    /SVG-format blir ikke tatt imot/,
    /SVG format is not accepted/,
  ],
  [
    'importFiles4',
    /må du ta ho ut før du kan lagre/,
    /må du ta den ut før du kan lagre/,
    /must take it out before/,
  ],
  ['type.ImageHotspots', /gir ingen poeng/, /gir ingen poeng/, /gives no points/],
  [
    'canvasAssignmentNote',
    /utan oppgåver.* heller ingen/,
    /uten oppgaver.* heller ingen/,
    /without tasks.* no points/,
  ],
  [
    'canvasAssignmentWhen',
    /bok sender poeng først når/,
    /bok sender poeng først når/,
    /Book sends points only when/,
  ],
  ['canvasAssignmentWhen', /og som regel ingen om/, /og som regel ingen hvis/, /and as a rule none if/],
  [
    'canvasAssignmentWhen',
    /aktiv flate sender han aldri poeng/,
    /aktiv flate sender den aldri poeng/,
    /active surface mode it never sends points/,
  ],
  [
    'canvasAssignmentColumn',
    /Kolonne sender poeng først når alle oppgåvene som tel med, er ferdige/,
    /Kolonne sender poeng først når alle oppgavene som teller med, er ferdige/,
    /Column sends points only when all the tasks that count are finished/,
  ],
  [
    'canvasAssignmentColumn',
    /video med spørsmål undervegs tel med berre når han har eit innsendingsbilete, og er ferdig først når studenten har valt «Send inn svar» i/,
    /video med spørsmål underveis teller med bare når den har en svarskjerm, og er ferdig først når studenten har valgt «Send inn svar» i/,
    /Video with questions during the video counts only when it has a submit screen, and is finished only when the student has chosen “Submit Answers” in/,
  ],
  [
    'canvasAssignmentColumn',
    /med oppgåver tel med berre når «Skjul samandrag» er slått av, og er ferdig først når studenten har kome til oppsummeringslysbiletet/,
    /med oppgaver teller med bare når «Skjul sammendrag» er slått av, og er ferdig først når studenten har kommet til oppsummeringslysbildet/,
    /with tasks counts only when “Hide Summary Slide” is off, and is finished only when the student has reached the summary slide/,
  ],
  [
    'canvasAssignmentColumn',
    /aktiv flate blir ein slik presentasjon aldri ferdig, og då sender Kolonna aldri poeng/,
    /aktiv flate blir en slik presentasjon aldri ferdig, og da sender Kolonnen aldri poeng/,
    /active surface mode such a presentation is never finished, and the Column then never sends points/,
  ],
  [
    'canvasAssignmentColumn',
    /Tel videoen eller presentasjonen ikkje med, kjem poenga frå dei andre oppgåvene/,
    /Teller videoen eller presentasjonen ikke med, kommer poengene fra de andre oppgavene/,
    /If the video or the presentation does not count, the points come from the other tasks/,
  ],
] as const;

describe('[PROD-018] what the page says the service does not do', () => {
  it.each(SAYS_NOT)('[PROD-018] help.%s (row %#) says so in nn, nb and en', (key, ...sentences) => {
    expect(BLOCKS.map(([, block]) => textOf(block, key))).toEqual(
      sentences.map((sentence) => expect.stringMatching(sentence)),
    );
  });
});
