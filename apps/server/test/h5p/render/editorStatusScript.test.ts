/**
 * Unit tests of the editor page's status line (src/h5p/render/client/editorStatus.js, D-249): what a refused save said
 * stays until the next save, whatever a refused content type or an opening form says in between and whether or not the
 * words are the same; what a refused content type said goes when it is asked for again; and the link to sign in shows
 * only beside a text that asks for it.
 *
 * Spec: UD-013, AUTH-003
 */
import { describe, expect, it } from 'vitest';
import { runClientScripts } from './clientScripts.js';

interface StatusLine {
  say(text: string, signedOut?: boolean): void;
  shows(texts: string[]): boolean;
  saving(): void;
  notSaved(text: string, signedOut?: boolean): void;
  typeRefused(refusal: { statusText: string; signedOut?: boolean }): void;
  typeAskedFor(ready: boolean): void;
  opening(): void;
  opened(): void;
}
const MESSAGES = { loading: 'Lastar', saving: 'Lagrar' };
const OUT = { statusText: 'Du er logga ut', signedOut: true };
const SOMEONE_ELSE = { statusText: 'Ein annan er logga inn' };
const BLOCKED = 'Rett feila';

/** The line on a page; `now` gives its text and whether the link is shown. */
const openLine = ({ inCanvas = false } = {}) => {
  const line = { textContent: '' };
  const link = { hidden: true };
  const { hvliStatusLine } = runClientScripts<{
    hvliStatusLine(line: object, link: object | null, messages: object): StatusLine;
  }>(['editorStatus.js'], {});
  const status = hvliStatusLine(line, inCanvas ? null : link, MESSAGES);
  return { status, now: () => [line.textContent, !link.hidden] };
};

describe('[UD-013] what a refused save said on the editor page', () => {
  it.each([
    ['the same words', OUT, true],
    ['other words and no link', SOMEONE_ELSE, false],
  ])(
    '[UD-013] comes back once a content type refused after it, with %s, is asked for again',
    (_words, refusal, link) => {
      // Arrange
      const { status, now } = openLine();
      status.notSaved(OUT.statusText, true);
      // Act
      status.typeRefused(refusal);
      const meanwhile = now();
      status.typeAskedFor(true);
      // Assert
      expect([meanwhile, now()]).toEqual([
        [refusal.statusText, link],
        [OUT.statusText, true],
      ]);
    },
  );

  it('[UD-013] comes back without the link to sign in when it did not ask for a login', () => {
    const { status, now } = openLine();
    status.notSaved(BLOCKED);
    status.typeRefused(OUT);
    status.typeAskedFor(true);
    expect(now()).toEqual([BLOCKED, false]);
  });

  it('[UD-013] stays when a content type refused before it is asked for again', () => {
    const { status, now } = openLine();
    status.typeRefused(OUT);
    status.notSaved(OUT.statusText, true);
    status.typeAskedFor(true);
    expect(now()).toEqual([OUT.statusText, true]);
  });

  it('[UD-013] comes back when another type of activity has opened in the form', () => {
    const { status, now } = openLine();
    status.notSaved(BLOCKED);
    status.opening();
    status.opened();
    expect(now()).toEqual([BLOCKED, false]);
  });

  it('[UD-013] is gone from the next save on', () => {
    // Arrange
    const { status, now } = openLine();
    status.notSaved(OUT.statusText, true);
    // Act
    status.saving();
    const during = now();
    status.say('Lagra');
    status.typeRefused(OUT);
    status.typeAskedFor(true);
    // Assert
    expect([during, now()]).toEqual([
      ['Lagrar', false],
      ['', false],
    ]);
  });
});

describe('[UD-013] what the editor page says about a content type and an opening form', () => {
  it('[UD-013] what a refused content type said goes when it is asked for again, or when the form opens', () => {
    // Arrange
    const [asked, opened, waiting] = [openLine(), openLine(), openLine()];
    for (const { status } of [asked, opened, waiting]) status.typeRefused(OUT);
    // Act
    asked.status.typeAskedFor(true);
    opened.status.opened();
    waiting.status.typeAskedFor(false);
    // Assert
    expect([asked.now(), opened.now()]).toEqual([
      ['', false],
      ['', false],
    ]);
    expect(waiting.now()).toEqual(['Lastar', false]);
  });

  it('[UD-013] any other text stays when a content type is asked for again or a form opens', () => {
    const { status, now } = openLine();
    status.typeRefused(OUT);
    status.say('Lagra');
    status.typeAskedFor(true);
    status.opened();
    expect(now()).toEqual(['Lagra', false]);
    expect([status.shows(['Lagra']), status.shows(['Lastar'])]).toEqual([true, false]);
  });

  it('[AUTH-003] works without the link, as in Canvas', () => {
    const { status, now } = openLine({ inCanvas: true });
    status.notSaved('Tilgangen er over');
    expect(now()).toEqual(['Tilgangen er over', false]);
  });
});
