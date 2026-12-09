/**
 * Tests that name each H5P text that `content/h5p-tekstar/` corrects or adds (D-193), with
 * the text it must have: the texts that said something else than the button or setting does, the entries added where
 * H5P's own Norwegian is wrong or partly English, and the slips in the Nynorsk file. Each is read through the loaders
 * the H5P engine is built from, so a row holds what reaches an author or a learner, not only what a file says.
 *
 * Why: they were found by reading several thousand texts once; a later edit could bring one back unseen.
 * Spec: H5P-008
 */
import { beforeAll, describe, expect, it } from 'vitest';
import {
  OVERLAY_LANGUAGES,
  type LanguageOverlay,
  type OverlayEdit,
  type OverlayLanguage,
} from '../../../src/h5p/languageOverlay/languageOverlay.js';
import {
  loadH5pServerTexts,
  type H5pServerTextsByLanguage,
} from '../../../src/learningDesign/content/h5pServerTextsContent.js';
import { loadLanguageOverlay } from '../../../src/learningDesign/content/h5pTextsContent.js';
import { FIELD_TEXT_GROUPS } from '../../../src/learningDesign/content/h5pTextsYaml.js';

/** Texts by language and library; each entry is named as its YAML file names it, by its group and its key. */
type Texts = Partial<Record<OverlayLanguage, Record<string, Record<string, string>>>>;

/** A. Texts that said something else than the button or setting does. */
const CORRECTED: Texts = {
  nn: {
    'H5PEditor.CoursePresentation 1.26': { 'libraryStrings opacity': 'Opasitet' },
    'H5P.TrueFalse 1.8': {
      // WHY: the learner's two buttons say «Rett» (True) and «Feil» (False) in Nynorsk; the editor names
      // them by those words.
      'options correct=true': 'Rett',
      'labels l10n.trueText': 'Namn på «Rett»-knappen',
      'labels l10n.falseText': 'Namn på «Feil»-knappen',
    },
    'H5P.ImageHotspots 1.11': {
      'options globalIcon=times': 'Kryss',
      'options hotspots[].hotspotIcon=times': 'Kryss',
      'labels hotspots[].hotspotColor': 'Farge på klikkpunktet',
    },
    // WHY: the editor names the time fields by what the learner meets: a place in the video, not
    // «tidsbruk» (time spent).
    'H5P.InteractiveVideo 1.28': {
      'defaults l10n.currentTime': 'Tidspunkt i videoen:',
      'defaults l10n.totalTime': 'Lengda på videoen:',
      'labels l10n.currentTime': 'Tekst framfor tidspunktet i videoen',
      'labels l10n.totalTime': 'Tekst framfor lengda på videoen',
      'labels l10n.hours': 'Ordet for timar når ei tid blir lesen opp',
      'labels l10n.minutes': 'Ordet for minutt når ei tid blir lesen opp',
      'labels l10n.seconds': 'Ordet for sekund når ei tid blir lesen opp',
    },
    'H5P.InteractiveBook 1.15': { 'defaults restartLabel': 'Start på nytt' },
    'H5P.CoursePresentation 1.28': {
      'options presentation.slides[].elements[].goToSlideType=next': 'Neste side',
    },
  },
  nb: {
    'H5P.ImageHotspots 1.11': {
      'options globalIcon=times': 'Kryss',
      'options globalIcon=check': 'Hake',
      'options hotspots[].hotspotIcon=times': 'Kryss',
      'options hotspots[].hotspotIcon=check': 'Hake',
      'labels hotspots[].hotspotColor': 'Farge på klikkpunktet',
    },
    // WHY: H5P's own Bokmål has the same three faults as its Nynorsk, and one in the video player's messages.
    // WHY: the editor names each of the three fields by the text the learner meets, not by H5P's own word.
    'H5P.InteractiveVideo 1.28': {
      'defaults l10n.currentTime': 'Tidspunkt i videoen:',
      'defaults l10n.totalTime': 'Lengden på videoen:',
      'labels l10n.currentTime': 'Tekst foran tidspunktet i videoen',
      'labels l10n.totalTime': 'Tekst foran lengden på videoen',
      'labels l10n.hours': 'Ordet for timer når en tid leses opp',
      'labels l10n.minutes': 'Ordet for minutter når en tid leses opp',
      'labels l10n.seconds': 'Ordet for sekunder når en tid leses opp',
    },
    'H5P.InteractiveBook 1.15': {
      'defaults restartLabel': 'Start på nytt',
      'labels restartLabel': 'Navn på «Start på nytt»-knappen',
      'labels behaviour.enableRetry': 'Slå på «Start på nytt»-knappen',
    },
    'H5P.Video 1.6': { 'defaults l10n.mediaEncrypted': 'Mediet er kryptert.' },
  },
};

/** B. Entries added where H5P's own Norwegian is wrong or partly English and HVL's files had none. */
const ADDED: Texts = {
  nn: {
    'H5P.BranchingScenario 1.10': { 'defaults branchingScenario.l10n.backButtonText': 'Tilbake' },
    'H5P.InteractiveVideo 1.28': {
      'defaults l10n.endCardTableRowSummaryWithScore':
        'Du fekk @score av @total poeng for @question, som kom etter @minutes minutt og @seconds sekund.',
    },
    'H5P.DocumentationTool 1.8': { 'defaults i10n.previousLabel': 'Førre steg i dokumentasjonen' },
    'H5P.GoalsAssessmentPage 1.4': { 'defaults noGoalsText': 'Du har ikkje valt mål enno.' },
  },
  nb: {
    'H5P.BranchingScenario 1.10': {
      'defaults branchingScenario.l10n.backButtonText': 'Tilbake',
      'labels branchingScenario.l10n.backButtonText':
        'Tekst på tilbake-knappen på hvert innhold og forgreningsspørsmål',
    },
    'H5P.Blanks 1.14': { 'defaults confirmCheck.confirmLabel': 'Ferdig' },
    'H5P.DocumentationTool 1.8': {
      'defaults i10n.previousLabel': 'Forrige steg i dokumentasjonen',
      'defaults i10n.nextLabel': 'Neste steg i dokumentasjonen',
    },
  },
};

/** C. Slips in the Nynorsk file: Bokmål forms and one misspelling. */
const SLIPS: Texts = {
  nn: {
    'H5P.Video 1.6': { 'defaults l10n.mediaEncrypted': 'Mediet er kryptert.' },
    'H5P.Timeline 1.1': { 'descriptions timeline.asset.caption': 'Skriv biletteksten her' },
    'H5PEditor.BranchingScenario 1.5': {
      'libraryStrings dropzone': 'Sleppsone',
      'libraryStrings dragIconFromMenu':
        'Dra ikona frå menyen til venstre ned i sleppsona nedanfor for å lage innhald',
      'libraryStrings tooltipInfo': 'Lag nytt innhald ved å dra det ned i sleppsonene til høgre',
      'libraryStrings tooltipReuse': 'Dra inn i ei sleppsone for å setje inn innhald frå utklippstavla',
      'libraryStrings newBQOnDropzone':
        'Slepp her for å lage eit nytt forgreiningsspørsmål. Det som ligg under denne sleppsona, blir knytt til det første alternativet.',
      'libraryStrings pastedBQOnDropzone':
        'Slepp her for å lime inn «:newContentTypeName». Det som ligg under denne sleppsona, blir knytt til det første alternativet.',
    },
  },
};

/** The Bokmål licence and metadata forms' example, one work: Edvard Munch, «Skrik», 1893 to 1910 (group, key, text). */
const SERVER_TEXTS_NB = [
  ['copyright-semantics', 'years-placeholder', '1893 - 1910'],
  ['copyright-semantics', 'title-placeholder', 'Skrik'],
  ['metadata-semantics', 'title-placeholder', 'Skrik'],
] as const;

/** One row per text: its language, library, entry and text. */
const rowsOf = (texts: Texts) =>
  OVERLAY_LANGUAGES.flatMap((language) =>
    Object.entries(texts[language] ?? {}).flatMap(([library, entries]) =>
      Object.entries(entries).map(([entry, text]) => [language, library, entry, text] as const),
    ),
  );

/** The group and key an overlay edit has in its YAML file, e.g. `options correct=true`. */
function entryOf(edit: OverlayEdit): string {
  if (edit.kind === 'libraryString') return `libraryStrings ${edit.key}`;
  if (edit.kind === 'option') return `options ${edit.path}=${edit.value}`;
  const group = FIELD_TEXT_GROUPS.find(([, property]) => property === edit.property)?.[0];
  return `${group} ${edit.path}`;
}

describe('[H5P-008] the H5P texts corrected and added after the review (D-193)', () => {
  let overlay: LanguageOverlay;
  let serverTexts: H5pServerTextsByLanguage;
  beforeAll(() => {
    overlay = loadLanguageOverlay();
    serverTexts = loadH5pServerTexts();
  });

  /** HVL's texts for one entry in the engine's overlay: exactly one, unless the entry is missing or repeated. */
  const textsOf = (language: OverlayLanguage, library: string, entry: string): string[] =>
    (overlay.edits[library]?.[language] ?? [])
      .filter((edit) => entryOf(edit) === entry)
      .map((edit) => edit.text);

  it.each(rowsOf(CORRECTED))(
    '[H5P-008] says what the button or setting does: %s %s %s is «%s»',
    (language, library, entry, text) => {
      expect(textsOf(language, library, entry)).toEqual([text]);
    },
  );

  it.each(rowsOf(ADDED))(
    '[H5P-008] has an entry where H5P’s own Norwegian is wrong or partly English: %s %s %s is «%s»',
    (language, library, entry, text) => {
      expect(textsOf(language, library, entry)).toEqual([text]);
    },
  );

  it.each(rowsOf(SLIPS))(
    '[H5P-008] is written in Nynorsk: %s %s %s is «%s»',
    (language, library, entry, text) => {
      expect(textsOf(language, library, entry)).toEqual([text]);
    },
  );

  it.each(SERVER_TEXTS_NB)(
    '[H5P-008] the Bokmål forms’ example is Munch’s «Skrik»: nb %s %s is «%s»',
    (group, key, text) => {
      expect(serverTexts.nb?.[group]?.[key]).toBe(text);
    },
  );
});
