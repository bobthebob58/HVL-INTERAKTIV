/**
 * Unit tests of the lines that tell an author which piece is without its file: the kind of file, the piece's type and
 * title in the reader's language, the pieces around it, and the slide, chapter, question, hotspot or row, or the time in
 * a video.
 *
 * Spec: H5P-006, UD-013
 */
import { describe, expect, it } from 'vitest';
import { goneFileErrors, lostFileMessages } from '../../src/h5p/lostFileMessages.js';
import type { LostFile } from '../../src/h5p/lostFiles.js';
import { pieceTitleOf } from '../../src/h5p/pieceTitle.js';
import { loadH5pServerTexts } from '../../src/learningDesign/content/h5pServerTextsContent.js';

const pieceTitle = pieceTitleOf(loadH5pServerTexts());
const lostAt = (params: unknown, jsonPath: string, mimeType = 'image/png'): LostFile => ({
  params,
  jsonPath,
  mimeType,
});
const slides = (title: string) => ({
  presentation: {
    slides: [
      {},
      {
        elements: [
          {
            action: {
              library: 'H5P.MultiChoice 1.16',
              metadata: { title: 'Kvar er vi?' },
              params: { media: { type: { library: 'H5P.Image 1.1', metadata: { title }, params: {} } } },
            },
          },
        ],
      },
    ],
  },
});
const FIELD = '$.presentation.slides[1].elements[0].action.params.media.type.params.file';

describe('[UD-013] the lines about files that are gone', () => {
  it.each([
    ['nn', 'Biletfil i Bilete «Bryggen» i Fleirval «Kvar er vi?» (lysbilde 2)'],
    ['nb', 'Bildefil i Bilde «Bryggen» i Flervalg «Kvar er vi?» (lysbilde 2)'],
    ['en', 'Image file in Image “Bryggen” in Multiple Choice “Kvar er vi?” (slide 2)'],
  ] as const)('[UD-013] name the piece and its place in %s', (locale, message) => {
    const lines = lostFileMessages([lostAt(slides('Bryggen'), FIELD)], locale, pieceTitle);
    expect(lines).toEqual([{ message, path: FIELD.slice(2) }]);
  });

  it.each([
    ['nn', /^Biletfil i .* finst ikkje lenger$/],
    ['nb', /^Bildefil i .* finnes ikke lenger$/],
    ['en', /^Image file in .* no longer exists$/],
  ] as const)('[UD-013] say as an error in %s that the file is gone', (locale, message) => {
    const errors = goneFileErrors([lostAt(slides('Bryggen'), FIELD)], locale, pieceTitle);
    expect(errors).toEqual([{ message: expect.stringMatching(message), path: FIELD.slice(2) }]);
  });

  // The titles the editor gives by itself: `untitled` in content/h5p-tekstar/editor-texts.nn.yaml, and in nb.js and
  // en.js of H5P's editor.
  it.each([
    ['nn', 'Bilete utan tittel', 'Biletfil i Bilete i Fleirval «Kvar er vi?» (lysbilde 2)'],
    ['nb', 'Uten tittel Bilde', 'Bildefil i Bilde i Flervalg «Kvar er vi?» (lysbilde 2)'],
    ['en', 'Untitled Image', 'Image file in Image in Multiple Choice “Kvar er vi?” (slide 2)'],
  ] as const)('[UD-013] leave out the title H5P makes up in %s: %s', (locale, title, message) => {
    const lines = lostFileMessages([lostAt(slides(title), FIELD)], locale, pieceTitle);
    expect(lines.map((line) => line.message)).toEqual([message]);
  });

  it.each([
    ['Fag &amp; praksis', '«Fag & praksis»'],
    ['R&amp;D', '«R&D»'],
    ['a &lt; b &gt; c', '«a < b > c»'],
    ['&amp;lt;', '«&lt;»'],
  ])('[UD-013] show the stored title %s as its author wrote it: %s', (stored, shown) => {
    const [line] = lostFileMessages([lostAt(slides(stored), FIELD)], 'nn', pieceTitle);
    expect(line?.message).toContain(`Bilete ${shown}`);
  });

  it.each(['a', '🏔'])('[UD-013] cut a long title of %s between two signs', (sign) => {
    const [line] = lostFileMessages([lostAt(slides(`x${sign.repeat(200)}`), FIELD)], 'nn', pieceTitle);
    expect(line?.message).toContain(`«x${sign.repeat(79)}…»`);
  });

  it.each([
    ['nn', 'Biletfil i Bilete (klikkpunkt 2)'],
    ['nb', 'Bildefil i Bilde (klikkpunkt 2)'],
    ['en', 'Image file in Image (hotspot 2)'],
  ] as const)('[UD-013] number the hotspots of a picture in %s', (locale, message) => {
    const picture = { library: 'H5P.Image 1.1', params: {} };
    const params = { hotspots: [{}, { content: [picture] }] };
    const lines = lostFileMessages(
      [lostAt(params, '$.hotspots[1].content[0].params.file')],
      locale,
      pieceTitle,
    );
    expect(lines.map((line) => line.message)).toEqual([message]);
  });

  it('[UD-013] name a film once for all its versions', () => {
    const film = '$.interactiveVideo.video.files';
    const lines = lostFileMessages(
      [lostAt({}, `${film}[0]`, 'video/mp4'), lostAt({}, `${film}[1]`, 'video/webm')],
      'nn',
      pieceTitle,
    );
    expect(lines).toEqual([{ message: 'Videofil i sjølve aktiviteten', path: film.slice(2) }]);
  });

  it('[UD-013] name a piece on a video by its time, and one in a branching scenario by its titles', () => {
    // Arrange
    const picture = (title: string) => ({ library: 'H5P.Image 1.1', metadata: { title }, params: {} });
    const video = {
      interactiveVideo: {
        assets: { interactions: [{ duration: { from: 74.6, to: 80 }, action: picture('Bryggen') }] },
      },
    };
    const scenario = {
      branchingScenario: {
        content: [
          {
            type: {
              library: 'H5P.AdvancedText 1.1',
              metadata: { title: 'Møtet' },
              params: { media: picture('Kart') },
            },
          },
        ],
      },
    };
    // Act
    const lines = lostFileMessages(
      [
        lostAt(video, '$.interactiveVideo.assets.interactions[0].action.params.file'),
        lostAt(scenario, '$.branchingScenario.content[0].type.params.media.params.file'),
      ],
      'nn',
      pieceTitle,
    );
    // Assert
    expect(lines.map(({ message }) => message)).toEqual([
      'Biletfil i Bilete «Bryggen» (ved 1:14 i videoen)',
      'Biletfil i Bilete «Kart» i Tekst «Møtet»',
    ]);
  });

  it.each([-5, 'x', Number.POSITIVE_INFINITY])(
    '[UD-013] leave out the time of a piece on a video that starts at %s',
    (from) => {
      const action = { library: 'H5P.Image 1.1', metadata: { title: 'Bryggen' }, params: {} };
      const video = { interactiveVideo: { assets: { interactions: [{ duration: { from }, action }] } } };
      const lost = lostAt(video, '$.interactiveVideo.assets.interactions[0].action.params.file');
      expect(lostFileMessages([lost], 'nn', pieceTitle)[0]?.message).toBe('Biletfil i Bilete «Bryggen»');
    },
  );
});
