/**
 * Tests for the editor and player factories: Core 1.28 assets (F3), the picture tool's script, the Hub local ID
 * (F1), and the wiring of language fallback, DragQuestion removal, library file streams and renderers (the
 * permission wiring: permissionSystemGuard.test.ts).
 *
 * Spec: H5P-001, H5P-002, H5P-008, SEC-008, NFR-002
 */
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { LibraryName, UrlGenerator } from '@lumieducation/h5p-server';
import { afterAll, describe, expect, it } from 'vitest';
import { LOCAL_ID_MAX_LENGTH, localIdFor } from '../../src/h5p/H5pConfigFactory.js';
import { EDITOR_MISSING_CORE_SCRIPTS, isXapiBridgeUrl, themeUrls } from '../../src/h5p/h5pAssets.js';
import { modelRenderer } from '../../src/h5p/H5pPlayerFactory.js';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { SERVER_ROOT } from '../../src/h5p/h5pServerInit.js';
import { LanguageFallbackLibraryStorage } from '../../src/h5p/storage/LanguageFallbackLibraryStorage.js';
import { LanguageOverlayLibraryStorage } from '../../src/h5p/storage/LanguageOverlayLibraryStorage.js';
import { engineTestbed, removeEngineTestbeds } from '../support/engineTestbed.js';
import { testActor } from '../support/testActors.js';

afterAll(removeEngineTestbeds);

/** One of Lumi's two lists of core files. */
const lumiList = (page: 'player' | 'editor'): { styles: { core: string[] }; scripts: { core: string[] } } =>
  createRequire(import.meta.url)(`@lumieducation/h5p-server/build/src/${page}AssetList.json`) as {
    styles: { core: string[] };
    scripts: { core: string[] };
  };

/** A `public static $name = array(...)` list from the fetched Core's h5p.classes.php. */
function coreList(name: 'styles' | 'scripts'): string[] {
  const php = readFileSync(join(SERVER_ROOT, 'h5p/core/h5p.classes.php'), 'utf8');
  const block = new RegExp(`public static \\$${name} = array\\(([^)]*)\\)`).exec(php)?.[1] ?? '';
  return [...block.matchAll(/'([^']+)'/g)].map((m) => m[1] ?? '');
}

/** The entries that stand in a list more than once. */
const repeated = (list: string[]) => list.filter((url, at) => list.indexOf(url) !== at);

const author = asAccountUser(testActor('author'));

/** The styles and scripts of the player's core list, the editor page and the editor's own frame, in load order. */
async function coreAssetLists() {
  const { editor, player, config } = await engineTestbed();
  // WHY: the player's lists are private in Lumi; rendering would need installed content types.
  const page = player as unknown as { listCoreStyles(): string[]; listCoreScripts(): string[] };
  const model = (await editor.render(undefined as never, 'nn', author)) as {
    styles: string[];
    scripts: string[];
    integration: { editor: { assets: { css: string[]; js: string[] } } };
  };
  const { css, js } = model.integration.editor.assets;
  return {
    urls: new UrlGenerator(config),
    player: { styles: page.listCoreStyles(), scripts: page.listCoreScripts() },
    editorPage: { styles: model.styles, scripts: model.scripts },
    editorFrame: { styles: css, scripts: js },
  };
}

describe('H5P engine factories', () => {
  it('[H5P-001] Lumi lists every style of Core 1.28 in Core’s order, and lacks two scripts in the editor (F3)', () => {
    for (const page of ['player', 'editor'] as const)
      expect(lumiList(page).styles.core, page).toEqual(coreList('styles'));
    const missing = coreList('scripts').filter((file) => !lumiList('editor').scripts.core.includes(file));
    expect(missing).toEqual(EDITOR_MISSING_CORE_SCRIPTS);
  });

  it('[H5P-001][UD-011] no style is listed twice; Core’s come first in Core’s order and HVL’s theme last', async () => {
    // Arrange
    const { urls, player, editorPage, editorFrame } = await coreAssetLists();
    const core = coreList('styles').map((file) => urls.coreFile(file));
    const theme = themeUrls(urls, '.css');
    // Act and assert
    for (const { styles } of [player, editorPage, editorFrame]) {
      expect(repeated(styles)).toEqual([]);
      expect(styles.slice(0, core.length)).toEqual(core);
      expect(styles.slice(-theme.length)).toEqual(theme);
    }
  });

  it('[H5P-001][UD-011] no script is listed twice; Core’s keep Core’s order and HVL’s theme comes last', async () => {
    // Arrange
    const { urls, player, editorPage, editorFrame } = await coreAssetLists();
    const core = coreList('scripts').map((file) => urls.coreFile(file));
    const theme = themeUrls(urls, '.js');
    // Act and assert
    for (const { scripts } of [player, editorPage, editorFrame]) {
      expect(repeated(scripts)).toEqual([]);
      expect(scripts.filter((url) => core.includes(url))).toEqual(core);
      // WHY: only the player has the xAPI bridge, whose scripts come after the theme's (LTI-010).
      expect(scripts.filter((url) => !isXapiBridgeUrl(url)).slice(-theme.length)).toEqual(theme);
    }
  });

  it('[H5P-001] the editor page loads every core style and script that Core 1.28 lists (F3)', async () => {
    const { editor, config } = await engineTestbed();
    const urls = new UrlGenerator(config);
    const model = (await editor.render(undefined as never, 'nn', author)) as {
      styles: string[];
      scripts: string[];
    };
    for (const file of coreList('styles')) expect(model.styles).toContain(urls.coreFile(file));
    for (const file of coreList('scripts')) expect(model.scripts).toContain(urls.coreFile(file));
  });

  it('[H5P-001][H5P-009] the editor frame loads the picture tool’s script as a file, because the tool would run it as inline script', async () => {
    // Arrange
    const popup = readFileSync(join(SERVER_ROOT, 'h5p/editor/scripts/h5peditor-image-popup.js'), 'utf8');
    const { editor, config } = await engineTestbed();
    const urls = new UrlGenerator(config);
    // Act
    const model = (await editor.render(undefined as never, 'nn', author)) as {
      integration: { editor: { assets: { js: string[] } } };
    };
    // Assert: the pinned «Rediger bilete» still fetches the file with jQuery's script type, which runs the text as
    // an inline script that the page policy refuses (D-070); so the frame's own scripts must hold the file
    expect(popup).toMatch(/\$\.ajax\(\{\s*url: path,\s*dataType: 'script'/);
    expect(popup).toContain("loadScript(H5PEditor.basePath + 'libs/cropper.js'");
    expect(popup).toContain('new Cropper(');
    expect(model.integration.editor.assets.js).toContain(urls.editorLibraryFile('libs/cropper.js'));
  });

  it('[H5P-001] the player loads every core style and script that Core 1.28 lists (F3)', async () => {
    const { player, config } = await engineTestbed();
    const urls = new UrlGenerator(config);
    // WHY: the lists are private in Lumi; rendering would need installed content types.
    const styles = (player as unknown as { listCoreStyles(): string[] }).listCoreStyles();
    const scripts = (player as unknown as { listCoreScripts(): string[] }).listCoreScripts();
    for (const file of coreList('styles')) expect(styles).toContain(urls.coreFile(file));
    for (const file of coreList('scripts')) expect(scripts).toContain(urls.coreFile(file));
  });

  it('[H5P-001] the Hub registration sends a local_id of at most 15 characters, stable per site (F1)', async () => {
    const { editor, config } = await engineTestbed();
    config.uuid = '7f9a1c2e-3b4d-4e5f-8a9b-0c1d2e3f4a5b';
    const registration = editor.contentTypeCache['compileRegistrationData']() as { local_id: string };
    expect(registration.local_id.length).toBeLessThanOrEqual(LOCAL_ID_MAX_LENGTH);
    expect(registration.local_id).toBe(localIdFor(config.uuid));
  });

  it('[H5P-008] editor and player read library languages through the overlay over the nn → nb → en fallback', async () => {
    const { editor, player } = await engineTestbed();
    // WHY: HVL's language overlay (D-111) wraps D-046's fallback, which wraps the library storage.
    const innerOf = (storage: unknown) => (storage as { inner: unknown }).inner;
    const editorStorage = editor.libraryManager.libraryStorage;
    const playerStorage = (player as unknown as { libraryStorage: unknown }).libraryStorage;
    for (const storage of [editorStorage, playerStorage]) {
      expect(storage).toBeInstanceOf(LanguageOverlayLibraryStorage);
      expect(innerOf(storage)).toBeInstanceOf(LanguageFallbackLibraryStorage);
    }
  });

  it('[H5P-002] the editor built by the factory never offers H5P.DragQuestion', async () => {
    // Arrange: a Column whose semantics offer DragQuestion beside MultiChoice
    const { editor } = await engineTestbed([
      {
        machineName: 'H5P.Column',
        minorVersion: 34,
        runnable: true,
        semantics: [
          { name: 'c', type: 'library', options: ['H5P.MultiChoice 1.16', 'H5P.DragQuestion 1.14'] },
        ],
      },
    ]);
    // Act
    const data = await editor.getLibraryData('H5P.Column', '1', '34', 'nn');
    // Assert: MultiChoice is still offered, DragQuestion is gone
    expect(JSON.stringify(data.semantics)).toContain('H5P.MultiChoice 1.16');
    expect(JSON.stringify(data.semantics)).not.toContain('H5P.DragQuestion');
  });

  it('[NFR-002] the editor built by the factory listens for the errors of the library file streams it answers', async () => {
    const { editor } = await engineTestbed([{ machineName: 'H5P.Column', minorVersion: 34 }]);
    const library = new LibraryName('H5P.Column', 1, 34);
    const stream = await editor.getLibraryFileStream(library, 'library.json');
    const listeners = stream.listenerCount('error');
    await once(stream.destroy(), 'close');
    expect(listeners).toBeGreaterThanOrEqual(1);
  });

  it('[SEC-008] neither engine renders Lumi HTML; both hand over the model for our templates', async () => {
    const { editor, player } = await engineTestbed();
    const model = await editor.render(undefined as never, 'nn', author);
    expect(typeof model).toBe('object');
    expect((player as unknown as { renderer: unknown }).renderer).toBe(modelRenderer);
  });
});
