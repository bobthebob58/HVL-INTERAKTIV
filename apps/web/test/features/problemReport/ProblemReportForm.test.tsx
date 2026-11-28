/**
 * Component tests for the problem report form (D-156): the four questions in the page language, the two needed ones
 * marked as needed and the two others as optional; a missing answer listed in a summary that takes focus and links to
 * its field; a complete report shown in full, with a heading that takes focus, the address, a `mailto:` link that
 * carries exactly that text, and a copy button whose result is announced with ✓ or ✗ and words and is withdrawn when
 * the text changes; the preview follows later edits, and once it has left it comes back only when asked for; the
 * browser cannot send the form itself, even before the page's script runs.
 *
 * Spec: PROD-015, UD-013, UD-003
 */
// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProblemReportForm } from '../../../src/features/problemReport/ProblemReportForm';
import { LocaleProvider } from '../../../src/i18n/LocaleContext';

const ADDRESS = 'interaktiv-hjelp@hvl.no';
const show = (from?: string) =>
  render(
    <LocaleProvider locale="nn">
      <ProblemReportForm address={ADDRESS} from={from} />
    </LocaleProvider>,
  );
const prepare = () => fireEvent.click(screen.getByRole('button', { name: 'Lag e-posten' }));
const happened = () => screen.getByRole('textbox', { name: 'Kva skjedde?' });
const fillIn = () => {
  fireEvent.click(screen.getByRole('radio', { name: 'Spele ein aktivitet' }));
  fireEvent.change(happened(), { target: { value: 'Knappen «Sjekk» gjer ingenting.' } });
};
const preview = () => screen.getByRole('region', { name: 'Dette blir sendt' });

afterEach(() => vi.restoreAllMocks());

describe('[PROD-015] the problem report form', () => {
  it('[PROD-015] asks the four questions and warns against other people’s data, with no preview yet', () => {
    // Act
    show('/app/play');
    // Assert
    expect(screen.getByRole('group', { name: 'Kva prøvde du å gjere?' })).toBeTruthy();
    expect(happened()).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Kva venta du skulle skje? (valfritt)' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Skjer det kvar gong? (valfritt)' })).toBeTruthy();
    expect(happened().hasAttribute('required')).toBe(true);
    expect(screen.getByRole('radio', { name: 'Anna' }).hasAttribute('required')).toBe(true);
    expect(screen.getByRole('radio', { name: 'Ja' }).hasAttribute('required')).toBe(false);
    expect(screen.getByText('Ikkje skriv namn, fødselsnummer eller svar frå andre.')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Dette blir sendt' })).toBeNull();
  });

  it('[UD-013] missing answers are listed in a summary that takes focus and links to each field', () => {
    // Arrange
    show();
    // Act
    prepare();
    // Assert
    const summary = screen.getByRole('alert');
    expect(document.activeElement).toBe(summary);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Vel kva du prøvde å gjere.',
      'Skriv kva som skjedde.',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `#${screen.getByRole('radio', { name: 'Lage eller endre ein aktivitet' }).id}`,
      `#${happened().id}`,
    ]);
    expect(happened().getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByRole('region', { name: 'Dette blir sendt' })).toBeNull();
  });

  it('[PROD-015] a complete report is shown in full and opens in the mail program with exactly that text', () => {
    // Arrange
    show('/app/play');
    fillIn();
    // Act
    prepare();
    // Assert
    const heading = screen.getByRole('heading', { name: 'Dette blir sendt' });
    expect(document.activeElement).toBe(heading);
    const text = preview().querySelector('pre')?.textContent ?? '';
    expect(text).toContain('Kva prøvde du å gjere: Spele ein aktivitet');
    expect(text).toContain('Knappen «Sjekk» gjer ingenting.');
    expect(text).toContain('Side: /app/play');
    expect(text).toContain('Canvas-side: ja');
    expect(screen.getByText(`E-posten går til ${ADDRESS}.`)).toBeTruthy();
    const href = screen.getByRole('link', { name: 'Opne e-post' }).getAttribute('href') ?? '';
    const query = new URLSearchParams(href.split('?')[1]);
    expect(href.startsWith(`mailto:${ADDRESS}?`)).toBe(true);
    expect(query.get('subject')).toBe('HVL Interaktiv: problem');
    expect(query.get('body')).toBe(text.replace(/\n/g, '\r\n'));
  });

  it('[UD-003] the copy result is announced with ✓ and words, and a failure with ✗ and what to do', async () => {
    // Arrange
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    show();
    fillIn();
    prepare();
    const copy = screen.getByRole('button', { name: 'Kopier teksten' });
    // Act
    fireEvent.click(copy);
    // Assert
    const status = screen.getByRole('status');
    await waitFor(() =>
      expect(status.textContent).toBe(`✓ Teksten er kopiert. Lim han inn i ein e-post til ${ADDRESS}.`),
    );
    expect(writeText).toHaveBeenCalledWith(preview().querySelector('pre')?.textContent);
    // Act
    fireEvent.click(copy);
    // Assert
    await waitFor(() => expect(status.textContent).toContain('✗ Teksten kunne ikkje kopierast.'));
  });

  it('[PROD-015] the browser cannot send the form itself: before the script runs the button is plain and marked not ready', () => {
    // Act: the page as the server sends it, before React runs in the browser
    const html = renderToString(
      <LocaleProvider locale="nn">
        <ProblemReportForm address={ADDRESS} from="/app/play" />
      </LocaleProvider>,
    );
    // Assert: no submit button, so pressing it cannot reload the page or put answers in its address
    expect(html).not.toMatch(/type="submit"/);
    expect(html).toMatch(
      /<button type="button" class="button-primary" aria-disabled="true">Lag e-posten<\/button>/,
    );
    // Act: once React runs
    show();
    // Assert
    expect(screen.getByRole('button', { name: 'Lag e-posten' }).hasAttribute('aria-disabled')).toBe(false);
  });

  it('[UD-003] a copy result is withdrawn when the text changes, so it never speaks of an older text', async () => {
    // Arrange
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
    show();
    fillIn();
    prepare();
    fireEvent.click(screen.getByRole('button', { name: 'Kopier teksten' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('✓'));
    // Act
    fireEvent.change(happened(), { target: { value: 'Sida vart kvit.' } });
    // Assert
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('[PROD-015] the preview follows a later edit, and leaves when the description is emptied', () => {
    // Arrange
    show();
    fillIn();
    prepare();
    // Act
    fireEvent.change(happened(), { target: { value: 'Sida vart kvit.' } });
    // Assert
    expect(preview().querySelector('pre')?.textContent).toContain('Sida vart kvit.');
    // Act
    fireEvent.change(happened(), { target: { value: '   ' } });
    // Assert
    expect(screen.queryByRole('region', { name: 'Dette blir sendt' })).toBeNull();
    // Act: a new description does not bring the old preview back; asking for the e-mail does, with new facts
    fireEvent.change(happened(), { target: { value: 'Sida vart kvit igjen.' } });
    // Assert
    expect(screen.queryByRole('region', { name: 'Dette blir sendt' })).toBeNull();
    prepare();
    expect(preview().querySelector('pre')?.textContent).toContain('Sida vart kvit igjen.');
  });
});
