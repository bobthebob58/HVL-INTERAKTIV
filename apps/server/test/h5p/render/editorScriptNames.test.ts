/**
 * Checks that the editor page's scripts do not declare the same global name twice. They are classic scripts that share
 * one page, so a second function of the same name replaces the first without an error, and the script that relied on the
 * first one then does something else.
 *
 * Spec: H5P-002, PROD-003
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const CLIENT = new URL('../../../src/h5p/render/client/', import.meta.url);

/** The names a classic script declares at its top level, where the code is not indented. */
const declared = (source: string): string[] =>
  Array.from(
    source.matchAll(/^(?:async )?(?:function|var|let|const|class) (\w+)/gm),
    ([, name]) => name ?? '',
  );

describe('[H5P-002] the editor page’s scripts', () => {
  it('[H5P-002] declare each global name once', () => {
    const scripts = readdirSync(CLIENT).filter((name) => name.endsWith('.js'));
    const names = scripts.flatMap((name) => declared(readFileSync(new URL(name, CLIENT), 'utf8')));
    expect(names.length).toBeGreaterThan(scripts.length);
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
  });
});
