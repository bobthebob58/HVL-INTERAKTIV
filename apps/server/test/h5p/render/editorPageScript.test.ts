/**
 * Unit tests for the pure parts of the editor page's scripts (src/h5p/render/client/editorSaveRequests.js, used by
 * editorPage.js), run without a browser: the status text of a refused save (the server's reason, or the page's own
 * for a blocked save of a published activity and for a save that lost its turn) and the errors it lists with "Gå til
 * feltet" (Go to the field).
 *
 * Spec: PROD-003, UD-013
 */
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '../../../src/i18n/translate.js';
import { runClientScripts } from './clientScripts.js';

interface Messages {
  readonly failed: string;
  readonly blockedErrors?: string;
  readonly blocked?: string;
  readonly saveBusy?: string;
}

interface EditorScript {
  hvliSaveFailureText(status: number, body: unknown, messages: Messages): string;
  hvliOpenErrors(body: unknown): { readonly path: string }[];
}

// WHY: the page loads these in this order (../../../src/h5p/render/editorPage.ts); all define page-level functions.
const SCRIPTS = [
  'editorFieldReveal.js',
  'editorFields.js',
  'editorSession.js',
  'editorSaveRequests.js',
  'editorDialog.js',
  'editorSaveChoice.js',
  'editorOutdated.js',
  'editorSaveAnswers.js',
  'editorErrorList.js',
  'editorStatus.js',
  'editorStart.js',
  'editorTypeChoices.js',
  'editorTypeRequests.js',
  'editorFormValues.js',
  'editorUnsaved.js',
  'editorPage.js',
];

/** Runs the script where no editor page exists: it defines its functions and starts nothing. */
const script = () =>
  runClientScripts<EditorScript>(SCRIPTS, { window: {}, document: { getElementById: () => null } });

const MESSAGES: Messages = {
  failed: 'Klarte ikkje å lagre.',
  blockedErrors: 'Feil som treng merksemd: {{count}}.',
};
const finding = (severity: string, acknowledged = false) => ({
  ruleId: 'V-IMG-ALT',
  severity,
  path: 'alt',
  message: 'Bildet manglar alternativ tekst.',
  acknowledgement: acknowledged ? { reason: 'Kjem', at: '2026-10-23T12:00:00.000Z' } : null,
});
// The server's own text for a blocked save, as the content API sends it (default locale nn).
const SERVER_TEXT = t('error.publishedSaveBlocked');
const blocked = (findings: unknown[]) => ({
  success: false,
  errorCode: 'hvl:published-save-blocked',
  httpStatusCode: 409,
  message: SERVER_TEXT,
  findings,
});

describe('[PROD-003] the editor page announces why a save of a published activity was refused', () => {
  it('[PROD-003] gives the server’s message and how many errors still need a fix or a reason', () => {
    // Arrange
    const body = blocked([finding('error'), finding('error'), finding('error', true), finding('warning')]);
    // Act
    const text = script().hvliSaveFailureText(409, body, MESSAGES);
    // Assert
    expect(text).toBe(`${SERVER_TEXT} Feil som treng merksemd: 2.`);
  });

  it('[UD-013] without a count text from the server, gives the server’s message alone', () => {
    const text = script().hvliSaveFailureText(409, blocked([finding('error')]), { failed: 'Feil.' });
    expect(text).toBe(SERVER_TEXT);
  });

  it('[PROD-003] gives the page’s own blocked-save text, so Canvas is not told to unpublish', () => {
    const messages = { ...MESSAGES, blocked: 'Rett feila som er lista under, og lagre på nytt.' };
    const text = script().hvliSaveFailureText(409, blocked([finding('error')]), messages);
    expect(text).toBe('Rett feila som er lista under, og lagre på nytt. Feil som treng merksemd: 1.');
  });

  it('[PROD-003] hands over the errors no one has explained, for the list with "Gå til feltet"', () => {
    // Arrange
    const body = blocked([finding('error'), finding('error', true), finding('warning')]);
    // Act
    const open = script().hvliOpenErrors(body);
    // Assert
    expect(open).toEqual([finding('error')]);
    expect(
      script().hvliOpenErrors({ errorCode: 'hvl:content-changed', findings: [finding('error')] }),
    ).toEqual([]);
    expect(script().hvliOpenErrors(null)).toEqual([]);
  });

  it.each([
    [401, 'hvl:session-expired', 'Økta di har gått ut. Logg inn på nytt.'],
    [401, 'hvl:ltik-invalid', 'Tilgangen din har gått ut. Opne aktiviteten på nytt frå Canvas.'],
    [403, 'hvl:edit-not-allowed', 'Du har ikkje løyve til å endre denne aktiviteten.'],
    [409, 'hvl:activity-libraries-missing', 'Aktiviteten treng ein innhaldstype som ikkje er installert.'],
    [400, 'h5p.subContentNotAllowed', 'Innhaldstypen er ikkje tillaten her.'],
  ])(
    '[UD-013] gives the server’s reason for a %i %s refusal, which a retry cannot fix',
    (status, code, text) => {
      const body = { success: false, errorCode: code, httpStatusCode: status, message: text };
      expect(script().hvliSaveFailureText(status, body, MESSAGES)).toBe(text);
    },
  );

  it.each(LOCALES)(
    '[UD-013] a save that lost its turn says that the work is still there, never to reload (%s)',
    (locale) => {
      // Arrange
      const message = t('error.contentChanged', {}, locale);
      const body = { success: false, errorCode: 'hvl:content-changed', httpStatusCode: 409, message };
      const saveBusy = t('page.editor.saveBusy', {}, locale);
      // Act
      const text = script().hvliSaveFailureText(409, body, { ...MESSAGES, saveBusy });
      // Assert
      expect(text).toBe(saveBusy);
      expect(text).toMatch(/Det du har skr(ive|evet)|What you have written is still here/);
      expect(text).not.toMatch(/last (inn )?sida|last inn|reload/i);
      expect(text).toContain(t('page.editor.save', {}, locale));
    },
  );

  it.each([
    [500, { errorCode: 'hvl:published-save-blocked', message: 'x' }],
    [503, { errorCode: 'hvl:unavailable', message: 'x' }],
    [409, null],
    [403, { message: 'no code' }],
    [400, { errorCode: 'hvl:x', message: '' }],
    [0, undefined],
  ])('[UD-013] keeps the generic failure text for status %i without a readable reason', (status, body) => {
    expect(script().hvliSaveFailureText(status, body, MESSAGES)).toBe(MESSAGES.failed);
  });
});
