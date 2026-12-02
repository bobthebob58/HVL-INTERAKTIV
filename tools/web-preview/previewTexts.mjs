/**
 * previewTexts — the preview's own words in Nynorsk, Bokmål and English (D-184): the refusal of a save, the refusal
 * of the mappe's PDF, the placeholder in H5P's place and the chooser page.
 *
 * Why: the web app shows a refusal's message where it shows the server's messages, so a reviewer who presses a save
 *      button reads, in the page's language, that the preview saves nothing. The chooser says what the preview
 *      cannot show (NFR-008).
 * Spec: NFR-008
 * Invariants:
 *   - Every text exists in `nn`, `nb` and `en` (CLAUDE.md §1); `nn` is the default.
 *   - The texts are plain words, never markup: ./previewPages.mjs escapes them.
 * Collaborators: ./apiAnswers.mjs, ./previewPages.mjs, ./chooserPage.mjs.
 * Tests: tools/web-preview/test/webClient.test.mjs, tools/web-preview/test/previewPages.test.mjs
 */

/** The preview's texts, by language. */
export const PREVIEW_TEXTS = Object.freeze({
  nn: {
    readOnly: 'Dette er ei førehandsvising: ingenting blir lagra.',
    pdf: 'PDF-fila blir ikkje laga i førehandsvisinga. Last ned Markdown-fila i staden.',
    studioBroken: 'Studiotekstane i content/ har feil. Sjå lista på valsida i førehandsvisinga.',
    placeholderTitle: 'H5P-spelaren er ikkje med i førehandsvisinga',
    placeholderBody:
      'Her viser HVL Interaktiv aktiviteten i H5P. Førehandsvisinga har ikkje H5P, så du ser berre plassen han får.',
    chooserTitle: 'Førehandsvising av HVL Interaktiv',
    chooserIntro:
      'Her ser du sidene til HVL Interaktiv med prøvedata, utan innlogging. Vel kven du er, kva språk du vil ha og kva side du vil opne.',
    who: 'Kven er du?',
    language: 'Språk',
    page: 'Side',
    canvasNote: 'Ein student eller lærar i Canvas opnar alltid aktiviteten «Celler og vev».',
    submit: 'Opne sida',
    limitsTitle: 'Dette kan ikkje førehandsvisinga',
    limits: [
      'Ingenting blir lagra. Ein knapp som lagrar, viser ei melding om det.',
      'H5P-spelaren og H5P-redigeringa er ein tom plass med ein merknad.',
      'PDF-fila av mappa blir ikkje laga. Markdown-fila og CSV-fila frå Innsikt er små prøvefiler.',
      'Svara er faste prøvedata, ikkje frå tenaren. Førehandsvisinga viser korleis sidene ser ut og verkar, ikkje at tenaren gjer rett.',
      'I portalen er språket alltid nynorsk. Her kan du òg sjå sidene på bokmål og engelsk, slik ei lenke med språk eller ei opning frå Canvas viser dei.',
    ],
    mappeFile: 'mappe-forehandsvising.md',
    mappeTitle: 'Pedagogisk mappe (førehandsvising)',
    mappeIntro: 'Dette er ei prøvefil frå førehandsvisinga av HVL Interaktiv.',
    mappeActivities: 'Aktivitetar',
    problemsTitle: 'Feil i studiotekstane (content/)',
    pages: {
      start: 'Startsida',
      activity: 'Ein aktivitet med Innsikt',
      newActivity: 'Ny aktivitet',
      studio: 'Læringsdesign',
      planner: 'Planleggjaren',
      bank: 'Innhaldsbanken',
      mappe: 'Mappa',
      admin: 'Administrasjon',
      help: 'Hjelp',
      privacy: 'Personvern',
    },
  },
  nb: {
    readOnly: 'Dette er en forhåndsvisning: ingenting blir lagret.',
    pdf: 'PDF-filen blir ikke laget i forhåndsvisningen. Last ned Markdown-filen i stedet.',
    studioBroken: 'Studiotekstene i content/ har feil. Se listen på valgsiden i forhåndsvisningen.',
    placeholderTitle: 'H5P-spilleren er ikke med i forhåndsvisningen',
    placeholderBody:
      'Her viser HVL Interaktiv aktiviteten i H5P. Forhåndsvisningen har ikke H5P, så du ser bare plassen den får.',
    chooserTitle: 'Forhåndsvisning av HVL Interaktiv',
    chooserIntro:
      'Her ser du sidene til HVL Interaktiv med prøvedata, uten innlogging. Velg hvem du er, hvilket språk du vil ha og hvilken side du vil åpne.',
    who: 'Hvem er du?',
    language: 'Språk',
    page: 'Side',
    canvasNote: 'En student eller lærer i Canvas åpner alltid aktiviteten «Celler og vev».',
    submit: 'Åpne siden',
    limitsTitle: 'Dette kan ikke forhåndsvisningen',
    limits: [
      'Ingenting blir lagret. En knapp som lagrer, viser en melding om det.',
      'H5P-spilleren og H5P-redigeringen er en tom plass med en merknad.',
      'PDF-filen av mappen blir ikke laget. Markdown-filen og CSV-filen fra Innsikt er små prøvefiler.',
      'Svarene er faste prøvedata, ikke fra serveren. Forhåndsvisningen viser hvordan sidene ser ut og virker, ikke at serveren gjør riktig.',
      'I portalen er språket alltid nynorsk. Her kan du også se sidene på bokmål og engelsk, slik en lenke med språk eller en åpning fra Canvas viser dem.',
    ],
    mappeFile: 'mappe-forhandsvisning.md',
    mappeTitle: 'Pedagogisk mappe (forhåndsvisning)',
    mappeIntro: 'Dette er en prøvefil fra forhåndsvisningen av HVL Interaktiv.',
    mappeActivities: 'Aktiviteter',
    problemsTitle: 'Feil i studiotekstene (content/)',
    pages: {
      start: 'Startsiden',
      activity: 'En aktivitet med Innsikt',
      newActivity: 'Ny aktivitet',
      studio: 'Læringsdesign',
      planner: 'Planleggeren',
      bank: 'Innholdsbanken',
      mappe: 'Mappen',
      admin: 'Administrasjon',
      help: 'Hjelp',
      privacy: 'Personvern',
    },
  },
  en: {
    readOnly: 'This is a preview: nothing is saved.',
    pdf: 'The PDF is not made in the preview. Download the Markdown file instead.',
    studioBroken: 'The studio texts in content/ have errors. See the list on the preview’s choice page.',
    placeholderTitle: 'The H5P player is not part of the preview',
    placeholderBody:
      'Here HVL Interaktiv shows the activity in H5P. The preview has no H5P, so you see only the space it takes.',
    chooserTitle: 'Preview of HVL Interaktiv',
    chooserIntro:
      'Here you see the pages of HVL Interaktiv with sample data, without signing in. Choose who you are, the language and the page to open.',
    who: 'Who are you?',
    language: 'Language',
    page: 'Page',
    canvasNote: 'A student or teacher in Canvas always opens the activity «Celler og vev».',
    submit: 'Open the page',
    limitsTitle: 'What the preview cannot do',
    limits: [
      'Nothing is saved. A button that saves shows a message saying so.',
      'The H5P player and the H5P editor are an empty space with a note.',
      'The portfolio PDF is not made. The Markdown file and the Innsikt CSV file are small sample files.',
      'The answers are fixed sample data, not from the server. The preview shows how the pages look and behave, not that the server is right.',
      'In the portal the language is always Nynorsk. Here you can also see the pages in Bokmål and English, as a link with a language or a launch from Canvas shows them.',
    ],
    mappeFile: 'portfolio-preview.md',
    mappeTitle: 'Teaching portfolio (preview)',
    mappeIntro: 'This is a sample file from the preview of HVL Interaktiv.',
    mappeActivities: 'Activities',
    problemsTitle: 'Errors in the studio texts (content/)',
    pages: {
      start: 'Start page',
      activity: 'An activity with Innsikt',
      newActivity: 'New activity',
      studio: 'Learning design',
      planner: 'The planner',
      bank: 'The content bank',
      mappe: 'The portfolio',
      admin: 'Administration',
      help: 'Help',
      privacy: 'Privacy',
    },
  },
});

/** The language names on the chooser, each in its own language. */
export const LANGUAGE_NAMES = Object.freeze({ nn: 'Nynorsk', nb: 'Bokmål', en: 'English' });

/**
 * The texts of a language, Nynorsk for anything else.
 * @param {string | undefined} locale - `nn`, `nb` or `en`.
 * @returns {typeof PREVIEW_TEXTS.nn} The texts.
 */
export const textsOf = (locale) => PREVIEW_TEXTS[locale] ?? PREVIEW_TEXTS.nn;
