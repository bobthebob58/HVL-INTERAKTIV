/**
 * Unit tests of the videos in what the player page carries (D-241): in a played «Kolonne» (Column) a video's empty list
 * of submit screens is left out; in a book, in a presentation, in the video itself and in a presentation inside a
 * Kolonne it stays; and parameters that need no change keep their exact text.
 *
 * Spec: LTI-012, H5P-004
 */
import type { IPlayerModel } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import {
  leaveOutEmptySubmitScreens,
  withoutEmptySubmitScreens,
} from '../../../src/h5p/semantics/emptySubmitScreens.js';

const INTERACTIONS = [{ label: 'Spørsmål', duration: { from: 3, to: 5 } }];
/** A video's params; without `endscreens` when none is given. */
const film = (endscreens?: unknown) => ({
  interactiveVideo: {
    video: { files: [] },
    assets: { interactions: INTERACTIONS, ...(endscreens === undefined ? {} : { endscreens }) },
  },
});
const video = (endscreens?: unknown, library = 'H5P.InteractiveVideo 1.28') => ({
  library,
  params: film(endscreens),
  subContentId: 'v',
});
const column = (...pieces: unknown[]) => ({
  content: pieces.map((content) => ({ content, useSeparator: 'auto' })),
});
const slidesWith = (action: unknown) => ({ presentation: { slides: [{ elements: [{ action }] }] } });

const modelOf = (library: unknown, jsonContent: unknown): IPlayerModel =>
  ({
    contentId: 'c1',
    integration: { url: '/h5p', contents: { 'cid-c1': { library, jsonContent, url: 'x' } } },
  }) as unknown as IPlayerModel;
type Content = { jsonContent: unknown; url: string };
const contentOf = (model: IPlayerModel) =>
  (model.integration.contents as unknown as Record<string, Content>)['cid-c1']!;
const played = (library: string, params: object) =>
  contentOf(withoutEmptySubmitScreens(modelOf(library, JSON.stringify(params)))).jsonContent;

describe('[LTI-012] a video’s empty list of submit screens on its way to the player', () => {
  it.each(['H5P.Column 1.18', 'H5P.Column 1.22'])(
    '[LTI-012] in %s it is left out of every video that stands directly in it, and nothing else changes',
    (library) => {
      // Arrange
      const text = { library: 'H5P.AdvancedText 1.1', params: { text: '<p>"endscreens":[]</p>' } };
      const shown = [{ time: 5, label: '0:05' }];
      const stored = column(video([]), text, video(shown), video([], 'H5P.InteractiveVideo 1.27'));
      const model = modelOf(library, JSON.stringify(stored));
      // Act
      const result = withoutEmptySubmitScreens(model);
      // Assert: the model handed in is as it was
      expect(contentOf(result).jsonContent).toBe(
        JSON.stringify(column(video(), text, video(shown), video(undefined, 'H5P.InteractiveVideo 1.27'))),
      );
      expect(contentOf(result).url).toBe('x');
      expect(contentOf(model).jsonContent).toBe(JSON.stringify(stored));
    },
  );

  it.each([
    [
      'a chapter of a book',
      'H5P.InteractiveBook 1.15',
      { chapters: [{ library: 'H5P.Column 1.22', params: column(video([])) }] },
    ],
    ['a presentation', 'H5P.CoursePresentation 1.28', slidesWith(video([]))],
    ['the video as the activity', 'H5P.InteractiveVideo 1.28', film([])],
    [
      'a presentation inside a Kolonne',
      'H5P.Column 1.22',
      column({ library: 'H5P.CoursePresentation 1.27', params: slidesWith(video([])) }),
    ],
    ['a type whose name begins the same', 'H5P.ColumnX 1.0', column(video([]))],
  ])(
    '[LTI-012] in %s it stays, since its points count there or nothing waits for it',
    (_where, library, params) => {
      expect(played(library, params)).toBe(JSON.stringify(params));
    },
  );

  it.each([
    ['a video with a submit screen', JSON.stringify(column(video([{ time: 5 }])), null, 1)],
    ['a video without the list', JSON.stringify(column(video()), null, 1)],
    ['a list of another shape', JSON.stringify(column(video(null), video('x'), video({})), null, 1)],
    ['no video', JSON.stringify(column({ library: 'H5P.MultiChoice 1.16', params: {} }), null, 1)],
    ['pieces of another shape', '{ "content": [ null, {}, {"content":"H5P.InteractiveVideo 1.28"} ] }'],
  ])('[H5P-004] a Kolonne with %s keeps its exact text', (_what, text) => {
    expect(contentOf(withoutEmptySubmitScreens(modelOf('H5P.Column 1.22', text))).jsonContent).toBe(text);
  });

  it('[H5P-004] a model without content, or with content of another shape, is handed on', () => {
    const bare = { contentId: 'c1' } as unknown as IPlayerModel;
    expect(withoutEmptySubmitScreens(bare)).toBe(bare);
    expect(contentOf(withoutEmptySubmitScreens(modelOf(undefined, undefined)))).toEqual({
      library: undefined,
      jsonContent: undefined,
      url: 'x',
    });
  });

  it('[LTI-012] once installed, every render gives such a model and passes its arguments on', async () => {
    // Arrange
    const asked: unknown[][] = [];
    const player = {
      render: (...args: unknown[]) => {
        asked.push(args);
        return Promise.resolve(modelOf('H5P.Column 1.22', JSON.stringify(column(video([])))));
      },
    };
    // Act
    leaveOutEmptySubmitScreens(player as never);
    const model = (await player.render('c1', 'user', 'nn', { showFrame: true })) as IPlayerModel;
    // Assert
    expect(contentOf(model).jsonContent).toBe(JSON.stringify(column(video())));
    expect(asked).toEqual([['c1', 'user', 'nn', { showFrame: true }]]);
  });
});
