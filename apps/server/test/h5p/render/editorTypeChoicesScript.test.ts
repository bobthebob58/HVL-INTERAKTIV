/**
 * Unit tests of the author's newest choice of a content type (src/h5p/render/client/editorTypeChoices.js, D-249), run
 * without a browser against a stand-in for H5P's editor: which answers act, in which order they may come, and what is left
 * alone. In the real browser: ../editorNewestChoice.browser.int.test.ts.
 *
 * Spec: AUTH-003, H5P-006, H5P-007
 */
import { describe, expect, it } from 'vitest';
import { runClientScripts } from './clientScripts.js';

type Callback = (semantics: string) => void;

/** H5P's editor with its two places to choose in; `built` is what the answers have built, `answer` lets one come. */
const openEditor = (atOnce: readonly string[] = []) => {
  const waiting: { name: string; callback: Callback }[] = [];
  const built: string[] = [];
  const cleared: string[] = [];
  const ns = {
    loadLibrary(name: string, callback: Callback): void {
      if (atOnce.includes(name)) callback('at once');
      else waiting.push({ name, callback });
    },
    Library: class {
      constructor(readonly where: string) {}
      loadLibrary(name: string, inside?: () => void): void {
        if (name === '-') return void built.push(`${this.where}: none`);
        ns.loadLibrary(name, () => {
          built.push(`${this.where}: ${name}`);
          inside?.();
        });
      }
    },
    LibrarySelector: class {
      readonly $parent = {
        children: (what: string) => ({ remove: () => void cleared.push(what) }),
      };
      loadSemantics(name: string): void {
        ns.loadLibrary(name, () => void built.push(`activity: ${name}`));
      }
    },
  };
  const { hvliKeepNewestChoice } = runClientScripts<{ hvliKeepNewestChoice(ns: object): void }>(
    ['editorTypeChoices.js'],
    {},
  );
  hvliKeepNewestChoice(ns);
  const answer = (name: string) =>
    waiting.filter((one) => one.name === name).forEach(({ callback }) => callback('semantics'));
  return { ns, built, cleared, answer };
};

describe('[AUTH-003] an answer with a content type', () => {
  it.each([
    ['in the order of the choices', ['A', 'B']],
    ['in the other order', ['B', 'A']],
  ])('[AUTH-003] acts for the newest choice in a piece only, when they come %s', (_order, answers) => {
    const { ns, built, answer } = openEditor();
    const piece = new ns.Library('piece');
    piece.loadLibrary('A');
    piece.loadLibrary('B');
    answers.forEach(answer);
    expect(built).toEqual(['piece: B']);
  });

  it('[H5P-006] does nothing once the author has chosen none, or the same type again', () => {
    // Arrange
    const { ns, built, answer } = openEditor();
    const [emptied, repeated] = [new ns.Library('emptied'), new ns.Library('repeated')];
    // Act
    emptied.loadLibrary('A');
    emptied.loadLibrary('-');
    repeated.loadLibrary('A');
    repeated.loadLibrary('A');
    answer('A');
    // Assert
    expect(built).toEqual(['emptied: none', 'repeated: A']);
  });

  it('[H5P-007] fills in each piece that waits for it, whatever is chosen in another', () => {
    // Arrange
    const { ns, built, answer } = openEditor();
    const pieces = [new ns.Library('one'), new ns.Library('two')] as const;
    // Act
    pieces[0].loadLibrary('A');
    pieces[1].loadLibrary('A');
    new ns.Library('three').loadLibrary('B');
    answer('A');
    // Assert
    expect(built).toEqual(['one: A', 'two: A']);
  });

  it('[H5P-007] acts for the activity’s own newest type, and the text of the older one’s loading goes', () => {
    const { ns, built, cleared, answer } = openEditor();
    const selector = new ns.LibrarySelector();
    selector.loadSemantics('A');
    selector.loadSemantics('B');
    ['B', 'A'].forEach(answer);
    expect(built).toEqual(['activity: B']);
    expect(cleared).toEqual(['.h5peditor-loading', '.h5peditor-loading']);
  });

  it('[H5P-007] acts when nobody chose it in a piece, also when it is asked for inside one', () => {
    // Arrange: the piece's own type is there already, so its fields are built while it is being chosen
    const { ns, built, answer } = openEditor(['A']);
    const piece = new ns.Library('piece');
    // Act
    ns.loadLibrary('B', () => void built.push('save: B'));
    piece.loadLibrary('A', () => ns.loadLibrary('C', () => void built.push('inside: C')));
    piece.loadLibrary('-');
    ns.loadLibrary('D', () => void built.push('editor: D'));
    piece.loadLibrary('A');
    ['B', 'C', 'D'].forEach(answer);
    // Assert
    expect(built).toEqual(['piece: A', 'piece: none', 'piece: A', 'save: B', 'inside: C', 'editor: D']);
  });
});
