/**
 * Unit tests of a save whose form H5P first changes to a newer version of its content type, which takes two scripts
 * (src/h5p/render/client/editorTypeRequests.js, D-249), run without a browser against a stand-in for H5P's frame: when the
 * scripts are fetched, and that a save ends and can be made again when one does not come.
 * In the real browser: ../editorNewLoginUpgrade.browser.int.test.ts.
 *
 * Spec: UD-006, H5P-006
 */
import { describe, expect, it } from 'vitest';
import { NAME, openTypes } from './typesPage.js';

describe('[UD-006] a save and the two scripts that change a form to a newer version', () => {
  const named = (name: string) => `/h5p/core/js/${name}.js?v=1`;
  const [FIRST, SECOND] = [named('h5p-version'), named('h5p-content-upgrade-process')];

  it('[UD-006] asks for none of them when no newer version is installed', () => {
    const page = openTypes([]);
    page.save();
    page.h5pHandsOver('a');
    expect([page.scripts, page.ends]).toEqual([[], ['a']]);
  });

  it('[UD-006] has both, in order, before H5P is asked for the content of an older form', () => {
    // Arrange
    const page = openTypes([]);
    page.activity.upgrade = {};
    const before = page.callbacks();
    // Act
    page.save();
    page.scripts[0]?.done();
    const untilBoth = page.callbacks();
    page.scripts[1]?.done();
    page.h5pHandsOver('a');
    // Assert
    expect(page.scripts.map(({ src }) => src)).toEqual([FIRST, SECOND]);
    expect(untilBoth).toBe(before);
    expect(page.ends).toEqual(['a']);
  });

  it('[UD-006] fails once when one does not come, and the next save fetches it again', () => {
    // Arrange
    const page = openTypes([]);
    page.activity.upgrade = {};
    // Act: the browser tells of the script, and then H5P's `loadJs` does
    page.save();
    page.scripts[0]?.done();
    page.scriptFails('SCRIPT');
    page.scripts[1]?.done({ type: 'error' });
    const afterFailure = [...page.ends];
    page.save();
    page.scripts[2]?.done();
    page.scripts[3]?.done();
    page.h5pHandsOver('a');
    // Assert
    expect(afterFailure).toEqual([{}]);
    expect(page.scripts.map(({ src }) => src)).toEqual([FIRST, SECOND, FIRST, SECOND]);
    expect(page.ends).toEqual([{}, 'a']);
  });

  it('[UD-006] has ended when something else fails while they come, and H5P is not asked for the content then', () => {
    // Arrange
    const page = openTypes([]);
    page.activity.upgrade = {};
    const before = page.callbacks();
    page.save();
    page.scripts[0]?.done();
    // Act
    page.scriptFails('SCRIPT');
    page.scripts[1]?.done();
    // Assert
    expect(page.ends).toEqual([{}]);
    expect(page.callbacks()).toBe(before);
  });

  it('[UD-006] does not fetch the second, which reads the first, when the first does not come', () => {
    const page = openTypes([]);
    page.activity.upgrade = {};
    page.save();
    page.scriptFails('SCRIPT');
    page.scripts[0]?.done({ type: 'error' });
    expect([page.scripts.map(({ src }) => src), page.ends]).toEqual([[FIRST], [{}]]);
  });

  it('[H5P-006] fails when another type of activity is chosen while they come', () => {
    // Arrange
    const page = openTypes([]);
    page.activity.upgrade = {};
    const before = page.callbacks();
    page.save();
    page.scripts[0]?.done();
    // Act
    page.activity.library = NAME;
    page.scripts[1]?.done();
    // Assert
    expect(page.ends).toEqual([{}]);
    expect(page.callbacks()).toBe(before);
  });
});
