/**
 * Tests for the content-type list's names for a Nynorsk author (D-168): Lumi builds the list from the installed
 * libraries' English titles, and the wrapper gives each type HVL's Nynorsk name from `h5p-server-texts.nn.yaml`, the
 * name the rest of the editor shows; a type HVL does not name, and every other language, keep the list as Lumi
 * builds it.
 *
 * Spec: H5P-008
 */
import { describe, expect, it } from 'vitest';
import type { IUser } from '@lumieducation/h5p-server';
import type { IHubInfo } from '@lumieducation/h5p-server/build/src/types.js';
import { localizeContentTypeTitles } from '../../src/h5p/contentTypeTitles.js';

const LIST = {
  apiVersion: { major: 1, minor: 28 },
  details: [],
  libraries: [
    { machineName: 'H5P.Column', title: 'Page', installed: true },
    { machineName: 'H5P.MultiChoice', title: 'Multiple Choice', installed: true },
  ],
  outdated: false,
  recentlyUsed: [],
  user: 'local',
} as unknown as IHubInfo;

describe('[H5P-008] the content-type list’s names for a Nynorsk and a Bokmål author (D-168, D-170)', () => {
  it('[H5P-008] gives a Nynorsk and a Bokmål author HVL’s names, and keeps the list as it is for English', async () => {
    // Arrange
    const asked: (string | undefined)[] = [];
    const editor = {
      getContentTypeCache: async (_user: IUser, language?: string) => (asked.push(language), LIST),
    };
    localizeContentTypeTitles(editor, {
      nn: { 'H5P.Column': 'Kolonne' },
      nb: { 'H5P.MultiChoice': 'Flervalg' },
    });
    // Act
    const [nn, nnNo, nb, en] = await Promise.all(
      ['nn', 'no-NO-NY', 'nb', 'en'].map((language) => editor.getContentTypeCache({} as IUser, language)),
    );
    // Assert
    expect(nn?.libraries.map((type) => type.title)).toEqual(['Kolonne', 'Multiple Choice']);
    expect(nnNo?.libraries[0]?.title).toBe('Kolonne');
    expect(nb?.libraries.map((type) => type.title)).toEqual(['Page', 'Flervalg']);
    expect(en).toBe(LIST);
    expect(nn?.libraries[0]).toEqual({ ...LIST.libraries[0], title: 'Kolonne' });
    expect(asked).toEqual(['nn', 'no-NO-NY', 'nb', 'en']);
    expect(LIST.libraries[0]?.title).toBe('Page');
  });

  it('[H5P-008] without names, the editor is left as it is', () => {
    // Arrange
    const getContentTypeCache = async () => LIST;
    const editor = { getContentTypeCache };
    // Act
    localizeContentTypeTitles(editor, { nn: {}, nb: {} });
    // Assert
    expect(editor.getContentTypeCache).toBe(getContentTypeCache);
  });
});
