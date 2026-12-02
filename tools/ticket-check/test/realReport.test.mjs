/**
 * Tests that the real problem report passes the ticket check (D-186): the text that «Har du problem med HVL
 * Interaktiv?» builds (D-156), with the technical facts the page itself gathers from real browsers, in the portal
 * and in Canvas, in all three languages; and that an address typed into it is still found.
 *
 * Spec: NFR-010, PROD-015
 */
import { describe, expect, it } from 'vitest';
import { reportText } from '../../../apps/web/src/features/problemReport/reportText.ts';
import { technicalFacts } from '../../../apps/web/src/features/problemReport/technicalFacts.ts';
import { checkTicket } from '../ticketRules.mjs';

const AT = '2026-12-02T10:00:00Z';
const BROWSERS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.112',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.134 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36 EdgA/131.0.2903.87',
];
const PAGES = ['/aktivitet/cm4x9a2b30001abcd1234efgh', '/app/play', undefined];
const answers = {
  task: 'play',
  happened: 'Eg trykte på «Sjekk» i oppgåve 3 (av 12), og ingenting skjedde i 20 sekund.',
  expected: 'At svaret vart retta, som i oppgåve 1 og 2.',
  recurs: 'yes',
};
const check = (body) =>
  checkTicket({
    ticket: { title: 'Sak', body, state: 'open', labels: [{ name: 'klar' }], comments: 0, updated_at: AT },
    events: [{ event: 'labeled', label: { name: 'klar' }, actor: { login: 'stotte-a' }, created_at: AT }],
    comments: [],
    accepters: ['stotte-a'],
  });

describe('[NFR-010] the real problem report passes', () => {
  it('[NFR-010] the report from real browsers, in the portal and in Canvas, passes in all three languages', () => {
    for (const locale of ['nn', 'nb', 'en']) {
      for (const page of PAGES) {
        for (const userAgent of BROWSERS) {
          // Arrange
          const facts = technicalFacts({
            locale,
            page,
            now: new Date('2026-12-02T10:15:51.015Z'),
            browser: { userAgent, innerWidth: 390, innerHeight: 844 },
          });
          // Act
          const result = check(reportText(answers, facts, locale));
          // Assert
          expect(result, `${locale} ${page} ${userAgent}`).toEqual({ accepted: true, reasons: [] });
        }
      }
    }
  });

  it('[NFR-010] an address or a number typed into the report is still found', () => {
    // Arrange
    const facts = technicalFacts({
      locale: 'nn',
      page: '/app/play',
      now: new Date('2026-12-02T10:15:51.015Z'),
      browser: { userAgent: BROWSERS[0], innerWidth: 1280, innerHeight: 720 },
    });
    // Act
    const address = check(reportText({ ...answers, happened: 'Send svar til ola@hvl.no' }, facts, 'nn'));
    const number = check(reportText({ ...answers, expected: 'Fnr 010190 12345' }, facts, 'nn'));
    // Assert
    expect(address.reasons).toEqual(['address']);
    expect(number.reasons).toEqual(['identityNumber']);
  });
});
