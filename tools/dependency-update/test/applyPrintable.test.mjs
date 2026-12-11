/**
 * Tests that text from outside is made safe to print (D-215): control, direction and invisible format characters
 * become `?`, and other text, Norwegian letters and the arrows the reports use included, stays.
 *
 * Spec: SEC-007
 */
import { describe, expect, it } from 'vitest';
import { printable } from '../applyPrintable.mjs';

describe('[SEC-007] printable text', () => {
  it('[SEC-007] ESC, CR, a line break, DEL, C1 controls, direction overrides and invisible characters become ?', () => {
    // Act
    const unsafe = [
      '\u001b',
      '\r',
      '\n',
      '\u0000',
      '\u007f',
      '\u009b',
      '\u200b',
      '\u200f',
      '\u202a',
      '\u202e',
    ];
    // Assert
    for (const character of [...unsafe, '\u2060', '\u2066', '\u2069', '\ufeff'])
      expect(printable(`a${character}b`), JSON.stringify(character)).toBe('a?b');
  });

  it('[SEC-007] other text stays as it is', () => {
    expect(printable('✓ @fastify/busboy 3.2.6 → 3.2.7 «æøå» ✗')).toBe(
      '✓ @fastify/busboy 3.2.6 → 3.2.7 «æøå» ✗',
    );
  });
});
