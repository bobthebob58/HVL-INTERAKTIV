/**
 * Tests of what the comment-only proof's own files say about themselves: each module header names the modules its
 * file imports and the modules that import it, every export has a summary, a re-export included, and the headers of
 * the command and of its verdicts state that a change to the proof's own files is judged by the code it changes,
 * and that the `tools` tests a comment-only step runs hold it. A reader who changes one of these files follows the
 * headers to everything the change can reach.
 *
 * Spec: DOC-016
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const TOOL = fileURLToPath(new URL('..', import.meta.url));
const LIB = ['gitChanges', 'gitRun', 'gitObjects', 'changeVerdicts', 'codeDifference', 'allowanceRise'];
const MORE = ['documentReaders', 'testProjects', 'visibleText', 'dataMarkdown'];
/** The proof's own files, from the tool's folder. */
const PROOF = ['commentOnly.mjs', ...[...LIB, ...MORE].map((name) => `lib/${name}.mjs`)];
/** Every module of the tool, its tests left out, from the tool's folder. */
const MODULES = ['.', 'lib', 'checks'].flatMap((folder) =>
  readdirSync(join(TOOL, folder))
    .filter((name) => name.endsWith('.mjs'))
    .map((name) => join(folder, name)),
);

const textOf = (file) => readFileSync(join(TOOL, file), 'utf8');
const fromTool = (file, path) => relative(TOOL, resolve(TOOL, dirname(file), path));

/** The modules a file imports or re-exports from, from the tool's folder. */
const importsOf = (file) =>
  [...textOf(file).matchAll(/\bfrom '(\.{1,2}\/[^']+)'/g)].map(([, path]) => fromTool(file, path));

/** A file's module header as one line of words, without its comment marks. */
const headerOf = (file) =>
  /^\/\*\*([\s\S]*?)\*\//
    .exec(textOf(file))[1]
    .replace(/^\s*\* ?/gm, '')
    .replace(/\s+/g, ' ');

/** The modules a header names between `Collaborators:` and `Tests:`, from the tool's folder. */
function namedOf(file) {
  const part = /Collaborators:(.*?)Tests:/.exec(headerOf(file))?.[1] ?? '';
  return [...part.matchAll(/\.{1,2}\/[\w./-]+\.mjs/g)].map(([path]) => fromTool(file, path));
}

describe('[DOC-016] the comment-only proof says what its own files are', () => {
  it.each(PROOF)(
    '[DOC-016] the header of %s names each module it imports and each one that imports it',
    (file) => {
      // Arrange
      const importers = MODULES.filter((module) => importsOf(module).includes(file));
      // Act
      const unnamed = [...new Set([...importsOf(file), ...importers])].filter(
        (module) => !namedOf(file).includes(module),
      );
      // Assert
      expect(unnamed).toEqual([]);
    },
  );

  it.each(PROOF)('[DOC-016] every export of %s has a summary, a re-export included', (file) => {
    // Arrange
    const lines = textOf(file).split('\n');
    // Act: an export whose last line before it, blank lines left out, does not close a doc comment
    const bare = lines.flatMap((line, index) => {
      const before = lines.slice(0, index).filter((text) => text.trim() !== '');
      const summary = before.at(-1)?.trim().endsWith('*/') ?? false;
      return line.startsWith('export ') && !summary ? [`${index + 1}: ${line}`] : [];
    });
    // Assert
    expect(bare).toEqual([]);
  });

  it.each(['commentOnly.mjs', 'lib/changeVerdicts.mjs'])(
    '[DOC-016] the header of %s states that the proof judges a change to its own files with that code',
    (file) => {
      const header = headerOf(file);
      expect(header).toMatch(/Known limits?:.*own files.*judged by the code that same change makes/);
      // The rule that holds it is the one a comment-only step follows, not a line the proof's own code prints.
      expect(header).toMatch(
        /The `tools` unit tests hold this: they test [^.]*runs them whatever the proof prints/,
      );
    },
  );
});
