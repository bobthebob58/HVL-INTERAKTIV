/**
 * Pins upstream behaviour of Lumi's player template: the integration JSON is script-safe since version 11,
 * and still holds the user's identity in an inline script, so the service builds its own page (D-040, D-070).
 *
 * Spec: SEC-008
 */
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import type { IPlayerModel } from '@lumieducation/h5p-server';

const { default: renderPlayer } = createRequire(import.meta.url)(
  '@lumieducation/h5p-server/build/src/renderers/player.js',
) as typeof import('@lumieducation/h5p-server/build/src/renderers/player.js');

describe('[SEC-008] upstream: Lumi player template', () => {
  it('[SEC-008] upstream pin: "</script>" in a title does not end the integration script', () => {
    // Arrange: a player model whose content title closes the script element
    const title = '</script><script>alert(1)</script>';
    const model = {
      contentId: '1',
      styles: [],
      scripts: [],
      integration: { contents: { 'cid-1': { metadata: { title } } } },
    } as unknown as IPlayerModel;
    // Act
    const page = renderPlayer(model);
    // Assert
    // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/helpers/serializeForInlineScript.ts
    // replaces "<" alone. Our template stays: it needs no inline script and blanks the user.
    expect(page).not.toContain(title);
    expect(page).toContain('\\u003c/script>');
  });
});
