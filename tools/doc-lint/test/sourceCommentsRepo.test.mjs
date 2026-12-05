/**
 * Tests of the comment readers on every source file of the repository: each prose comment can be reworded without
 * changing the code the proof compares, and taking every comment out of a YAML file leaves its data as it was.
 *
 * Spec: DOC-016
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { historyFiles } from '../lib/buildHistoryScan.mjs';
import { codeTokensOf, commentRangesOf } from '../lib/sourceComments.mjs';
import { sameData } from '../lib/yamlComments.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
// WHY: each test reads and parses every source file of the repository (more than a thousand), twice; on a loaded
// machine that takes longer than the default limit of a few seconds.
const WHOLE_REPOSITORY = 60_000;

/** The YAML files under a folder the build-history check reads as documents, such as the editable content. */
const yamlUnder = (dir) =>
  readdirSync(join(ROOT, dir), { recursive: true })
    .map((file) => `${dir}/${String(file).replaceAll('\\', '/')}`)
    .filter((file) => /\.ya?ml$/.test(file) && !file.includes('/fixtures/'));

/** Every source file the build-history check reads and every YAML file of the content and documents, with its text. */
const sources = () =>
  [...new Set([...historyFiles(ROOT).code, ...yamlUnder('content'), ...yamlUnder('docs')])]
    .sort()
    .map((file) => ({ file, text: readFileSync(join(ROOT, file), 'utf8') }));

/** The text with the given ranges changed by `change`, and the rest left as it was. */
function rewritten(text, ranges, change) {
  let [result, at] = ['', 0];
  for (const { pos, end } of ranges) {
    result += text.slice(at, pos) + change(text.slice(pos, end));
    at = end;
  }
  return result + text.slice(at);
}

describe('[DOC-016] the readers on the repository', () => {
  it(
    '[DOC-016] every letter and digit of every prose comment can change and the code stays the same',
    () => {
      // Arrange
      const files = sources();
      // Act
      const changed = files.filter(({ file, text }) => {
        const prose = commentRangesOf(file, text).filter((comment) => !comment.directive && !comment.code);
        const reworded = rewritten(text, prose, (comment) => comment.replace(/[A-Za-z0-9]/g, 'x'));
        return JSON.stringify(codeTokensOf(file, reworded)) !== JSON.stringify(codeTokensOf(file, text));
      });
      // Assert
      expect(files.length).toBeGreaterThan(500);
      expect(changed.map(({ file }) => file)).toEqual([]);
    },
    WHOLE_REPOSITORY,
  );

  it(
    '[DOC-016] every YAML file holds the same data with every comment the reader found taken out',
    () => {
      // Arrange
      const files = sources().filter(({ file }) => /\.ya?ml$/.test(file));
      // Act
      const changed = files.filter(
        ({ file, text }) =>
          !sameData(
            text,
            rewritten(text, commentRangesOf(file, text), () => ''),
          ),
      );
      // Assert
      expect(files.length).toBeGreaterThan(30);
      expect(changed.map(({ file }) => file)).toEqual([]);
    },
    WHOLE_REPOSITORY,
  );
});
