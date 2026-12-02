/**
 * Tests the personal data the ticket check looks for (D-186): an e-mail address or a Feide ID, also written to hide
 * it, and an 11-digit number that can be a national identity number, D-number or H-number.
 *
 * Spec: NFR-010
 */
import { describe, expect, it } from 'vitest';
import { personalDataKinds } from '../personalData.mjs';

describe('[NFR-010] e-mail addresses and Feide IDs in a ticket', () => {
  it('[NFR-010] finds an address or a Feide ID, also written to hide it', () => {
    // Arrange
    const written = [
      'Skriv til ola.nordmann@hvl.no om dette.',
      'Feide-ID: olanor@hvl.no',
      'student: 123456@stud.hvl.no',
      'ola (at) hvl.no',
      'ola[at]hvl.no',
      'ola {at} hvl (dot) no',
      'ola [AT] hvl [dot] no',
      'ola @ hvl.no',
      'ola＠hvl.no',
      'ola﹫hvl．no',
      'ola(krøllalfa)hvl.no',
      'kari @ hvl . no',
      'kari\t@\thvl.no',
      'kari\n@hvl.no',
      'kari%40hvl.no',
      'ola.nordmann at hvl.no',
      'ola at hvl dot no',
      'ola\u200b@hvl.no',
      'ola@hvl\u00ad.no',
      'ola@hvl[.]no',
      'ola at\nhvl dot no',
      'olanor_2 at hvl.no',
      'ola@3t.no',
      'per.hansen@4service.no',
      'kari@24sevenoffice.com',
      'x@2x.no',
      'x@123.no',
      'ola@3t. no',
      'ola   @   hvl.no',
    ];
    // Act and assert
    for (const text of written) expect(personalDataKinds(text), text).toEqual(['address']);
  });

  it('[NFR-010] an @ that names no address passes', () => {
    // Arrange
    const plain = [
      'Følg @hvl på nett',
      'Prisen er 5 @ stk.',
      'a @ b',
      '@hvl.no utan namn',
      'Chrome/131.0.0.0 Safari/537.36',
      'ola at hvl',
      'Følg oss @hvl. Takk',
      'Trykk på @ knappen. Så skjedde det',
      'Møte @ 14.30',
      'Versjonane ltijs@7.0.7 og h5p-server@10.0.4',
      'Eg veit at bilete.jpg er for stort',
      'Det står at H5P.InteractiveVideo ikkje lastar',
      'Fila heiter bilete@2x.png',
      'logo@3x.jpg og ikon@2x.webp',
      'next@16.4.6 og @types/node@24.19.4',
      'Feilen kom med ltijs@7.0.7. den kom etter oppdateringa',
      'møte @ 14.30. deretter feila det',
      'ikon@1.5x.png og ikon@10x.png',
    ];
    // Act and assert
    for (const text of plain) expect(personalDataKinds(text), text).toEqual([]);
  });
});

describe('[NFR-010] national identity numbers in a ticket', () => {
  it('[NFR-010] 11 digits that can start with a date of birth are refused, whatever their control digits', () => {
    // Arrange
    const numbers = [
      '01019012345',
      'fnr 010190 12345.',
      '010190-12345',
      '010190.12345',
      '010190–12345',
      '010190—12345',
      '010190 123 45',
      '010190  12345',
      '01.01.90 12345',
      '010190 - 12345',
      'nr. 12 010190 12345 99887766',
      'fnr 010190/12345',
      '01.01.90 / 12345',
      '0101 90 12345',
      'fødd 01.01.1990 12345',
      '41019012345',
      '01419012345',
      '01819012345',
      'ID01019012345x',
      '31129999999',
    ];
    // Act and assert
    for (const text of numbers) expect(personalDataKinds(text), text).toEqual(['identityNumber']);
  });

  it('[NFR-010] digits that cannot be a date of birth, or are not 11 alone, pass', () => {
    // Arrange
    const numbers = [
      '32019012345',
      '00019012345',
      '01139012345',
      '01009012345',
      '12345678901',
      '20261202101551',
      '0101901234',
      '2026-12-02T10:15:51.015Z',
      '+47 912 34 567',
      'Vindauge: 1280 × 720',
      'Linux; Android 14; SM-S918B Build/UP1A.231005.007',
      'Dato 2026-12-02, klokka 10.15.51',
      'Edg/131.0.2903.112',
      'Edg/141.0.3537.157',
      'CriOS/131.0.6778.134 Mobile/15E148',
      'Chrome/131.0.6778.135 Mobile Safari/537.36 EdgA/131.0.2903.87',
      'IP 10.12.01.123',
      'Side 12/13, 2026/12/02',
    ];
    // Act and assert
    for (const text of numbers) expect(personalDataKinds(text), text).toEqual([]);
  });

  it('[NFR-010] both kinds are reported once each, in a fixed order', () => {
    // Act
    const kinds = personalDataKinds('01019012345 a@b.no 41019012345 c@d.no');
    // Assert
    expect(kinds).toEqual(['address', 'identityNumber']);
  });
});

describe('[NFR-010] the patterns run in linear time', () => {
  it('[NFR-010] a hostile text at the length limit is checked quickly', () => {
    // Arrange
    const hostile = [
      `${'a'.repeat(19_999)}@`,
      '@'.repeat(20_000),
      'a@'.repeat(10_000),
      'a@b.'.repeat(5_000),
      '(at)'.repeat(5_000),
      ' '.repeat(19_990) + '(at)',
      '1'.repeat(20_000),
      '010190 '.repeat(2_857),
      'a.'.repeat(10_000),
    ];
    // Act
    const started = performance.now();
    for (const text of hostile) personalDataKinds(text);
    // Assert
    expect(performance.now() - started).toBeLessThan(1_000);
  });
});
