/**
 * Tests for reading the piece register (D-204): which extra pieces each seed package gets, and the checks on the
 * register's shape that the fetch command relies on before it packs anything.
 *
 * Spec: H5P-002
 */
import { describe, expect, it } from 'vitest';
import { checkedPieceRegister, readPieceRegister, seedAdditionsFor } from '../pieceRegister.mjs';

const STATUSES = ['tested', 'untested', 'notInstalled', 'refused'];

describe('[H5P-002] the piece register', () => {
  it('[H5P-002] the «Kolonne» package gets Memory Game; no other package gets an extra piece', () => {
    // Act
    const register = readPieceRegister();
    const added = ['H5P.Column', 'H5P.InteractiveBook', 'H5P.MultiChoice'].map((name) =>
      seedAdditionsFor(register, name),
    );
    // Assert
    expect(added).toEqual([['H5P.MemoryGame 1.3'], [], []]);
  });

  it('[H5P-002] every piece has one of the four statuses', () => {
    const statuses = Object.values(readPieceRegister().containers).flatMap((c) => Object.values(c.pieces));
    expect(statuses.filter((s) => !STATUSES.includes(s))).toEqual([]);
  });

  it('[H5P-002] a register with an unknown status, a malformed addition or a missing version is refused', () => {
    // Arrange
    const good = { version: '1.22', pieces: { 'H5P.Image': 'tested' } };
    const bad = [
      { 'H5P.Column': { ...good, pieces: { 'H5P.Image': 'maybe' } } },
      { 'H5P.Column': { ...good, seedAdditions: ['H5P.MemoryGame'] } },
      { 'H5P.Column': { ...good, seedAdditions: ['../x 1.3'] } },
      { 'H5P.Column': { pieces: {} } },
    ];
    // Act and assert
    expect(() => checkedPieceRegister({ containers: { 'H5P.Column': good } })).not.toThrow();
    for (const containers of bad)
      expect(() => checkedPieceRegister({ containers })).toThrow(/piece register/);
  });
});
