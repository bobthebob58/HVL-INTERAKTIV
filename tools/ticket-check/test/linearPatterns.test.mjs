/**
 * Tests that the ticket check's own patterns cannot be slowed down by the text they read (D-186): the two rules the
 * service's code is linted with against slow patterns (D-127) run here on the check's files.
 *
 * Spec: NFR-010
 */
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import regexp from 'eslint-plugin-regexp';
import { describe, expect, it } from 'vitest';

const FILES = ['personalData.mjs', 'ticketRules.mjs', 'cli.mjs'].map((name) =>
  fileURLToPath(new URL(`../${name}`, import.meta.url)),
);

describe('[NFR-010] the ticket check reads text in linear time', () => {
  it('[NFR-010] no pattern in the check backtracks or moves in more than linear time', async () => {
    // Arrange
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: [
        {
          files: ['**/*.mjs'],
          plugins: { regexp },
          rules: { 'regexp/no-super-linear-backtracking': 'error', 'regexp/no-super-linear-move': 'error' },
        },
      ],
    });
    // Act
    const results = await eslint.lintFiles(FILES);
    // Assert
    expect(results.map((result) => result.filePath)).toEqual(FILES);
    expect(results.flatMap((result) => result.messages.map((message) => message.message))).toEqual([]);
  });
});
