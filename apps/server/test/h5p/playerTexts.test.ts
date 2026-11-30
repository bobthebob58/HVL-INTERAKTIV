/**
 * Tests for carrying HVL's words for H5P core's «activity changed» message to the player page (D-171): a Nynorsk and
 * a Bokmål learner's page carries the two words of their language, an English learner's page none, and the rest of
 * the model is unchanged.
 *
 * Spec: H5P-008
 */
import type { H5PPlayer, IPlayerModel } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { carryPlayerTexts } from '../../src/h5p/playerTexts.js';
import type { ProgramTexts } from '../../src/learningDesign/content/editorTextsContent.js';

const TEXTS: ProgramTexts = {
  nn: {
    contentChangedTitle: 'Svara dine er nullstilte',
    contentChangedOk: 'OK',
    metadataAdditionalInformation: 'Tilleggsopplysningar',
  },
  nb: { contentChangedTitle: 'Svarene dine er nullstilt', contentChangedOk: 'OK' },
};

/** A player whose render returns a model with an integration object, as Lumi's does with our renderer. */
function playerRendering(): Pick<H5PPlayer, 'render'> {
  return {
    render: async () =>
      ({ integration: { l10n: { H5P: {} } }, scripts: ['a.js'] }) as unknown as IPlayerModel,
  };
}

describe('[H5P-008] carrying HVL’s words for H5P core’s «activity changed» message (D-171)', () => {
  it.each([
    ['nn', { contentChangedTitle: 'Svara dine er nullstilte', contentChangedOk: 'OK' }],
    ['nb', { contentChangedTitle: 'Svarene dine er nullstilt', contentChangedOk: 'OK' }],
    ['nn-NO', { contentChangedTitle: 'Svara dine er nullstilte', contentChangedOk: 'OK' }],
  ])(
    '[H5P-008] a learner in %s gets the player’s two words in that language, and no editor word',
    async (language, expected) => {
      // Arrange
      const player = playerRendering();
      carryPlayerTexts(player as H5PPlayer, TEXTS);
      // Act
      const model = (await player.render('1', {} as never, language)) as unknown as {
        integration: Record<string, unknown>;
        scripts: string[];
      };
      // Assert
      expect(model.integration.hvlPlayerTexts).toEqual(expected);
      expect(model.integration.l10n).toEqual({ H5P: {} });
      expect(model.scripts).toEqual(['a.js']);
    },
  );

  it('[H5P-008] an English learner’s page carries none', async () => {
    // Arrange
    const player = playerRendering();
    carryPlayerTexts(player as H5PPlayer, TEXTS);
    // Act
    const model = (await player.render('1', {} as never, 'en')) as unknown as {
      integration: Record<string, unknown>;
    };
    // Assert
    expect(model.integration).not.toHaveProperty('hvlPlayerTexts');
  });
});
